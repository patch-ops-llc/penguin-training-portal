import { expect, test } from "@playwright/test";
import { credentials, isLocal, signIn } from "./helpers";

test.describe("MCP Connect hub", () => {
  test("Launchpad navigates to /connect and shows dual-MCP hero", async ({ page }) => {
    await signIn(page);
    await page.goto("/launchpad");
    await expect(page.getByTestId("connect-featured-card")).toBeVisible();
    await page.getByTestId("nav-connect-link").first().click();
    await expect(page).toHaveURL(/\/connect/);
    await expect(page.getByTestId("connect-hub")).toBeVisible();
    await expect(page.getByTestId("dual-mcp-hero")).toContainText("Penguin Context Layer");
    await expect(page.getByTestId("count-context")).toBeVisible();
  });

  test("client config tabs and playground run", async ({ page }) => {
    await signIn(page);
    await page.goto("/connect");
    await page.getByTestId("client-tab-cursor").click();
    await expect(page.getByTestId("config-cursor")).toContainText("penguin-context");
    await page.getByTestId("playground-run-btn").click();
    await expect(page.getByTestId("playground-output")).toContainText("result", { timeout: 15_000 });
  });

  test("API key create, MCP call, revoke returns 401", async ({ page, request }) => {
    await signIn(page);
    await page.goto("/connect");
    const suffix = Date.now();
    await page.getByTestId("api-key-name-input").fill(`E2E Connect ${suffix}`);
    await page.getByTestId("api-key-generate-btn").click();
    await expect(page.getByTestId("api-key-plaintext-banner")).toBeVisible();
    const keyText = await page.getByTestId("api-key-plaintext-banner").locator("code").textContent();
    expect(keyText).toMatch(/^ptp_ctx_/);

    const mcpRes = await request.post("/api/mcp", {
      headers: {
        Authorization: `Bearer ${keyText}`,
        "Content-Type": "application/json",
      },
      data: { jsonrpc: "2.0", id: 1, method: "tools/list" },
    });
    expect(mcpRes.ok()).toBeTruthy();

    const prefix = keyText!.slice(0, 16);
    const row = page.locator("[data-testid^='api-key-row-']").filter({ hasText: prefix });
    await expect(row).toBeVisible();
    page.once("dialog", (d) => d.accept());
    await row.getByRole("button", { name: "Revoke" }).click();
    await expect(row).toContainText("Revoked");

    const after = await request.post("/api/mcp", {
      headers: { Authorization: `Bearer ${keyText}`, "Content-Type": "application/json" },
      data: { jsonrpc: "2.0", id: 1, method: "ping" },
    });
    expect(after.status()).toBe(401);
  });

  test("OAuth grants list and revoke endpoint", async ({ page }) => {
    await signIn(page);
    await page.goto("/connect");
    await expect(page.getByTestId("oauth-grants-panel")).toBeVisible();
    const listRes = await page.request.get("/api/mcp/oauth-grants");
    expect(listRes.ok()).toBeTruthy();
  });

  test("signed-out /connect redirects to login", async ({ page }) => {
    await page.goto("/connect");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.url()).toContain("next=");
    await expect(page.url()).toContain("connect");
  });

  test("isolated tenant playground returns no AMICO hub id hits", async ({ page }) => {
    test.skip(!isLocal, "Requires local DB tenant");

    await signIn(page);
    const suffix = Date.now();
    const isoSlug = `connect-iso-${suffix}`;
    await page.goto("/admin/tenants");
    await page.getByTestId("tenant-slug-input").fill(isoSlug);
    await page.getByTestId("tenant-name-input").fill("Connect ISO");
    await page.getByTestId("create-tenant-btn").click();
    const tenantId = await page.locator(`[data-testid="tenant-row-${isoSlug}"]`).getAttribute("data-tenant-id");

    const pg = await page.request.post("/api/mcp/playground", {
      data: {
        tenantId,
        kind: "tool",
        name: "search_context",
        arguments: { query: "44592643" },
      },
    });
    expect(pg.ok()).toBeTruthy();
    const body = await pg.json();
    const text = body.result?.content?.[0]?.text ?? "";
    const parsed = JSON.parse(text);
    expect(parsed.hits?.length ?? 0).toBe(0);

    const amicoPg = await page.request.post("/api/mcp/playground", {
      data: { kind: "tool", name: "search_context", arguments: { query: "44592643" } },
    });
    const amicoBody = await amicoPg.json();
    const amicoText = amicoBody.result?.content?.[0]?.text ?? "";
    expect(JSON.parse(amicoText).hits.length).toBeGreaterThan(0);
  });
});