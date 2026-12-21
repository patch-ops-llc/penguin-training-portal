"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type TabId = "graph" | "hubspot" | "telemetry" | "sop";

const CATEGORIES = [
  "WORKSPACE_OVERVIEW",
  "PIPELINE_STAGE_RULE",
  "CUSTOM_OBJECT_SCHEMA",
  "PROPERTY_DEFINITION",
  "QUOTING_PLAYBOOK",
  "GUARDRAIL_RULE",
  "ASSOCIATION_RULE",
  "WORKFLOW_AUTOMATION",
  "GLOSSARY_TERM",
] as const;

type ContextEntry = {
  id: string;
  slug: string;
  category: string;
  title: string;
  summary: string;
  contentMarkdown: string;
  structuredData?: unknown;
  division: string | null;
  hubspotObjectType: string | null;
  hubspotInternalId: string | null;
  tags: string[];
  source: string;
  isActive: boolean;
  adminEdited: boolean;
};

type PromptRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  division: string | null;
  argumentsSchema: unknown;
  templateBody: string;
  isActive: boolean;
};

function qs(tenantSlug: string, extra?: Record<string, string>) {
  const p = new URLSearchParams({ tenant: tenantSlug, ...extra });
  return `?${p.toString()}`;
}

export function ContextStudio({
  tenantSlug,
  divisions,
}: {
  tenantSlug: string;
  divisions: string[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("graph");
  const [entries, setEntries] = useState<ContextEntry[]>([]);
  const [prompts, setPrompts] = useState<PromptRow[]>([]);
  const [filterCategory, setFilterCategory] = useState("");
  const [filterQ, setFilterQ] = useState("");
  const [editing, setEditing] = useState<ContextEntry | null>(null);
  const [editingPrompt, setEditingPrompt] = useState<PromptRow | null>(null);
  const [connection, setConnection] = useState<Record<string, unknown> | null>(null);
  const [telemetry, setTelemetry] = useState<Record<string, unknown> | null>(null);
  const [gaps, setGaps] = useState<{ id: string; queryText: string | null; toolName: string; createdAt: string }[]>([]);
  const [drafts, setDrafts] = useState<Record<string, unknown>[]>([]);
  const [mcpAccess, setMcpAccess] = useState<{ apiKeys: unknown[]; oauthTokens: unknown[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const api = useCallback(
    (path: string) => `${path}${qs(tenantSlug)}`,
    [tenantSlug],
  );

  const loadGraph = useCallback(async () => {
    const params = qs(tenantSlug, {
      ...(filterCategory ? { category: filterCategory } : {}),
      ...(filterQ ? { q: filterQ } : {}),
    });
    const [eRes, pRes] = await Promise.all([
      fetch(`/api/admin/context${params}`),
      fetch(api("/api/admin/prompts")),
    ]);
    const eJson = await eRes.json();
    const pJson = await pRes.json();
    setEntries(eJson.entries ?? []);
    setPrompts(pJson.prompts ?? []);
  }, [api, filterCategory, filterQ, tenantSlug]);

  const loadHubSpot = useCallback(async () => {
    const res = await fetch(api("/api/admin/hubspot-connection"));
    const json = await res.json();
    setConnection(json.connection);
  }, [api]);

  const loadTelemetry = useCallback(async () => {
    const [tRes, gRes] = await Promise.all([
      fetch(api("/api/admin/context/telemetry")),
      fetch(api("/api/admin/context/gaps")),
    ]);
    setTelemetry(await tRes.json());
    const gJson = await gRes.json();
    setGaps(gJson.gaps ?? []);
  }, [api]);

  const loadSop = useCallback(async () => {
    const [dRes, aRes] = await Promise.all([
      fetch(api("/api/admin/sop-drafts")),
      fetch(api("/api/admin/mcp-access")),
    ]);
    const dJson = await dRes.json();
    setDrafts(dJson.drafts ?? []);
    setMcpAccess(await aRes.json());
  }, [api]);

  useEffect(() => {
    if (tab === "graph") void loadGraph();
    if (tab === "hubspot") void loadHubSpot();
    if (tab === "telemetry") void loadTelemetry();
    if (tab === "sop") void loadSop();
  }, [tab, loadGraph, loadHubSpot, loadTelemetry, loadSop]);

  useEffect(() => {
    if (tab === "graph") void loadGraph();
  }, [filterCategory, filterQ, tab, loadGraph]);

  const filteredEntries = useMemo(() => entries, [entries]);

  async function saveEntry(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const fd = new FormData(e.currentTarget);
    const payload = Object.fromEntries(fd.entries());
    const tags = String(payload.tags ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const body = {
      ...payload,
      tags,
      isActive: fd.get("isActive") === "on",
    };
    const url = editing ? `/api/admin/context/${editing.id}${qs(tenantSlug)}` : `/api/admin/context${qs(tenantSlug)}`;
    const res = await fetch(url, {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setBusy(false);
    if (!res.ok) {
      setMessage("Save failed");
      return;
    }
    setEditing(null);
    setMessage("Context entry saved");
    router.refresh();
    await loadGraph();
  }

  async function savePrompt(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const fd = new FormData(e.currentTarget);
    const body = {
      title: fd.get("title"),
      slug: fd.get("slug"),
      description: fd.get("description"),
      division: fd.get("division") || null,
      templateBody: fd.get("templateBody"),
      argumentsSchema: fd.get("argumentsSchema"),
      isActive: fd.get("isActive") === "on",
    };
    const url = editingPrompt
      ? `/api/admin/prompts/${editingPrompt.id}${qs(tenantSlug)}`
      : `/api/admin/prompts${qs(tenantSlug)}`;
    const res = await fetch(url, {
      method: editingPrompt ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setBusy(false);
    if (!res.ok) return;
    setEditingPrompt(null);
    await loadGraph();
  }

  const tabs: { id: TabId; label: string; testId: string }[] = [
    { id: "graph", label: "Context graph & prompts", testId: "tab-context-graph" },
    { id: "hubspot", label: "HubSpot schema sync", testId: "tab-hubspot-sync" },
    { id: "telemetry", label: "MCP telemetry", testId: "tab-telemetry" },
    { id: "sop", label: "SOP queue & MCP access", testId: "tab-sop-access" },
  ];

  return (
    <div data-testid="context-studio" className="space-y-6">
      <MotionHeader tenantSlug={tenantSlug} />
      <div className="flex flex-wrap gap-2 border-b border-[#e4e2ee] pb-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            data-testid={t.testId}
            onClick={() => setTab(t.id)}
            className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${
              tab === t.id ? "bg-penguin-soft text-penguin" : "text-[#4a4660] hover:bg-[#f2f0fa]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {message ? (
        <p className="rounded-md bg-[#f6f5fb] px-3 py-2 text-[13px] text-penguin" data-testid="studio-message">
          {message}
        </p>
      ) : null}

      {tab === "graph" ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <section className="rounded-xl border border-[#e4e2ee] bg-white p-4">
            <MotionFilters
              filterCategory={filterCategory}
              setFilterCategory={setFilterCategory}
              filterQ={filterQ}
              setFilterQ={setFilterQ}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="context-entry-new"
                className="rounded-md bg-penguin px-3 py-1.5 text-[13px] font-semibold text-white"
                onClick={() =>
                  setEditing({
                    id: "",
                    slug: "",
                    category: "GUARDRAIL_RULE",
                    title: "",
                    summary: "",
                    contentMarkdown: "",
                    division: null,
                    hubspotObjectType: null,
                    hubspotInternalId: null,
                    tags: [],
                    source: "MANUAL",
                    isActive: true,
                    adminEdited: true,
                  })
                }
              >
                New context entry
              </button>
              <button
                type="button"
                data-testid="prompt-new"
                className="rounded-md border border-penguin px-3 py-1.5 text-[13px] font-semibold text-penguin"
                onClick={() =>
                  setEditingPrompt({
                    id: "",
                    slug: "",
                    title: "",
                    description: "",
                    division: null,
                    argumentsSchema: { type: "object", properties: {} },
                    templateBody: "",
                    isActive: true,
                  })
                }
              >
                New MCP prompt
              </button>
            </div>
            <ul className="mt-4 divide-y divide-[#eeecf5]" data-testid="context-entry-list">
              {filteredEntries.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center gap-2 py-2 text-[13px]">
                  <span className="font-medium text-[#16122b]">{row.title}</span>
                  <span className="rounded bg-[#f2f0fa] px-1.5 py-0.5 text-[11px]">{row.category}</span>
                  {row.adminEdited ? <span className="text-[11px] text-penguin">adminEdited</span> : null}
                  <span className="text-[#8a8699]">{row.source}</span>
                  <button type="button" className="ml-auto text-penguin hover:underline" onClick={() => setEditing(row)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-[#a33] hover:underline"
                    onClick={async () => {
                      await fetch(`/api/admin/context/${row.id}${qs(tenantSlug)}`, { method: "DELETE" });
                      await loadGraph();
                    }}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
            <h3 className="mt-6 text-[14px] font-semibold">MCP prompts</h3>
            <ul className="mt-2 divide-y divide-[#eeecf5]" data-testid="prompt-list">
              {prompts.map((p) => (
                <li key={p.id} className="flex items-center gap-2 py-2 text-[13px]">
                  <span className="font-medium">{p.title}</span>
                  <code className="text-[11px] text-[#6b6880]">{p.slug}</code>
                  <button type="button" className="ml-auto text-penguin" onClick={() => setEditingPrompt(p)}>
                    Edit
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <aside className="rounded-xl border border-[#e4e2ee] bg-white p-4">
            {editing ? (
              <form onSubmit={saveEntry} className="space-y-2 text-[13px]" data-testid="context-entry-form">
                <h3 className="font-semibold">{editing.id ? "Edit entry" : "New entry"}</h3>
                <input name="title" required defaultValue={editing.title} placeholder="Title" className="w-full rounded border px-2 py-1" />
                <input name="slug" defaultValue={editing.slug} placeholder="slug" className="w-full rounded border px-2 py-1" />
                <select name="category" defaultValue={editing.category} className="w-full rounded border px-2 py-1">
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select name="division" defaultValue={editing.division ?? ""} className="w-full rounded border px-2 py-1">
                  <option value="">All divisions</option>
                  {divisions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <textarea name="summary" rows={2} defaultValue={editing.summary} className="w-full rounded border px-2 py-1" />
                <textarea
                  name="contentMarkdown"
                  rows={8}
                  defaultValue={editing.contentMarkdown}
                  className="w-full rounded border px-2 py-1 font-mono text-[12px]"
                />
                <input name="hubspotObjectType" defaultValue={editing.hubspotObjectType ?? ""} placeholder="hubspotObjectType" className="w-full rounded border px-2 py-1" />
                <input name="tags" defaultValue={editing.tags.join(", ")} placeholder="tags, comma separated" className="w-full rounded border px-2 py-1" />
                <label className="flex items-center gap-2">
                  <input name="isActive" type="checkbox" defaultChecked={editing.isActive} /> Active
                </label>
                <button type="submit" disabled={busy} className="w-full rounded bg-penguin py-2 font-semibold text-white">
                  Save entry
                </button>
              </form>
            ) : editingPrompt ? (
              <form onSubmit={savePrompt} className="space-y-2 text-[13px]" data-testid="prompt-form">
                <h3 className="font-semibold">{editingPrompt.id ? "Edit prompt" : "New prompt"}</h3>
                <input name="title" required defaultValue={editingPrompt.title} className="w-full rounded border px-2 py-1" />
                <input name="slug" defaultValue={editingPrompt.slug} className="w-full rounded border px-2 py-1" />
                <textarea name="description" rows={2} defaultValue={editingPrompt.description} className="w-full rounded border px-2 py-1" />
                <textarea
                  name="argumentsSchema"
                  rows={4}
                  defaultValue={JSON.stringify(editingPrompt.argumentsSchema, null, 2)}
                  className="w-full rounded border px-2 py-1 font-mono text-[11px]"
                />
                <textarea name="templateBody" rows={6} defaultValue={editingPrompt.templateBody} className="w-full rounded border px-2 py-1 font-mono text-[11px]" />
                <label className="flex items-center gap-2">
                  <input name="isActive" type="checkbox" defaultChecked={editingPrompt.isActive} /> Active
                </label>
                <button type="submit" disabled={busy} className="w-full rounded bg-penguin py-2 font-semibold text-white">
                  Save prompt
                </button>
              </form>
            ) : (
              <p className="text-[13px] text-[#5f5b73]">Select an entry or prompt to edit, or create a new one.</p>
            )}
          </aside>
        </div>
      ) : null}

      {tab === "hubspot" ? (
        <section className="rounded-xl border border-[#e4e2ee] bg-white p-4" data-testid="hubspot-connection-panel">
          <HubSpotPanel
            connection={connection}
            tenantSlug={tenantSlug}
            onRefresh={loadHubSpot}
            setBusy={setBusy}
            busy={busy}
          />
        </section>
      ) : null}

      {tab === "telemetry" ? (
        <section className="space-y-4" data-testid="telemetry-panel">
          <TelemetryCards telemetry={telemetry} />
          <div className="rounded-xl border border-[#e4e2ee] bg-white p-4">
            <h3 className="text-[14px] font-semibold">Zero-hit knowledge gaps</h3>
            <ul className="mt-2 divide-y" data-testid="gap-list">
              {gaps.map((g) => (
                <li key={g.id} className="flex items-center gap-2 py-2 text-[13px]">
                  <span className="font-mono text-[12px]">{g.toolName}</span>
                  <span className="flex-1 truncate">{g.queryText ?? "(no query)"}</span>
                  <button
                    type="button"
                    data-testid={`gap-draft-${g.id}`}
                    className="rounded border border-penguin px-2 py-1 text-[12px] text-penguin"
                    onClick={async () => {
                      await fetch(`/api/admin/context/gaps/${g.id}/draft${qs(tenantSlug)}`, { method: "POST" });
                      setTab("sop");
                    }}
                  >
                    Draft SOP from Gap
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {tab === "sop" ? (
        <section className="grid gap-4 lg:grid-cols-2">
          <SopQueue drafts={drafts} tenantSlug={tenantSlug} onReload={loadSop} />
          <McpAccessPanel access={mcpAccess} tenantSlug={tenantSlug} onReload={loadSop} />
        </section>
      ) : null}
    </div>
  );
}

function MotionHeader({ tenantSlug }: { tenantSlug: string }) {
  return (
    <div>
      <h1 className="font-display text-[22px] font-semibold text-[#16122b]">Context Studio</h1>
      <p className="mt-1 text-[13.5px] text-[#5f5b73]">
        Tenant: <strong>{tenantSlug}</strong> — curate CRM context, sync HubSpot schema (read-only), review MCP telemetry, and approve SOP drafts.
      </p>
    </div>
  );
}

function MotionFilters({
  filterCategory,
  setFilterCategory,
  filterQ,
  setFilterQ,
}: {
  filterCategory: string;
  setFilterCategory: (v: string) => void;
  filterQ: string;
  setFilterQ: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <select
        data-testid="filter-category"
        value={filterCategory}
        onChange={(e) => setFilterCategory(e.target.value)}
        className="rounded border px-2 py-1 text-[13px]"
      >
        <option value="">All categories</option>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <input
        data-testid="filter-search"
        value={filterQ}
        onChange={(e) => setFilterQ(e.target.value)}
        placeholder="Search title or slug"
        className="min-w-[200px] flex-1 rounded border px-2 py-1 text-[13px]"
      />
    </div>
  );
}

function HubSpotPanel({
  connection,
  tenantSlug,
  onRefresh,
  setBusy,
  busy,
}: {
  connection: Record<string, unknown> | null;
  tenantSlug: string;
  onRefresh: () => Promise<void>;
  setBusy: (b: boolean) => void;
  busy: boolean;
}) {
  const qs = `?tenant=${encodeURIComponent(tenantSlug)}`;
  return (
    <form
      className="space-y-3 text-[13px]"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const fd = new FormData(e.currentTarget);
        await fetch(`/api/admin/hubspot-connection${qs}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            hubId: fd.get("hubId"),
            portalName: fd.get("portalName"),
            accessToken: fd.get("accessToken"),
            syncEnabled: fd.get("syncEnabled") === "on",
          }),
        });
        setBusy(false);
        await onRefresh();
      }}
    >
      <h3 className="text-[15px] font-semibold">HubSpot private app connection</h3>
      <p className="text-[12.5px] text-[#5f5b73]">Tokens are encrypted at rest. API never returns plaintext.</p>
      <label className="block">
        Hub ID
        <input name="hubId" defaultValue={String(connection?.hubId ?? "")} className="mt-1 w-full rounded border px-2 py-1" data-testid="hubspot-hub-id" />
      </label>
      <label className="block">
        Portal name
        <input name="portalName" defaultValue={String(connection?.portalName ?? "")} className="mt-1 w-full rounded border px-2 py-1" />
      </label>
      <label className="block">
        Private app access token {connection?.hasAccessToken ? "(saved — leave blank to keep)" : ""}
        <input name="accessToken" type="password" autoComplete="off" className="mt-1 w-full rounded border px-2 py-1" data-testid="hubspot-access-token" />
      </label>
      <label className="flex items-center gap-2">
        <input name="syncEnabled" type="checkbox" defaultChecked={connection?.syncEnabled !== false} data-testid="hubspot-sync-enabled" /> Sync enabled
      </label>
      {connection?.lastSyncStatus ? (
        <p data-testid="hubspot-last-sync" className="rounded bg-[#f6f5fb] px-2 py-1 text-[12px]">
          Last sync: {String(connection.lastSyncStatus)} {connection.lastSyncedAt ? `at ${String(connection.lastSyncedAt)}` : ""}
        </p>
      ) : null}
      <MotionHubSpotActions tenantSlug={tenantSlug} qs={qs} busy={busy} setBusy={setBusy} onRefresh={onRefresh} />
      <button type="submit" disabled={busy} className="rounded bg-penguin px-4 py-2 font-semibold text-white" data-testid="hubspot-save-connection">
        Save connection
      </button>
    </form>
  );
}

function MotionHubSpotActions({
  tenantSlug,
  qs,
  busy,
  setBusy,
  onRefresh,
}: {
  tenantSlug: string;
  qs: string;
  busy: boolean;
  setBusy: (b: boolean) => void;
  onRefresh: () => Promise<void>;
}) {
  return (
    <button
      type="button"
      data-testid="hubspot-sync-now"
      disabled={busy}
      className="rounded border border-penguin px-4 py-2 font-semibold text-penguin"
      onClick={async () => {
        setBusy(true);
        const apiBase = (document.getElementById("hubspot-mock-base") as HTMLInputElement | null)?.value;
        await fetch(`/api/admin/hubspot-sync${qs}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(apiBase ? { apiBaseUrl: apiBase } : {}),
        });
        setBusy(false);
        await onRefresh();
      }}
    >
      Sync now (read-only schema)
    </button>
  );
}

function TelemetryCards({ telemetry }: { telemetry: Record<string, unknown> | null }) {
  const summary = (telemetry?.summary ?? {}) as Record<string, number>;
  return (
    <div className="grid gap-3 sm:grid-cols-4" data-testid="telemetry-kpis">
      {[
        { label: "Total MCP calls", value: summary.total ?? 0, testId: "kpi-total" },
        { label: "Zero-hit gaps", value: summary.zeroHitCount ?? 0, testId: "kpi-zero-hit" },
        { label: "Zero-hit rate", value: `${Math.round((summary.zeroHitRate ?? 0) * 100)}%`, testId: "kpi-zero-rate" },
        { label: "Avg latency (ms)", value: summary.avgLatencyMs ?? 0, testId: "kpi-latency" },
      ].map((k) => (
        <div key={k.testId} className="rounded-xl border border-[#e4e2ee] bg-white p-4" data-testid={k.testId}>
          <p className="text-[12px] text-[#5f5b73]">{k.label}</p>
          <p className="mt-1 text-[20px] font-semibold text-[#16122b]">{k.value}</p>
        </div>
      ))}
    </div>
  );
}

function SopQueue({
  drafts,
  tenantSlug,
  onReload,
}: {
  drafts: Record<string, unknown>[];
  tenantSlug: string;
  onReload: () => Promise<void>;
}) {
  const qs = `?tenant=${encodeURIComponent(tenantSlug)}`;
  return (
    <div className="rounded-xl border border-[#e4e2ee] bg-white p-4" data-testid="sop-queue">
      <h3 className="text-[14px] font-semibold">SOP draft queue</h3>
      <ul className="mt-2 divide-y">
        {drafts.map((d) => {
          const id = String(d.id);
          return (
            <li key={id} className="space-y-2 py-3 text-[13px]">
              <div className="font-medium">{String(d.title)}</div>
              <div className="text-[12px] text-[#6b6880]">{String(d.status)}</div>
              <textarea
                data-testid={`sop-markdown-${id}`}
                defaultValue={String(d.proposedMarkdown ?? "")}
                rows={4}
                className="w-full rounded border px-2 py-1 font-mono text-[11px]"
                id={`sop-md-${id}`}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  data-testid={`sop-approve-${id}`}
                  className="rounded bg-penguin px-2 py-1 text-[12px] font-semibold text-white"
                  onClick={async () => {
                    const md = (document.getElementById(`sop-md-${id}`) as HTMLTextAreaElement).value;
                    await fetch(`/api/admin/sop-drafts/${id}${qs}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "approve",
                        proposedMarkdown: md,
                        slug: String(d.slug ?? `sop-${id.slice(0, 8)}`),
                        title: String(d.title),
                      }),
                    });
                    await onReload();
                  }}
                >
                  Approve & Publish
                </button>
                <button
                  type="button"
                  className="rounded border px-2 py-1 text-[12px]"
                  onClick={async () => {
                    await fetch(`/api/admin/sop-drafts/${id}${qs}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "reject", reviewNotes: "Not needed" }),
                    });
                    await onReload();
                  }}
                >
                  Reject
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function McpAccessPanel({
  access,
  tenantSlug,
  onReload,
}: {
  access: { apiKeys: unknown[]; oauthTokens: unknown[] } | null;
  tenantSlug: string;
  onReload: () => Promise<void>;
}) {
  const qs = `?tenant=${encodeURIComponent(tenantSlug)}`;
  const keys = (access?.apiKeys ?? []) as { id: string; keyPrefix: string; userEmail: string; status: string }[];
  return (
    <div className="rounded-xl border border-[#e4e2ee] bg-white p-4" data-testid="mcp-access-audit">
      <h3 className="text-[14px] font-semibold">Tenant MCP access</h3>
      <table className="mt-2 w-full text-left text-[12px]">
        <thead>
          <tr className="text-[#6b6880]">
            <th className="py-1">User</th>
            <th>Credential</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {keys.map((k) => (
            <tr key={k.id} data-testid={`mcp-key-row-${k.id}`}>
              <td className="py-1">{k.userEmail}</td>
              <td>
                {k.keyPrefix}… ({k.status})
              </td>
              <td>
                {k.status === "active" ? (
                  <button
                    type="button"
                    data-testid={`revoke-key-${k.id}`}
                    className="text-[#a33]"
                    onClick={async () => {
                      await fetch(`/api/admin/mcp-access/revoke${qs}`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ kind: "api_key", id: k.id }),
                      });
                      await onReload();
                    }}
                  >
                    Revoke
                  </button>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}