"use client";

import { useSeen, useShell } from "@/store/store";
import { SNOWFLAKE_TABLES, SYNC_LOGS, SYNC_OBJECTS, SYNC_RECORDS, SYNC_RUNS, syncCounts, type SyncObjectName, type SyncRecord } from "@/tenants/fusion/sync-sample";
import { A, cx } from "../ui";

const TABS = [
  { id: "dashboard", label: "Dashboard", to: "/sync-dashboard" },
  { id: "records", label: "Records", to: "/sync-dashboard/records" },
  { id: "quality", label: "Data quality", to: "/sync-dashboard/quality" },
  { id: "mapping", label: "Mapping", to: "/sync-dashboard/mapping" },
  { id: "runs", label: "Runs & logs", to: "/sync-dashboard/runs" },
] as const;

function Shell({ tab, children }: { tab: string; children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-gray-100 text-gray-900" data-testid="fusion-sync-dashboard">
      <header className="bg-gray-950 px-6 py-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[18px] font-semibold">Fusion · Snowflake → HubSpot</h1>
            <a href="/launchpad" data-testid="sync-exit-launchpad" className="text-[12px] text-gray-300 underline-offset-2 hover:text-white hover:underline">
              Back to Penguin Training Launchpad
            </a>
          </div>
          <ModePill />
        </div>
        <nav className="mt-4 flex flex-wrap gap-1" aria-label="Sync dashboard">
          {TABS.map((item) => (
            <A
              key={item.id}
              to={item.to}
              data-testid={`sync-tab-${item.id}`}
              data-tour={`sync-tab-${item.id}`}
              className={cx(
                "rounded-md px-3 py-1.5 text-[13px] font-medium",
                tab === item.id ? "bg-white text-gray-950" : "text-gray-300 hover:bg-white/10 hover:text-white",
              )}
            >
              {item.label}
            </A>
          ))}
        </nav>
      </header>
      <div className="p-6">{children}</div>
    </div>
  );
}

function ModePill() {
  const { world } = useShell();
  const reviewed = world.flags["seen.fusion.sync.dashboard"] === true;
  return (
    <div className="flex items-center gap-2">
      <span className="rounded-full bg-amber-400/20 px-2.5 py-1 text-[12px] font-semibold text-amber-200" data-testid="sync-mode-pill" data-tour="sync-mode-pill">
        Dry run
      </span>
      <span className="rounded-full bg-white/10 px-2.5 py-1 text-[12px] text-gray-200" data-testid="sync-status-pill">
        Idle · next sync around :20 UTC
      </span>
      {reviewed ? <span className="text-[11px] text-gray-400">Mode checked</span> : null}
    </div>
  );
}

export function FusionSyncApp({ tab }: { tab?: string }) {
  const current = tab === "records" || tab === "quality" || tab === "mapping" || tab === "runs" ? tab : "dashboard";
  if (current === "records") return <RecordsTab />;
  if (current === "quality") return <QualityTab />;
  if (current === "mapping") return <MappingTab />;
  if (current === "runs") return <RunsTab />;
  return <DashboardTab />;
}

function actionButton(testId: string, label: string, flagKey: string) {
  return { testId, label, flagKey };
}

