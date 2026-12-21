import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { credentials, isLocal, signIn } from "./helpers";
import { pkceChallengeS256 } from "../src/lib/mcp/pkce";

function mcpCall(request: import("@playwright/test").APIRequestContext, token: string, method: string, params?: Record<string, unknown>) {
  return request.post("/api/mcp", {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "MCP-Protocol-Version": "2024-11-05",
    },
    data: { jsonrpc: "2.0", id: 1, method, params },
  });
}

test.describe("MCP Context Layer + OAuth 2.1", () => {
  test("unauthenticated MCP returns 401 with WWW-Authenticate", async ({ request }) => {
    const res = await request.post("/api/mcp", { data: { jsonrpc: "2.0", id: 1, method: "ping" } });
    expect(res.status()).toBe(401);
    const www = res.headers()["www-authenticate"] ?? "";
    expect(www).toContain("Bearer");
    expect(www).toContain("oauth-protected-resource");
  });

  test("OAuth discovery and dynamic client registration", async ({ request }) => {
    const pr = await request.get("/.well-known/oauth-protected-resource");
    expect(pr.ok()).toBeTruthy();
    const prBody = await pr.json();
    expect(prBody.scopes_supported).toContain("context:read");

    const as = await request.get("/.well-known/oauth-authorization-server");
    expect(as.ok()).toBeTruthy();
    const asBody = await as.json();
    expect(asBody.code_challenge_methods_supported).toContain("S256");

    const redirectUri = "http://127.0.0.1:8765/callback";
    const reg = await request.post("/api/oauth/register", {
      data: {
        client_name: "Playwright MCP Client",
        redirect_uris: [redirectUri],
        grant_types: ["authorization_code", "refresh_token"],
        token_endpoint_auth_method: "none",
      },
    });
    expect(reg.status()).toBe(201);
    const client = await reg.json();
    expect(client.client_id).toBeTruthy();
  });

  test("OAuth authorize UI, PKCE token exchange, refresh, API key, MCP tools, tenant isolation", async ({
    page,
    request,
  }) => {
    test.skip(!isLocal, "OAuth + MCP isolation tests require local DB.");

    const redirectUri = "http://127.0.0.1:8765/callback";
    const regRes = await request.post("/api/oauth/register", {
      data: {
        client_name: "E2E OAuth",
        redirect_uris: [redirectUri],
        token_endpoint_auth_method: "none",
      },
    });
    const { client_id: clientId } = await regRes.json();
    const verifier = randomBytes(32).toString("base64url");
    const challenge = pkceChallengeS256(verifier);
    const state = "e2e-state";

    let authCode = "";
    await page.route("http://127.0.0.1:8765/callback*", async (route) => {
      const url = new URL(route.request().url());
      authCode = url.searchParams.get("code") ?? "";
      await route.fulfill({
        status: 200,
        contentType: "text/html",
        body: '<html><body data-testid="oauth-callback">OK</body></html>',
      });
    });

    await signIn(page);
    const authUrl = `/oauth/authorize?${new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "context:read telemetry:write sop:draft",
      state,
      code_challenge: challenge,
      code_challenge_method: "S256",
    })}`;
    await page.goto(authUrl);
    await expect(page.getByTestId("oauth-approve-btn")).toBeVisible();
    await page.getByTestId("oauth-approve-btn").click();
    await expect(page.getByTestId("oauth-callback")).toBeVisible({ timeout: 15_000 });
    expect(authCode).toBeTruthy();
    const code = authCode;

    const tokenRes = await request.post("/api/oauth/token", {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      data: new URLSearchParams({
        grant_type: "authorization_code",
        code: code!,
        redirect_uri: redirectUri,
        client_id: clientId,
        code_verifier: verifier,
      }).toString(),
    });
    expect(tokenRes.ok()).toBeTruthy();
    const tokens = await tokenRes.json();
    expect(tokens.access_token).toBeTruthy();
    expect(tokens.refresh_token).toBeTruthy();

    const oauthMcp = await mcpCall(request, tokens.access_token, "tools/list");
    expect(oauthMcp.ok()).toBeTruthy();
    const toolsBody = await oauthMcp.json();
    expect(toolsBody.result.tools.length).toBeGreaterThanOrEqual(7);

    const refreshRes = await request.post("/api/oauth/token", {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      data: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: tokens.refresh_token,
        client_id: clientId,
      }).toString(),
    });
    expect(refreshRes.ok()).toBeTruthy();

    // API key via session
    const keyRes = await page.request.post("/api/mcp/api-keys", {
      data: { name: "E2E MCP Key", scopes: ["context:read", "telemetry:write", "sop:draft"] },
    });
    expect(keyRes.ok()).toBeTruthy();
    const { apiKey } = await keyRes.json();

    const overview = await mcpCall(request, apiKey, "tools/call", {
      name: "get_workspace_overview",
      arguments: {},
    });
    expect(overview.ok()).toBeTruthy();
    const overviewJson = await overview.json();
    expect(JSON.stringify(overviewJson.result)).toContain("44592643");

    const searchMiss = await mcpCall(request, apiKey, "tools/call", {
      name: "search_context",
      arguments: { query: "zzz-nonexistent-context-gap-xyzzy" },
    });
    expect(searchMiss.ok()).toBeTruthy();

    const pipeline = await mcpCall(request, apiKey, "tools/call", {
      name: "get_pipeline_and_stage_rules",
      arguments: { pipelineOrDivision: "Security Fence" },
    });
    expect(pipeline.ok()).toBeTruthy();

    const playbook = await mcpCall(request, apiKey, "tools/call", {
      name: "get_quoting_playbook",
      arguments: { division: "AMF" },
    });
    expect(playbook.ok()).toBeTruthy();

    const schema = await mcpCall(request, apiKey, "tools/call", {
      name: "get_object_schema",
      arguments: { objectType: "epicor_quote" },
    });
    expect(schema.ok()).toBeTruthy();

    const knowledge = await mcpCall(request, apiKey, "tools/call", {
      name: "read_knowledge_document",
      arguments: { slug: "amico-hubspot-101-training-guide" },
    });
    expect(knowledge.ok()).toBeTruthy();

    const resources = await mcpCall(request, apiKey, "resources/list");
    expect(resources.ok()).toBeTruthy();
    const resList = await resources.json();
    expect(resList.result.resources.length).toBeGreaterThan(5);

    const readRes = await mcpCall(request, apiKey, "resources/read", {
      uri: "context://amico/amico-workspace-overview",
    });
    expect(readRes.ok()).toBeTruthy();

    const prompts = await mcpCall(request, apiKey, "prompts/list");
    expect(prompts.ok()).toBeTruthy();
    const promptList = await prompts.json();
    expect(promptList.result.prompts.length).toBeGreaterThanOrEqual(6);

    const promptGet = await mcpCall(request, apiKey, "prompts/get", {
      name: "hubspot-copilot-brief",
      arguments: { division: "Security Fence", persona: "Outside Sales", task: "Follow up RFQ" },
    });
    expect(promptGet.ok()).toBeTruthy();

    const sop = await mcpCall(request, apiKey, "tools/call", {
      name: "propose_sop_draft",
      arguments: {
        title: "E2E SOP draft",
        targetCategory: "GUARDRAIL_RULE",
        proposedMarkdown: "## Test\nAutomated draft.",
        rationale: "Playwright",
      },
    });
    expect(sop.ok()).toBeTruthy();
    const sopJson = await sop.json();
    expect(sopJson.result.content[0].text).toContain("PENDING_REVIEW");

    // Second tenant — no AMICO context leakage
    const suffix = Date.now();
    const isoSlug = `isotenant-${suffix}`;
    await page.goto("/admin/tenants");
    await page.getByTestId("tenant-slug-input").fill(isoSlug);
    await page.getByTestId("tenant-name-input").fill("Isolation Tenant");
    await page.getByTestId("create-tenant-btn").click();
    await expect(page.getByTestId(`tenant-row-${isoSlug}`)).toBeVisible();

    const tenantId = await page.locator(`[data-testid="tenant-row-${isoSlug}"]`).getAttribute("data-tenant-id");
    expect(tenantId).toBeTruthy();
    const isoKeyRes = await page.request.post("/api/mcp/api-keys", {
      data: { name: "Isolation Key", tenantId },
    });
    expect(isoKeyRes.ok()).toBeTruthy();
    const isoKey = (await isoKeyRes.json()).apiKey;

    const isoSearch = await mcpCall(request, isoKey, "tools/call", {
      name: "search_context",
      arguments: { query: "44592643" },
    });
    const isoHits = JSON.parse((await isoSearch.json()).result.content[0].text);
    expect(isoHits.hits?.length ?? 0).toBe(0);

    const amicoAgain = await mcpCall(request, apiKey, "tools/call", {
      name: "search_context",
      arguments: { query: "44592643" },
    });
    const amicoHits = JSON.parse((await amicoAgain.json()).result.content[0].text);
    expect(amicoHits.hits.length).toBeGreaterThan(0);
  });
});