import { createServer, type Server } from "node:http";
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

const mockPayloads = {
  dealPipelines: {
    results: [{ id: "mock-pipe-1", label: "Mock Deal Pipeline", stages: [{ id: "s1", label: "Qualified" }] }],
  },
  ticketPipelines: { results: [] },
  schemas: {
    results: [{ name: "epicor_quote_mock", labels: { plural: "Mock Epicor Quotes" }, objectTypeId: "2-999" }],
  },
  dealsProps: { results: [{ name: "amico_custom_field", label: "AMICO Custom", hubspotDefined: false, type: "string" }] },
  companiesProps: { results: [] },
  contactsProps: { results: [] },
};

function startMockHubSpot(): Promise<{ server: Server; baseUrl: string }> {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const url = req.url ?? "";
      const auth = req.headers.authorization ?? "";
      if (!auth.startsWith("Bearer ")) {
        res.writeHead(401);
        res.end();
        return;
      }
      res.setHeader("Content-Type", "application/json");
      if (url.includes("/crm/v3/pipelines/deals")) {
        res.end(JSON.stringify(mockPayloads.dealPipelines));
        return;
      }
      if (url.includes("/crm/v3/pipelines/tickets")) {
        res.end(JSON.stringify(mockPayloads.ticketPipelines));
        return;
      }
      if (url.includes("/crm/v3/schemas")) {
        res.end(JSON.stringify(mockPayloads.schemas));
        return;
      }
      if (url.includes("/crm/v3/properties/deals")) {
        res.end(JSON.stringify(mockPayloads.dealsProps));
        return;
      }
      if (url.includes("/crm/v3/properties/companies")) {
        res.end(JSON.stringify(mockPayloads.companiesProps));
        return;
      }
      if (url.includes("/crm/v3/properties/contacts")) {
        res.end(JSON.stringify(mockPayloads.contactsProps));
        return;
      }
      res.writeHead(404);
      res.end();
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test.describe("Admin Context Studio", () => {
  test("Context Studio CRUD, HubSpot mock sync, telemetry SOP flow, RBAC", async ({ page, request, browser }) => {
    test.skip(!isLocal, "Requires local DB");

    const unique = `e2e-studio-${Date.now()}`;
    const entryTitle = `${unique} Guardrail`;
    const entrySlug = `${unique}-guardrail`;
    const promptSlug = `${unique}-prompt`;

    let mock: { server: Server; baseUrl: string } | null = null;
    mock = await startMockHubSpot();

    try {
      await signIn(page);
      await page.goto(`/admin/context?tenant=amico`);
      await expect(page.getByTestId("context-studio")).toBeVisible();

      const createEntry = await page.request.post("/api/admin/context?tenant=amico", {
        data: {
          category: "GUARDRAIL_RULE",
          title: entryTitle,
          slug: entrySlug,
          contentMarkdown: `# ${entryTitle}\n\nUnique searchable phrase: ${unique}-needle`,
          summary: "E2E studio entry",
        },
      });
      expect(createEntry.ok()).toBeTruthy();
      await page.getByTestId("tab-context-graph").click();
      await page.getByTestId("filter-search").fill(unique);
      await expect(page.getByTestId("context-entry-list")).toContainText(entryTitle, { timeout: 10_000 });

      const keyRes = await page.request.post("/api/mcp/api-keys", {
        data: { name: "Studio E2E", scopes: ["context:read", "telemetry:write", "sop:draft"] },
      });
      const { apiKey } = await keyRes.json();

      const searchRes = await mcpCall(request, apiKey, "tools/call", {
        name: "search_context",
        arguments: { query: `${unique}-needle` },
      });
      const searchBody = await searchRes.json();
      expect(JSON.stringify(searchBody.result)).toContain(entrySlug);

      const createPrompt = await page.request.post("/api/admin/prompts?tenant=amico", {
        data: {
          title: `${unique} Prompt`,
          slug: promptSlug,
          templateBody: "Hello {{name}}",
          argumentsSchema: { type: "object", properties: { name: { type: "string" } } },
        },
      });
      expect(createPrompt.ok()).toBeTruthy();

      const promptsMcp = await mcpCall(request, apiKey, "prompts/list");
      const promptsJson = await promptsMcp.json();
      expect(promptsJson.result.prompts.some((p: { name: string }) => p.name === promptSlug)).toBeTruthy();

      const staleRes = await page.request.get("/api/admin/context?tenant=amico&q=hubspot-sync-pipeline-deals-mock-pipe-1");
      const staleJson = await staleRes.json();
      for (const row of staleJson.entries ?? []) {
        if (row.slug === "hubspot-sync-pipeline-deals-mock-pipe-1") {
          await page.request.delete(`/api/admin/context/${row.id}?tenant=amico`);
        }
      }

      const protectedSlug = `${unique}-protected-pipeline`;
      await page.request.post("/api/admin/context?tenant=amico", {
        data: {
          category: "PIPELINE_STAGE_RULE",
          title: "Protected Admin Pipeline",
          slug: protectedSlug,
          contentMarkdown: "DO NOT OVERWRITE",
          summary: "protected",
        },
      });

      await page.getByTestId("tab-hubspot-sync").click();
      await page.getByTestId("hubspot-hub-id").fill("44592643");
      await page.getByTestId("hubspot-access-token").fill("mock-private-app-token");
      await page.getByTestId("hubspot-save-connection").click();
      const syncRes = await page.request.post("/api/admin/hubspot-sync?tenant=amico", {
        data: { apiBaseUrl: mock.baseUrl },
      });
      expect(syncRes.ok()).toBeTruthy();
      const syncJson = await syncRes.json();
      expect(syncJson.summary?.pipelinesSynced).toBeGreaterThan(0);

      const listRes = await page.request.get("/api/admin/context?tenant=amico&category=PIPELINE_STAGE_RULE");
      const listJson = await listRes.json();
      const synced = listJson.entries.find(
        (e: { slug: string; source: string }) => e.slug === "hubspot-sync-pipeline-deals-mock-pipe-1" && e.source === "HUBSPOT_SYNC",
      );
      expect(synced, JSON.stringify(listJson.entries?.map((e: { slug: string; source: string }) => ({ slug: e.slug, source: e.source })))).toBeTruthy();

      const protRes = await page.request.get(`/api/admin/context?tenant=amico&q=${encodeURIComponent(protectedSlug)}`);
      const protJson = await protRes.json();
      const protectedRow = protJson.entries.find((e: { slug: string }) => e.slug === protectedSlug);
      expect(protectedRow?.contentMarkdown).toContain("DO NOT OVERWRITE");

      await mcpCall(request, apiKey, "tools/call", {
        name: "search_context",
        arguments: { query: "zzz-gap-query-no-match-xyz" },
      });

      await page.getByTestId("tab-telemetry").click();
      await expect(page.getByTestId("kpi-total")).toBeVisible();
      await expect(page.getByTestId("gap-list")).toBeVisible();

      const sopMcp = await mcpCall(request, apiKey, "tools/call", {
        name: "propose_sop_draft",
        arguments: {
          title: `${unique} MCP SOP`,
          targetCategory: "GUARDRAIL_RULE",
          proposedMarkdown: `# Published via MCP\n\nFind me: ${unique}-sop-publish`,
          slug: `${unique}-sop-publish`,
        },
      });
      expect(sopMcp.ok()).toBeTruthy();

      const draftsRes = await page.request.get("/api/admin/sop-drafts?tenant=amico&status=PENDING_REVIEW");
      const draftsJson = await draftsRes.json();
      const pending = draftsJson.drafts.find((d: { title: string }) => String(d.title).includes(`${unique} MCP SOP`));
      expect(pending).toBeTruthy();
      const approveRes = await page.request.patch(`/api/admin/sop-drafts/${pending.id}?tenant=amico`, {
        data: {
          action: "approve",
          slug: `${unique}-sop-publish`,
          proposedMarkdown: pending.proposedMarkdown,
          title: pending.title,
        },
      });
      expect(approveRes.ok()).toBeTruthy();

      const afterApprove = await mcpCall(request, apiKey, "tools/call", {
        name: "search_context",
        arguments: { query: `${unique}-sop-publish` },
      });
      const afterBody = await afterApprove.json();
      expect(JSON.stringify(afterBody)).toContain(`${unique}-sop-publish`);

      const traineeEmail = `tr-studio-${Date.now()}@amico-test.example`;
      await page.goto("/admin");
      await page.getByTestId("invite-emails-input").fill(traineeEmail);
      await page.getByTestId("invite-role-select").selectOption("TRAINEE");
      await page.getByTestId("invite-division-select").selectOption("Security Fence");
      await page.getByTestId("invite-submit-btn").click();
      const trInvite = (await page.getByTestId(`invite-link-${traineeEmail}`).textContent())?.trim();

      const trContext = await browser.newContext();
      const trPage = await trContext.newPage();
      await trPage.goto(trInvite!);
      await trPage.fill("input[name=name]", "Studio Trainee");
      await trPage.fill("input[name=password]", "trainee-password-1");
      await trPage.fill("input[name=confirm]", "trainee-password-1");
      await trPage.click("button[type=submit]");
      await trPage.waitForURL("**/launchpad");
      const trRes = await trPage.goto("/admin/context");
      expect(trRes?.status()).toBe(403);
      await expect(trPage.getByTestId("forbidden-screen")).toBeVisible();

      expect((await trPage.request.get("/api/admin/context?tenant=amico")).status()).toBe(403);
      await trContext.close();
    } finally {
      mock?.server.close();
    }
  });

  test("screenshot Context Studio", async ({ page }) => {
    test.skip(!isLocal, "Local screenshot");
    await signIn(page);
    await page.goto("/admin/context?tenant=amico");
    await expect(page.getByTestId("context-studio")).toBeVisible();
    await page.screenshot({
      path: "/cursor/stores/bc-31110527-8fc6-4a68-a448-52e52a39ce76/media/mcp-admin-studio.png",
      fullPage: true,
    });
  });
});