function DashboardTab() {
  const { world, dispatch } = useShell();
  useSeen("seen.fusion.sync.dashboard", true);
  const notice = world.ui["fusion.sync.notice"] ?? "";
  const run = (flagKey: string, message: string) => {
    dispatch([
      { t: "flag", k: flagKey },
      { t: "ui", k: "fusion.sync.notice", v: message },
    ]);
  };
  const totals = syncCounts();
  return (
    <Shell tab="dashboard">
      <p className="max-w-[46rem] text-[13px] text-gray-600">
        Snowflake rebuilds VAULT and REPORTING about once an hour, finishing around :01–:05 UTC. This middleware runs around :20 and takes about two minutes. Running it faster does not find new rows unless Fusion refreshes Snowflake faster. This sandbox does not send to portal 2305717.
      </p>
      <div className="mt-4 flex flex-wrap gap-3 text-[13px]">
        <Stat label="Ready" value={totals.ready} />
        <Stat label="Held back" value={totals.blocked + totals.excluded} />
        <Stat label="In HubSpot" value={totals.inHubspot} />
      </div>
      <section className="mt-5 rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="text-[15px] font-semibold">Pipeline</h2>
        <p className="mt-1 text-[12px] text-gray-500">Snowflake VAULT → Postgres staging → HubSpot</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Stage title="Load from Snowflake" detail="ingest">
            <RunButton {...actionButton("sync-load-snowflake", "Run", "fusion.sync.load")} onRun={() => run("fusion.sync.load", "Load from Snowflake finished on the staged sample.")} />
            <RunButton testId="sync-full-reload" label="Full reload" onRun={() => run("fusion.sync.reload", "Full reload queued on the staged sample.")} />
          </Stage>
          <Stage title="Build HubSpot payloads" detail="prepare">
            <RunButton {...actionButton("sync-build-payloads", "Run", "fusion.sync.prepare")} onRun={() => run("fusion.sync.prepare", "Payloads built. Ready, Blocked, and Excluded are on Records.")} />
          </Stage>
          <Stage title="HubSpot setup" detail="setup">
            <RunButton testId="sync-setup-check" label="Check" onRun={() => run("fusion.sync.setup-check", "Check looked for missing properties. Existing field definitions were not modified.")} />
            <RunButton testId="sync-setup-apply" label="Apply" onRun={() => run("fusion.sync.setup-apply", "Apply would create missing custom properties only. Nothing was changed in this sandbox.")} />
          </Stage>
          <Stage title="Push to HubSpot" detail="push">
            <RunButton {...actionButton("sync-preview", "Preview", "fusion.sync.preview")} onRun={() => run("fusion.sync.preview", "Preview is a dry-run sample. No records were sent.")} />
            <RunButton {...actionButton("sync-push-sample", "Push sample", "fusion.sync.push-sample")} onRun={() => run("fusion.sync.push-sample", "Push sample selected the recent placed candidates with email and at least two submissions, plus related records. Dry run kept them here.")} />
            <RunButton testId="sync-push-all" label="Push all" onRun={() => run("fusion.sync.push-all", "Push all would send every Ready row. Dry run blocked the send.")} />
          </Stage>
        </div>
        {notice ? <p className="mt-3 rounded-md bg-gray-50 px-3 py-2 text-[13px] text-gray-700" data-testid="sync-notice">{notice}</p> : null}
      </section>
      <section className="mt-5 rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="text-[15px] font-semibold">Snowflake tables</h2>
        <table className="mt-3 w-full text-left text-[12.5px]">
          <thead className="text-[11px] uppercase tracking-wide text-gray-500">
            <tr>
              <th className="py-1">Table</th>
              <th>Rows staged</th>
              <th>Last full load</th>
              <th>Last run</th>
              <th>Table rebuilt (CT)</th>
              <th>Watermark (UTC)</th>
            </tr>
          </thead>
          <tbody>
            {SNOWFLAKE_TABLES.map((row) => (
              <tr key={row.table} className="border-t border-gray-100">
                <td className="py-1.5 font-medium">{row.table}</td>
                <td>{row.rows}</td>
                <td>{row.lastFullLoad}</td>
                <td>{row.lastRun}</td>
                <td>{row.rebuilt}</td>
                <td>{row.watermark}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </Shell>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-4 py-3">
      <p className="text-[11px] uppercase tracking-wide text-gray-500">{label}</p>
      <p className="text-[20px] font-semibold">{value}</p>
    </div>
  );
}

function Stage({ title, detail, children }: { title: string; detail: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-gray-200 p-3">
      <p className="text-[13px] font-semibold">{title}</p>
      <p className="text-[11px] text-gray-500">{detail}</p>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function RunButton({ testId, label, onRun }: { testId: string; label: string; flagKey?: string; onRun: () => void }) {
  return (
    <button type="button" data-testid={testId} data-tour={testId} onClick={onRun} className="rounded-md bg-gray-950 px-2.5 py-1 text-[12px] font-semibold text-white hover:bg-gray-800">
      {label}
    </button>
  );
}

function RecordsTab() {
  const { world, dispatch, navigate } = useShell();
  useSeen("seen.fusion.sync.records", true);
  const object = (world.ui["fusion.sync.object"] || "All") as SyncObjectName | "All";
  const status = world.ui["fusion.sync.status"] || "All";
  const query = world.ui["fusion.sync.query"] ?? "";
  const drawerId = world.ui["fusion.sync.drawer"] ?? "";
  const drawer = SYNC_RECORDS.find((row) => row.id === drawerId);
  const rows = SYNC_RECORDS.filter((row) => {
    if (object !== "All" && row.object !== object) return false;
    if (status === "Ready" || status === "Blocked" || status === "Excluded") {
      if (row.status !== status) return false;
    }
    if (status === "HubSpot errors" && row.hubspotStatus !== "Rejected by HubSpot") return false;
    if (status === "Demo sample only" && !row.demoSample) return false;
    const blob = `${row.name} ${row.email} ${row.bullhornId}`.toLowerCase();
    if (query && !blob.includes(query.toLowerCase())) return false;
    return true;
  });
  return (
    <Shell tab="records">
      <div className="flex flex-wrap gap-1.5">
        <Pill testId="sync-object-all" active={object === "All"} onClick={() => dispatch({ t: "ui", k: "fusion.sync.object", v: "All" })}>All</Pill>
        {SYNC_OBJECTS.map((name) => (
          <Pill key={name} testId={`sync-object-${name.toLowerCase()}`} active={object === name} onClick={() => dispatch({ t: "ui", k: "fusion.sync.object", v: name })}>
            {name}
          </Pill>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {["All", "Ready", "Blocked", "Excluded", "HubSpot errors", "Demo sample only"].map((name) => (
          <Pill key={name} testId={`sync-status-${name.toLowerCase().replaceAll(" ", "-")}`} active={status === name} onClick={() => dispatch({ t: "ui", k: "fusion.sync.status", v: name })}>
            {name}
          </Pill>
        ))}
      </div>
      <input
        value={query}
        onChange={(event) => dispatch({ t: "ui", k: "fusion.sync.query", v: event.target.value })}
        placeholder="Name, email, facility or Bullhorn ID"
        aria-label="Search staged records"
        data-testid="sync-record-search"
        className="mt-3 h-9 w-full max-w-md rounded-md border border-gray-300 px-3 text-[13px]"
      />
      <table className="mt-4 w-full overflow-hidden rounded-lg border border-gray-200 bg-white text-left text-[13px]">
        <thead className="bg-gray-50 text-[11px] uppercase tracking-wide text-gray-500">
          <tr>
            <th className="px-3 py-2">Name</th>
            <th className="px-3 py-2">Object</th>
            <th className="px-3 py-2">Bullhorn ID</th>
            <th className="px-3 py-2">Status</th>
            <th className="px-3 py-2">HubSpot</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} data-testid={`sync-row-${row.id}`} data-tour={`sync-row-${row.id}`} className="cursor-pointer border-t border-gray-100 hover:bg-gray-50" onClick={() => dispatch({ t: "ui", k: "fusion.sync.drawer", v: row.id })}>
              <td className="px-3 py-2 font-medium">{row.name}</td>
              <td className="px-3 py-2">{row.object}</td>
              <td className="px-3 py-2">{row.bullhornId}</td>
              <td className="px-3 py-2">{row.status}</td>
              <td className="px-3 py-2">{row.hubspotStatus}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" className="mt-3 text-[12px] font-semibold text-gray-700 underline" onClick={() => navigate("/sync-dashboard/quality")}>
        Export is a CSV of this filter. Open Data quality for the held-back rules.
      </button>
      {drawer ? <Drawer record={drawer} onClose={() => dispatch({ t: "ui", k: "fusion.sync.drawer", v: "" })} /> : null}
    </Shell>
  );
}

function Pill({ testId, active, onClick, children }: { testId: string; active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" data-testid={testId} data-tour={testId} onClick={onClick} className={active ? "rounded-full bg-gray-950 px-3 py-1 text-[12px] font-semibold text-white" : "rounded-full border border-gray-300 bg-white px-3 py-1 text-[12px] font-semibold text-gray-700"}>
      {children}
    </button>
  );
}

function Drawer({ record, onClose }: { record: SyncRecord; onClose: () => void }) {
  const { world, dispatch } = useShell();
  const tab = world.ui["fusion.sync.drawerTab"] || "linked";
  const select = (id: string) => {
    dispatch([
      { t: "ui", k: "fusion.sync.drawerTab", v: id },
      ...(id === "payload" ? [{ t: "flag" as const, k: "fusion.sync.sawPayload" }] : []),
    ]);
  };
  return (
    <div className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[440px] flex-col border-l border-gray-200 bg-white shadow-2xl" data-testid="sync-record-drawer">
      <header className="flex items-start justify-between gap-3 border-b border-gray-200 px-4 py-3">
        <div>
          <p className="text-[12px] text-gray-500">{record.object}</p>
          <h2 className="text-[16px] font-semibold">{record.name}</h2>
          <p className="text-[12px] text-gray-600">Bullhorn ID {record.bullhornId}</p>
          <p className="text-[12px] text-gray-600">{record.hubspotStatus}{record.reason ? ` · ${record.reason}` : ""}</p>
        </div>
        <button type="button" onClick={onClose} className="text-[12px] font-semibold text-gray-600">Close</button>
      </header>
      <div className="flex gap-2 border-b border-gray-200 px-4">
        {[
          ["linked", "Linked records"],
          ["payload", "HubSpot payload"],
          ["snowflake", "Snowflake row"],
        ].map(([id, label]) => (
          <button key={id} type="button" data-testid={`sync-drawer-tab-${id}`} data-tour={`sync-drawer-tab-${id}`} onClick={() => select(id)} className={tab === id ? "border-b-2 border-gray-950 py-2 text-[12px] font-semibold" : "py-2 text-[12px] font-semibold text-gray-500"}>
            {label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-3 text-[13px]">
        {tab === "linked" ? (
          <ul className="space-y-2">
            {record.linked.length === 0 ? <li className="text-gray-500">No linked records.</li> : null}
            {record.linked.map((item) => (
              <li key={item.label}><span className="font-semibold">{item.label}.</span> {item.detail}</li>
            ))}
          </ul>
        ) : null}
        {tab === "payload" ? (
          <table className="w-full text-left">
            <tbody>
              {record.payload.map((row) => (
                <tr key={row.internalName} className="border-b border-gray-100">
                  <td className="py-1.5 pr-2">{row.label}<div className="text-[11px] text-gray-500">{row.internalName}</div></td>
                  <td className="py-1.5">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
        {tab === "snowflake" ? (
          <pre className="overflow-x-auto rounded-md bg-gray-950 p-3 text-[12px] text-gray-100">{JSON.stringify(record.snowflake, null, 2)}</pre>
        ) : null}
      </div>
    </div>
  );
}

function QualityTab() {
  const { dispatch, navigate } = useShell();
  useSeen("seen.fusion.sync.quality", true);
  const blocked = syncCounts().blocked;
  const rejected = syncCounts().rejected;
  const openBlocked = () => {
    dispatch([
      { t: "flag", k: "fusion.sync.quality.blocked" },
      { t: "ui", k: "fusion.sync.status", v: "Blocked" },
    ]);
    navigate("/sync-dashboard/records");
  };
  return (
    <Shell tab="quality">
      <section className="rounded-lg border border-gray-200 bg-white p-4 text-[13px]">
        <h2 className="text-[15px] font-semibold">Scope, email, and delete rules</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-700">
          <li>Quick-apply New Lead rows on DO NOT USE - QUICK APPLY APPS are excluded from Submissions and rolled up on the contact.</li>
          <li>Emails shared by more than 20 candidates are treated as placeholders and excluded.</li>
          <li>Bullhorn deletes are excluded.</li>
        </ul>
      </section>
      <section className="mt-4 rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="text-[15px] font-semibold">Needs attention</h2>
        <button type="button" data-testid="sync-needs-blocked" data-tour="sync-needs-blocked" onClick={openBlocked} className="mt-2 text-left text-[13px] font-semibold text-gray-950 underline">
          Blocked {blocked} · Rejected by HubSpot {rejected}
        </button>
      </section>
    </Shell>
  );
}

const MAPPING = [
  { object: "Candidates", upsert: "bullhorn_candidate_id", rows: ["email · standard", "specialty · custom", "primary_recruiter_email_snowflake · custom", "fms_application_count · custom"] },
  { object: "Facilities", upsert: "bullhorn_client_corporation_id", rows: ["name · standard", "record_id_bullhorn · custom"] },
  { object: "Jobs", upsert: "bullhorn_job_order_id", rows: ["job_id · custom"] },
  { object: "Submissions", upsert: "bullhorn_submission_id", rows: ["fms_submitted_at · custom", "date_web_response · custom"] },
  { object: "Placements", upsert: "placement_id", rows: ["bill_rate · custom", "pay_rate · custom"] },
  { object: "Applications", upsert: "application_uid", rows: ["source · custom", "utm_campaign · custom"] },
];

function MappingTab() {
  const { world, dispatch } = useShell();
  const open = world.ui["fusion.sync.mapping"] ?? "";
  return (
    <Shell tab="mapping">
      <p className="text-[13px] text-gray-700">Association badges: Keyed on Bullhorn IDs. Excluded Snowflake columns include free-text descriptions, birth date, gender, and vaccination.</p>
      <div className="mt-4 space-y-2">
        {MAPPING.map((group) => (
          <div key={group.object} className="rounded-lg border border-gray-200 bg-white">
            <button
              type="button"
              data-testid={`sync-mapping-${group.object.toLowerCase()}`}
              data-tour={`sync-mapping-${group.object.toLowerCase()}`}
              onClick={() => dispatch({ t: "ui", k: "fusion.sync.mapping", v: group.object })}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-[13px] font-semibold"
            >
              <span>{group.object}</span>
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px]">upsert key {group.upsert}</span>
            </button>
            {open === group.object ? (
              <ul className="border-t border-gray-100 px-4 py-2 text-[13px] text-gray-700">
                {group.rows.map((row) => <li key={row} className="py-1">{row}</li>)}
              </ul>
            ) : null}
          </div>
        ))}
      </div>
    </Shell>
  );
}

function RunsTab() {
  const { world, dispatch } = useShell();
  const level = world.ui["fusion.sync.logs"] || "all";
  const logs = SYNC_LOGS.filter((row) => level === "all" || row.level === level);
  return (
    <Shell tab="runs">
      <table className="w-full rounded-lg border border-gray-200 bg-white text-left text-[13px]">
        <thead className="text-[11px] uppercase tracking-wide text-gray-500">
          <tr>
            <th className="px-3 py-2">Stage</th>
            <th className="px-3 py-2">Status</th>
            <th className="px-3 py-2">Started</th>
            <th className="px-3 py-2">Took</th>
            <th className="px-3 py-2">Trigger</th>
          </tr>
        </thead>
        <tbody>
          {SYNC_RUNS.map((run) => (
            <tr key={run.id} className="border-t border-gray-100">
              <td className="px-3 py-2">{run.stage}</td>
              <td className="px-3 py-2">{run.status}</td>
              <td className="px-3 py-2">{run.started}</td>
              <td className="px-3 py-2">{run.took}</td>
              <td className="px-3 py-2">{run.trigger}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {["all", "error", "warn", "dry_run", "info"].map((name) => (
          <Pill key={name} testId={`sync-log-${name}`} active={level === name} onClick={() => dispatch({ t: "ui", k: "fusion.sync.logs", v: name })}>
            {name}
          </Pill>
        ))}
      </div>
      <ul className="mt-3 space-y-2 text-[13px]">
        {logs.map((row) => (
          <li key={row.id} className="rounded-md border border-gray-200 bg-white px-3 py-2">
            <span className="font-semibold">{row.level}</span> · {row.stage} · {row.message}
          </li>
        ))}
      </ul>
    </Shell>
  );
}

