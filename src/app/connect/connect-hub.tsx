"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { TenantLockup } from "@/components/brand";
import { MCP_SCOPES } from "@/lib/mcp/scopes";

type ApiKeyRow = {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  divisionScope: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
};

type OAuthGrant = {
  id: string;
  clientId: string;
  clientName: string;
  scopes: string[];
  createdAt: string;
  lastUsedAt: string | null;
  accessExpiresAt: string;
};

const CLIENT_TABS = [
  "Claude.ai / Teams",
  "ChatGPT Connectors",
  "Cursor",
  "Claude Desktop",
  "Microsoft Copilot Studio",
  "Custom / cURL",
] as const;

const HUBSPOT_MCP_URL = "https://mcp.hubspot.com/";

const PLAYGROUND_TOOLS = [
  "get_workspace_overview",
  "search_context",
  "get_pipeline_and_stage_rules",
  "get_quoting_playbook",
  "get_object_schema",
  "read_knowledge_document",
] as const;

const PLAYGROUND_PROMPTS = ["hubspot-copilot-brief", "pre-quote-readiness-check"] as const;

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="rounded-md border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-ink-soft hover:bg-surface-subtle"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        window.setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? "Copied!" : label}
    </button>
  );
}

export function ConnectHub({
  appUrl,
  user,
  tenant,
  counts,
  allTenants,
}: {
  appUrl: string;
  user: { email: string; name: string | null; role: "PENGUIN_ADMIN" | "CLIENT_ADMIN" | "TRAINEE" };
  tenant: {
    id: string;
    slug: string;
    name: string;
    accentColor: string;
    hubId: string | null;
    divisionOptions: string[];
  };
  counts: { contextEntries: number; knowledgeDocs: number; prompts: number };
  allTenants: { id: string; slug: string; name: string }[];
  }) {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof CLIENT_TABS)[number]>(CLIENT_TABS[0]);
  const [apiKeyPlain, setApiKeyPlain] = useState<string | null>(null);
  const [keys, setKeys] = useState<ApiKeyRow[]>([]);
  const [grants, setGrants] = useState<OAuthGrant[]>([]);
  const [keyName, setKeyName] = useState("My LLM key");
  const [keyScopes, setKeyScopes] = useState<string[]>([...MCP_SCOPES]);
  const [keyDivision, setKeyDivision] = useState("");

  const [pgKind, setPgKind] = useState<"tool" | "prompt">("tool");
  const [pgName, setPgName] = useState<string>(PLAYGROUND_TOOLS[0]);
  const [pgQuery, setPgQuery] = useState("Security Fence");
  const [pgDivision, setPgDivision] = useState("Security Fence");
  const [pgSlug, setPgSlug] = useState("amico-hubspot-101-training-guide");
  const [pgResult, setPgResult] = useState<string>("");
  const [pgLatency, setPgLatency] = useState<number | null>(null);
  const [pgLoading, setPgLoading] = useState(false);

  const tenantQuery = useMemo(() => `tenant=${encodeURIComponent(tenant.slug)}`, [tenant.slug]);
  const mcpUrl = `${appUrl}/api/mcp`;
  const bearerKey = apiKeyPlain ?? "<ptp_ctx_YOUR_KEY>";

  const cursorConfig = useMemo(
    () =>
      JSON.stringify(
        {
          mcpServers: {
            "penguin-context": {
              url: mcpUrl,
              headers: { Authorization: `Bearer ${bearerKey}` },
            },
            hubspot: {
              url: HUBSPOT_MCP_URL,
              headers: { Authorization: "Bearer <HUBSPOT_OAUTH_TOKEN_FROM_HUBSPOT_MCP_SETUP>" },
            },
          },
        },
        null,
        2,
      ),
    [bearerKey, mcpUrl],
  );

  const claudeDesktopConfig = useMemo(
    () =>
      JSON.stringify(
        {
          mcpServers: {
            "penguin-context": {
              command: "npx",
              args: ["-y", "mcp-remote", mcpUrl, "--header", `Authorization: Bearer ${bearerKey}`],
            },
            hubspot: {
              command: "npx",
              args: ["-y", "mcp-remote", HUBSPOT_MCP_URL, "--header", "Authorization: Bearer <HUBSPOT_TOKEN>"],
            },
          },
        },
        null,
        2,
      ),
    [bearerKey, mcpUrl],
  );

  const curlExample = `curl -sS -X POST '${mcpUrl}' \\
  -H 'Authorization: Bearer ${bearerKey}' \\
  -H 'Content-Type: application/json' \\
  -H 'MCP-Protocol-Version: 2024-11-05' \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_workspace_overview","arguments":{}}}'`;

  const refreshKeys = useCallback(async () => {
    const res = await fetch(`/api/mcp/api-keys?${tenantQuery}`, { credentials: "same-origin" });
    if (res.ok) {
      const data = await res.json();
      setKeys(data.keys ?? []);
    }
  }, [tenantQuery]);

  const refreshGrants = useCallback(async () => {
    const res = await fetch(`/api/mcp/oauth-grants?${tenantQuery}`, { credentials: "same-origin" });
    if (res.ok) {
      const data = await res.json();
      setGrants(data.grants ?? []);
    }
  }, [tenantQuery]);

  useEffect(() => {
    void refreshKeys();
    void refreshGrants();
  }, [refreshGrants, refreshKeys]);

  async function generateKey(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/mcp/api-keys", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: keyName,
        tenantId: tenant.id,
        scopes: keyScopes,
        divisionScope: keyDivision || undefined,
      }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setApiKeyPlain(data.apiKey);
    await refreshKeys();
  }

  async function revokeKey(id: string) {
    if (!window.confirm("Revoke this API key? Clients using it will get 401.")) return;
    await fetch(`/api/mcp/api-keys/${id}`, { method: "DELETE", credentials: "same-origin" });
    await refreshKeys();
  }

  async function revokeGrant(id: string) {
    if (!window.confirm("Revoke this OAuth connection?")) return;
    await fetch(`/api/mcp/oauth-grants/${id}`, { method: "DELETE", credentials: "same-origin" });
    await refreshGrants();
  }

  async function runPlayground() {
    setPgLoading(true);
    setPgResult("");
    const args: Record<string, unknown> =
      pgName === "search_context"
        ? { query: pgQuery }
        : pgName === "get_quoting_playbook"
          ? { division: pgDivision }
          : pgName === "get_pipeline_and_stage_rules"
            ? { pipelineOrDivision: pgDivision }
            : pgName === "get_object_schema"
              ? { objectType: "epicor_quote" }
              : pgName === "read_knowledge_document"
                ? { slug: pgSlug }
                : pgKind === "prompt"
                  ? { division: pgDivision, persona: "Sales Rep", task: pgQuery }
                  : {};

    const res = await fetch("/api/mcp/playground", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId: tenant.id,
        kind: pgKind,
        name: pgName,
        arguments: args,
      }),
    });
    const json = await res.json();
    setPgLatency(typeof json.latencyMs === "number" ? json.latencyMs : null);
    setPgResult(JSON.stringify(json, null, 2));
    setPgLoading(false);
  }

  function switchTenant(slug: string) {
    router.push(`/connect?tenant=${encodeURIComponent(slug)}`);
  }

  return (
    <div className="min-h-screen bg-surface-subtle text-ink" data-testid="connect-hub">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-8 py-4">
          <TenantLockup tenantSlug={tenant.slug} tenantName={tenant.name} accentColor={tenant.accentColor} height={28} />
          <nav className="flex flex-wrap items-center gap-2 text-[13px]">
            <Link href="/launchpad" className="rounded-md border border-line px-2.5 py-1 font-medium text-ink-soft hover:bg-surface-subtle">
              Launchpad
            </Link>
            <Link
              href="/connect"
              data-testid="nav-connect-link"
              className="rounded-md bg-penguin-soft px-2.5 py-1 font-penguin font-semibold text-penguin"
            >
              Connect Your LLM
            </Link>
            <Link href="/knowledge" className="rounded-md border border-line px-2.5 py-1 font-medium text-ink-soft hover:bg-surface-subtle">
              Knowledge Library
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] space-y-8 px-8 py-9">
        {user.role === "PENGUIN_ADMIN" && allTenants.length > 1 ? (
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <span className="font-penguin font-semibold text-penguin">Context tenant:</span>
            <select
              data-testid="connect-tenant-select"
              className="rounded-md border border-line bg-surface px-3 py-1.5"
              value={tenant.slug}
              onChange={(e) => switchTenant(e.target.value)}
            >
              {allTenants.map((t) => (
                <option key={t.id} value={t.slug}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <section className="rounded-[14px] border border-line bg-surface p-7 shadow-sm" data-testid="dual-mcp-hero">
          <h1 className="font-display text-[26px] font-bold">Connect your LLM to {tenant.name}</h1>
          <p className="mt-2 max-w-[820px] text-[14.5px] text-ink-soft">
            Pair <strong>two MCP servers</strong>: HubSpot&apos;s official MCP for live CRM records{tenant.hubId ? ` (Hub ID ${tenant.hubId})` : ""}, and{" "}
            <strong>Penguin Context Layer</strong> at <code className="text-[13px]">{mcpUrl}</code> for division SOPs, quoting playbooks, pipeline stage gates,
            schemas, and guardrails — with zero customer deal data stored in Penguin.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <StatCard label="Context entries" value={counts.contextEntries} testId="count-context" />
            <StatCard label="Knowledge guides" value={counts.knowledgeDocs} testId="count-knowledge" />
            <StatCard label="MCP prompts" value={counts.prompts} testId="count-prompts" />
          </div>
        </section>

        <section className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            <article className="rounded-[12px] border border-line bg-surface p-6">
              <h2 className="font-display text-[18px] font-semibold">Client setup</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {CLIENT_TABS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    data-testid={`client-tab-${t.replace(/[^a-z]+/gi, "-").toLowerCase()}`}
                    onClick={() => setTab(t)}
                    className={`rounded-full px-3 py-1 text-[12.5px] font-medium ${tab === t ? "bg-penguin text-white" : "border border-line bg-surface-subtle text-ink-soft"}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="mt-4 space-y-3 text-[13.5px] text-ink-soft">
                <p>
                  <strong className="text-ink">Penguin MCP URL:</strong> {mcpUrl}
                  <span className="ml-2 inline-block">
                    <CopyButton text={mcpUrl} />
                  </span>
                </p>
                <p>
                  <strong className="text-ink">OAuth discovery:</strong>{" "}
                  <code className="text-[12px]">{appUrl}/.well-known/oauth-protected-resource</code>,{" "}
                  <code className="text-[12px]">{appUrl}/.well-known/oauth-authorization-server</code> (PKCE S256 + dynamic client registration)
                </p>
                <p>
                  <strong className="text-ink">Scopes:</strong> context:read telemetry:write sop:draft
                </p>
                <p>
                  <strong className="text-ink">HubSpot official MCP:</strong> {HUBSPOT_MCP_URL} (authorize via HubSpot; connect alongside Penguin)
                </p>
              </div>
              {tab.startsWith("Claude.ai") || tab.startsWith("ChatGPT") || tab.startsWith("Microsoft") ? (
                <ol className="mt-4 list-decimal space-y-2 pl-5 text-[13.5px] text-ink-soft">
                  <li>In the host&apos;s connector UI, add a <strong>remote MCP server</strong> pointing to Penguin URL above.</li>
                  <li>Complete OAuth against Penguin when prompted (you&apos;ll approve scopes on /oauth/authorize).</li>
                  <li>Add HubSpot&apos;s official MCP connector separately for live CRM reads/writes.</li>
                  <li>Ask the assistant to use Penguin tools for {tenant.name} playbooks and HubSpot tools for live records.</li>
                </ol>
              ) : null}
              {tab === "Cursor" ? (
                <pre className="mt-4 overflow-x-auto rounded-md border border-line bg-surface-subtle p-4 text-[12px]" data-testid="config-cursor">
                  {cursorConfig}
                </pre>
              ) : null}
              {tab === "Claude Desktop" ? (
                <pre className="mt-4 overflow-x-auto rounded-md border border-line bg-surface-subtle p-4 text-[12px]" data-testid="config-claude-desktop">
                  {claudeDesktopConfig}
                </pre>
              ) : null}
              {tab === "Custom / cURL" ? (
                <pre className="mt-4 overflow-x-auto rounded-md border border-line bg-surface-subtle p-4 text-[12px]" data-testid="config-curl">
                  {curlExample}
                </pre>
              ) : null}
              {(tab === "Cursor" || tab === "Claude Desktop" || tab === "Custom / cURL") && (
                <div className="mt-3">
                  <CopyButton
                    text={tab === "Cursor" ? cursorConfig : tab === "Claude Desktop" ? claudeDesktopConfig : curlExample}
                    label="Copy config"
                  />
                </div>
              )}
            </article>

            <article className="rounded-[12px] border border-line bg-surface p-6" data-testid="playground-panel">
              <h2 className="font-display text-[18px] font-semibold">Live context tester</h2>
              <p className="mt-1 text-[13px] text-ink-soft">Runs real MCP logic under your portal session (logged as playground telemetry).</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <select
                  className="rounded-md border border-line px-2 py-1 text-[13px]"
                  value={pgKind}
                  onChange={(e) => {
                    const k = e.target.value as "tool" | "prompt";
                    setPgKind(k);
                    setPgName(k === "tool" ? PLAYGROUND_TOOLS[0] : PLAYGROUND_PROMPTS[0]);
                  }}
                >
                  <option value="tool">Tool</option>
                  <option value="prompt">Prompt</option>
                </select>
                <select
                  data-testid="playground-action-select"
                  className="min-w-[220px] rounded-md border border-line px-2 py-1 text-[13px]"
                  value={pgName}
                  onChange={(e) => setPgName(e.target.value)}
                >
                  {(pgKind === "tool" ? PLAYGROUND_TOOLS : PLAYGROUND_PROMPTS).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  data-testid="playground-run-btn"
                  disabled={pgLoading}
                  onClick={() => void runPlayground()}
                  className="rounded-md bg-penguin px-4 py-1.5 font-penguin text-[13px] font-semibold text-white hover:bg-penguin-strong disabled:opacity-60"
                >
                  {pgLoading ? "Running…" : "Run"}
                </button>
                {pgLatency !== null ? <span className="text-[12px] text-ink-muted">{pgLatency} ms</span> : null}
              </div>
              {(pgName === "search_context" || pgKind === "prompt") && (
                <input
                  className="mt-3 w-full rounded-md border border-line px-3 py-2 text-[13px]"
                  value={pgQuery}
                  onChange={(e) => setPgQuery(e.target.value)}
                  placeholder="Query / task text"
                />
              )}
              {(pgName === "get_quoting_playbook" || pgName === "get_pipeline_and_stage_rules" || pgKind === "prompt") && (
                <input
                  className="mt-2 w-full rounded-md border border-line px-3 py-2 text-[13px]"
                  value={pgDivision}
                  onChange={(e) => setPgDivision(e.target.value)}
                  placeholder="Division"
                />
              )}
              {pgName === "read_knowledge_document" && (
                <input
                  className="mt-2 w-full rounded-md border border-line px-3 py-2 text-[13px]"
                  value={pgSlug}
                  onChange={(e) => setPgSlug(e.target.value)}
                  placeholder="Knowledge slug"
                />
              )}
              <pre className="mt-4 max-h-[320px] overflow-auto rounded-md border border-line bg-[#f6f5fb] p-3 text-[11.5px]" data-testid="playground-output">
                {pgResult || "Run a tool to inspect JSON + rendered markdown in the response."}
              </pre>
            </article>
          </div>

          <aside className="space-y-6">
            <article className="rounded-[12px] border border-line bg-surface p-5" data-testid="api-key-manager">
              <h2 className="font-display text-[17px] font-semibold">API keys</h2>
              <form className="mt-3 space-y-2" onSubmit={(e) => void generateKey(e)}>
                <input
                  data-testid="api-key-name-input"
                  className="w-full rounded-md border border-line px-3 py-2 text-[13px]"
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  placeholder="Key name"
                />
                <ScopeCheckboxes scopes={keyScopes} setScopes={setKeyScopes} />
                {tenant.divisionOptions.length > 0 ? (
                  <select
                    data-testid="api-key-division-select"
                    className="w-full rounded-md border border-line px-2 py-1.5 text-[13px]"
                    value={keyDivision}
                    onChange={(e) => setKeyDivision(e.target.value)}
                  >
                    <option value="">All divisions</option>
                    {tenant.divisionOptions.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                ) : null}
                <button
                  type="submit"
                  data-testid="api-key-generate-btn"
                  className="w-full rounded-md bg-penguin py-2 font-penguin text-[13px] font-semibold text-white hover:bg-penguin-strong"
                >
                  Generate API key
                </button>
              </form>
              {apiKeyPlain ? (
                <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-3" data-testid="api-key-plaintext-banner">
                  <p className="text-[12px] font-semibold text-amber-900">Copy now — shown once</p>
                  <code className="mt-1 block break-all text-[11.5px]">{apiKeyPlain}</code>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <CopyButton text={apiKeyPlain} />
                    <button
                      type="button"
                      className="rounded-md border border-line px-2.5 py-1 text-[12px]"
                      onClick={() => document.querySelector('[data-testid="config-cursor"]')?.scrollIntoView({ behavior: "smooth" })}
                    >
                      Use in config snippets above
                    </button>
                  </div>
                </div>
              ) : null}
              <ul className="mt-4 space-y-2 text-[12.5px]">
                {keys.map((k) => (
                  <li key={k.id} className="rounded-md border border-line px-3 py-2" data-testid={`api-key-row-${k.id}`}>
                    <div className="font-medium">{k.name}</div>
                    <div className="text-ink-muted">
                      {k.keyPrefix}… · {k.revokedAt ? "Revoked" : "Active"} · {k.scopes.join(", ")}
                    </div>
                    {!k.revokedAt ? (
                      <button type="button" className="mt-1 text-[12px] text-danger hover:underline" onClick={() => void revokeKey(k.id)}>
                        Revoke
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </article>

            <article className="rounded-[12px] border border-line bg-surface p-5" data-testid="oauth-grants-panel">
              <h2 className="font-display text-[17px] font-semibold">Connected OAuth apps</h2>
              <ul className="mt-3 space-y-2 text-[12.5px]">
                {grants.length === 0 ? <li className="text-ink-muted">No active OAuth tokens for this tenant.</li> : null}
                {grants.map((g) => (
                  <li key={g.id} className="rounded-md border border-line px-3 py-2" data-testid={`oauth-grant-row-${g.id}`}>
                    <div className="font-medium">{g.clientName}</div>
                    <div className="text-ink-muted">{g.scopes.join(", ")}</div>
                    <button type="button" className="mt-1 text-[12px] text-danger hover:underline" onClick={() => void revokeGrant(g.id)}>
                      Revoke
                    </button>
                  </li>
                ))}
              </ul>
            </article>
          </aside>
        </section>
      </main>
    </div>
  );
}

function StatCard({ label, value, testId }: { label: string; value: number; testId: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface-subtle px-4 py-3" data-testid={testId}>
      <div className="text-[22px] font-bold tabular-nums">{value}</div>
      <div className="text-[12px] text-ink-muted">{label}</div>
    </div>
  );
}

function ScopeCheckboxes({ scopes, setScopes }: { scopes: string[]; setScopes: (s: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2 text-[12px]">
      {MCP_SCOPES.map((s) => (
        <label key={s} className="flex items-center gap-1">
          <input
            type="checkbox"
            checked={scopes.includes(s)}
            onChange={(e) => {
              setScopes(e.target.checked ? [...scopes, s] : scopes.filter((x) => x !== s));
            }}
          />
          {s}
        </label>
      ))}
    </div>
  );
}