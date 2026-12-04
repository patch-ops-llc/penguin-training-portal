"use client";

import { useMemo, useState } from "react";
import { HubSpotSprocket } from "@/components/brand";
import { useShell } from "@/store/store";
import { FUSION_MANAGED_EVENTS } from "@/tenants/fusion/managed-events";
import { FUSION_CONTACTS, contactName } from "@/tenants/fusion/records";
import { Icon, type IconName } from "../icons";
import { BreezeCopilotPanel } from "../components/breeze-copilot-panel";
import { PreferencesModal } from "../components/preferences-modal";
import { SupportHelpDrawer } from "../components/support-help-drawer";
import { A, cx } from "../ui";

const TOP = [
  { to: "/home", label: "Home", icon: "home" as IconName, testId: "nav-home" },
];

const CRM = [
  { to: "/contacts", label: "Contacts", icon: "contacts" as IconName, testId: "nav-contacts" },
  { to: "/companies", label: "Companies", icon: "company" as IconName, testId: "nav-companies" },
  { to: "/deals", label: "Deals", icon: "deal" as IconName, testId: "nav-deals" },
  { to: "/tickets", label: "Tickets", icon: "ticket" as IconName, testId: "nav-tickets" },
  { to: "/tasks", label: "Tasks", icon: "task" as IconName, testId: "nav-tasks" },
  { to: "/segments", label: "Segments", icon: "segments" as IconName, testId: "nav-segments" },
];

const SECTIONS: { id: string; label: string; items: { to: string; label: string; testId: string }[] }[] = [
  { id: "marketing", label: "Marketing", items: [{ to: "/marketing", label: "Marketing Emails", testId: "nav-marketing-emails" }] },
  { id: "content", label: "Content", items: [{ to: "/content", label: "Landing Pages", testId: "nav-landing-pages" }] },
  {
    id: "sales",
    label: "Sales",
    items: [
      { to: "/sales", label: "Prospecting Agent", testId: "nav-prospecting-agent" },
      { to: "/sales", label: "Sales Workspace", testId: "nav-sales-workspace" },
    ],
  },
  {
    id: "service",
    label: "Service",
    items: [
      { to: "/service", label: "Help Desk", testId: "nav-help-desk" },
      { to: "/service", label: "Customer Agent", testId: "nav-customer-agent" },
    ],
  },
  {
    id: "platform",
    label: "Platform",
    items: [
      { to: "/reporting", label: "Dashboards", testId: "nav-dashboards" },
      { to: "/reporting", label: "Automation Overview", testId: "nav-automation-overview" },
      { to: "/reporting", label: "Agent Hub", testId: "nav-agent-hub" },
    ],
  },
];

const MORE_MENUS: Record<string, { label: string; to: string; testId: string; badge?: string }[]> = {
  CRM: [
    { label: "Contacts", to: "/contacts", testId: "more-contacts" },
    { label: "Companies", to: "/companies", testId: "more-companies" },
    { label: "Deals", to: "/deals", testId: "more-deals" },
    { label: "Tickets", to: "/tickets", testId: "more-tickets" },
    { label: "Tasks", to: "/tasks", testId: "more-tasks" },
    { label: "Segments", to: "/segments", testId: "more-segments" },
    { label: "Jobs", to: "/jobs", testId: "more-jobs" },
    { label: "Job Applications", to: "/job-applications", testId: "more-job-applications" },
    { label: "Submissions", to: "/submissions", testId: "more-submissions" },
    { label: "Placements", to: "/placements", testId: "more-placements" },
  ],
  Marketing: [{ label: "Marketing Emails", to: "/marketing", testId: "more-marketing-emails" }],
  Content: [{ label: "Landing Pages", to: "/content", testId: "more-landing-pages" }],
  Sales: [{ label: "Sales Workspace", to: "/sales", testId: "more-sales-workspace" }],
  Revenue: [{ label: "Quotes", to: "/sales", testId: "more-quotes" }],
  Service: [{ label: "Help Desk", to: "/service", testId: "more-help-desk" }],
  "Data Management": [
    { label: "Data Agent", to: "/reporting", testId: "more-data-agent" },
    { label: "Data Integration", to: "/reporting", testId: "more-data-integration" },
    { label: "Event Management", to: "/events", testId: "nav-event-management" },
    { label: "Data Quality", to: "/reporting", testId: "more-data-quality" },
    { label: "Data Studio", to: "/reporting", testId: "more-data-studio", badge: "Beta" },
    { label: "Data Model", to: "/reporting", testId: "more-data-model" },
    { label: "Data Enrichment", to: "/reporting", testId: "more-data-enrichment" },
  ],
  Agents: [{ label: "Agent Hub", to: "/reporting", testId: "more-agent-hub" }],
  Automation: [{ label: "Automation Overview", to: "/reporting", testId: "more-automation" }],
  Reporting: [{ label: "Dashboards", to: "/reporting", testId: "more-dashboards" }],
  "Work Management": [{ label: "Tasks", to: "/tasks", testId: "more-work-tasks" }],
  Development: [{ label: "Developer overview", to: "/reporting", testId: "more-development" }],
};

const MORE_LABELS = Object.keys(MORE_MENUS);

export function FusionChrome({ children }: { children: React.ReactNode }) {
  const { route, dispatch } = useShell();
  const section = route.segments[0] ?? "";
  const wizard = section === "events" && (route.segments[2] === "edit" || route.segments[1] === "new");
  const sync = section === "sync" || section === "sync-dashboard";
  const [breezeOpen, setBreezeOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  if (sync || wizard) {
    return (
      <div className="flex min-h-0 flex-1 flex-col bg-white">
        <main id="shell-main" data-testid="shell-main" data-tour="shell-main" className="hs-scroll min-h-0 flex-1 overflow-y-auto bg-white">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#1f1f1f]">
      <FusionTopBar
        onBreeze={() => {
          setBreezeOpen(true);
          dispatch({ t: "flag", k: "breeze.panelOpened" });
        }}
        onHelp={() => {
          setHelpOpen(true);
          dispatch({ t: "flag", k: "help.opened" });
        }}
        onPrefs={() => {
          setPrefsOpen(true);
          dispatch({ t: "flag", k: "prefs.modalOpened" });
        }}
      />
      <div className="flex min-h-0 flex-1">
        <FusionSidebar />
        <main id="shell-main" data-testid="shell-main" data-tour="shell-main" className="hs-scroll relative min-w-0 flex-1 overflow-y-auto bg-white">
          {children}
        </main>
      </div>
      <BreezeCopilotPanel open={breezeOpen} onClose={() => setBreezeOpen(false)} />
      <PreferencesModal open={prefsOpen} onClose={() => setPrefsOpen(false)} />
      <SupportHelpDrawer open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}

function FusionTopBar({ onBreeze, onHelp, onPrefs }: { onBreeze: () => void; onHelp: () => void; onPrefs: () => void }) {
  const { persona } = useShell();
  const [accountOpen, setAccountOpen] = useState(false);
  return (
    <header data-testid="hubspot-top-bar" className="relative z-40 flex h-12 shrink-0 items-center gap-3 bg-[#1f1f1f] px-3 text-white">
      <A to="/home" aria-label="HubSpot home" data-testid="hubspot-sprocket-home" className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-white/10">
        <HubSpotSprocket size={22} />
      </A>
      <FusionSearch />
      <button type="button" onClick={onBreeze} data-testid="breeze-copilot-btn" data-tour="breeze-copilot-btn" className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-transparent px-3 text-[13px] text-white hover:bg-white/10">
        <Icon name="plus" size={13} />
        <Icon name="sparkle" size={14} className="text-[#ff7a59]" />
        Breeze Assistant
      </button>
      <div className="ml-auto flex items-center gap-0.5 text-white/90">
        <IconButton label="Create"><Icon name="plus" size={16} /></IconButton>
        <IconButton label="Calling"><Icon name="call" size={16} /></IconButton>
        <IconButton label="Marketplace"><Icon name="layers" size={16} /></IconButton>
        <button type="button" aria-label="Help" data-testid="help-menu" onClick={onHelp} className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10">
          <Icon name="help" size={16} />
        </button>
        <button type="button" aria-label="Settings" data-testid="settings-gear" onClick={onPrefs} className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10">
          <Icon name="settings" size={16} />
        </button>
        <button type="button" aria-label="Notifications" data-testid="notifications" className="relative inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10">
          <Icon name="bell" size={16} />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#e5534b]" />
        </button>
        <button type="button" className="ml-1 inline-flex h-8 items-center gap-1.5 rounded-full px-2 text-[13px] hover:bg-white/10" data-testid="hubspot-refresh">
          <Icon name="sync" size={15} /> Refresh
        </button>
        <span className="mx-1 h-5 w-px bg-white/20" />
        <div className="relative">
          <button type="button" data-testid="account-menu" onClick={() => setAccountOpen((open) => !open)} className="inline-flex h-8 items-center gap-2 rounded-full px-2 text-[13px] hover:bg-white/10">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-[10px] font-semibold text-[#1f1f1f]">{persona.name.slice(0, 1)}</span>
            Fusion Medical Staffing
            <Icon name="chevronDown" size={13} />
          </button>
          {accountOpen ? (
            <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-md border border-[#dfe3eb] bg-white text-[#33475b] shadow-lg">
              <p className="px-3 py-2 text-[12px] text-[#516f90]">Portal 2305717 · sample data</p>
              <a href="/custom-events-uat" data-testid="nav-custom-events-uat-link" className="block px-3 py-2 text-[13px] text-[#006865] hover:bg-[#f5f8fa]">Custom events UAT</a>
              <a href="/runbook" data-testid="nav-runbook-link" className="block px-3 py-2 text-[13px] text-[#006865] hover:bg-[#f5f8fa]">Solution runbook</a>
              <a href="/launchpad" data-testid="exit-launchpad" className="block px-3 py-2 text-[13px] text-[#006865] hover:bg-[#f5f8fa]">← Exit to Penguin Training Launchpad</a>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}

function IconButton({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10">
      {children}
    </button>
  );
}

function FusionSearch() {
  const { navigate } = useShell();
  const [query, setQuery] = useState("");
  const hits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const contacts = FUSION_CONTACTS.filter((row) => contactName(row).toLowerCase().includes(q) || row.email.toLowerCase().includes(q)).map((row) => ({
      key: row.id,
      label: contactName(row),
      to: `/contacts/${row.id}`,
    }));
    const events = FUSION_MANAGED_EVENTS.filter((row) => row.name.toLowerCase().includes(q)).map((row) => ({
      key: row.id,
      label: row.name,
      to: `/events/${row.id}`,
    }));
    return [...contacts, ...events].slice(0, 8);
  }, [query]);

  return (
    <div className="relative w-[280px]">
      <Icon name="search" size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Find in HubSpot"
        data-testid="global-search"
        className="h-8 w-full rounded-full border border-white/15 bg-[#2a2a2a] pl-8 pr-3 text-[13px] text-white outline-none placeholder:text-white/45 focus:border-white/40"
      />
      {hits.length > 0 ? (
        <div className="absolute left-0 right-0 top-10 z-50 overflow-hidden rounded-md border border-[#dfe3eb] bg-white text-[#33475b] shadow-lg">
          {hits.map((hit) => (
            <button
              key={hit.key}
              type="button"
              className="block w-full px-3 py-2 text-left text-[13px] hover:bg-[#f5f8fa]"
              onClick={() => {
                setQuery("");
                navigate(hit.to);
              }}
            >
              {hit.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function FusionSidebar() {
  const { route } = useShell();
  const section = `/${route.segments[0] || "home"}`;
  const [open, setOpen] = useState<Record<string, boolean>>({
    marketing: true,
    content: true,
    sales: true,
    service: true,
    platform: true,
  });
  const [moreOpen, setMoreOpen] = useState(false);
  const [moreSection, setMoreSection] = useState("Data Management");

  const itemClass = (active: boolean) =>
    cx(
      "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13.5px]",
      active ? "bg-white/10 font-semibold text-white" : "text-white/85 hover:bg-white/10 hover:text-white",
    );

  return (
    <nav aria-label="HubSpot Primary Navigation" data-testid="hubspot-left-nav" className="relative z-30 flex w-[232px] shrink-0 flex-col bg-[#2d2d2d] text-white">
      <div className="hs-scroll flex-1 overflow-y-auto px-2 py-2">
        {TOP.map((item) => (
          <A key={item.testId} to={item.to} data-testid={item.testId} className={itemClass(section === item.to)}>
            <Icon name={item.icon} size={16} /> {item.label}
          </A>
        ))}
        <div className="mx-2 my-2 h-px bg-white/15" />
        {CRM.map((item) => (
          <A key={item.testId} to={item.to} data-testid={item.testId} data-tour={item.testId} className={itemClass(section === item.to)}>
            <Icon name={item.icon} size={16} /> {item.label}
          </A>
        ))}
        {SECTIONS.map((group) => (
          <div key={group.id} className="mt-2">
            <button type="button" onClick={() => setOpen((prev) => ({ ...prev, [group.id]: !prev[group.id] }))} className="flex h-8 w-full items-center justify-between rounded-md px-2 text-left text-[13.5px] text-white/90 hover:bg-white/10">
              <span>{group.label}</span>
              <Icon name={open[group.id] ? "chevronDown" : "chevronRight"} size={14} />
            </button>
            {open[group.id]
              ? group.items.map((item) => (
                  <A key={item.testId} to={item.to} data-testid={item.testId} className="flex h-8 items-center rounded-md pl-8 pr-2 text-[13.5px] text-white/80 hover:bg-white/10 hover:text-white">
                    {item.label}
                  </A>
                ))
              : null}
          </div>
        ))}
      </div>
      <div className="relative px-2 pb-3">
        <button
          type="button"
          data-testid="nav-more"
          data-tour="nav-more"
          onClick={() => setMoreOpen((value) => !value)}
          className={cx("flex h-9 w-full items-center justify-between rounded-full px-3 text-[13.5px]", moreOpen ? "bg-white/15" : "hover:bg-white/10")}
        >
          <span>••• More</span>
          <Icon name="chevronRight" size={14} />
        </button>
        {moreOpen ? (
          <div className="absolute bottom-2 left-[220px] z-50 flex overflow-hidden rounded-xl bg-[#3a3a3a] text-[13.5px] text-white shadow-2xl" data-testid="more-menu">
            <div className="w-48 py-2">
              {MORE_LABELS.map((label) => (
                <button
                  key={label}
                  type="button"
                  data-testid={`more-section-${label.toLowerCase().replace(/\s+/g, "-")}`}
                  onMouseEnter={() => setMoreSection(label)}
                  onFocus={() => setMoreSection(label)}
                  className={cx("flex h-8 w-full items-center justify-between px-3 text-left", moreSection === label ? "bg-white/10" : "hover:bg-white/10")}
                >
                  {label}
                  <Icon name="chevronRight" size={13} />
                </button>
              ))}
            </div>
            <div className="w-56 border-l border-white/10 py-2">
              {MORE_MENUS[moreSection]?.map((item) => (
                <A key={item.testId} to={item.to} data-testid={item.testId} data-tour={item.testId} onClick={() => setMoreOpen(false)} className="flex h-8 items-center justify-between px-3 hover:bg-white/10">
                  <span>{item.label}</span>
                  {item.badge ? <span className="rounded-full bg-[#7c4dff] px-1.5 py-0.5 text-[10px] font-semibold">{item.badge}</span> : null}
                </A>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </nav>
  );
}

export function FusionHome() {
  const { persona } = useShell();
  const [open, setOpen] = useState(true);
  const first = persona.name.split(" ")[0] || "there";
  if (!open) {
    return <div className="min-h-full bg-white" data-testid="fusion-home" />;
  }
  return (
    <div className="relative min-h-full overflow-hidden bg-white" data-testid="fusion-home">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(255,196,186,0.95)_0%,rgba(255,214,206,0.55)_28%,rgba(255,255,255,0)_62%)]" />
      <button type="button" aria-label="Dismiss home greeting" onClick={() => setOpen(false)} className="absolute right-5 top-4 z-10 text-[22px] text-[#516f90]">
        ×
      </button>
      <div className="relative flex min-h-[calc(100vh-140px)] flex-col items-center justify-center px-8 pb-16 text-center">
        <h1 className="max-w-[720px] font-serif text-[52px] font-medium leading-[1.08] tracking-tight text-[#2a2a2a]">
          Start growing your pipeline,<br />{first}
        </h1>
        <p className="mt-5 max-w-[520px] text-[15px] leading-relaxed text-[#33475b]">
          Connect your inbox and calendar to prep for meetings, catch conversations before they&apos;re missed, and organize your day — right from Home.
        </p>
        <button type="button" data-testid="connect-google" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0b4f4a] py-1 pl-1 pr-3 text-[14px] font-semibold text-white">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-[14px] font-bold text-[#0b4f4a]">G</span>
          Connect Google
          <Icon name="chevronDown" size={14} />
        </button>
      </div>
    </div>
  );
}

export function FusionPlaceholder({ title }: { title: string }) {
  return (
    <div className="px-8 py-8" data-testid="fusion-placeholder">
      <h1 className="text-[28px] font-semibold text-[#1f1f1f]">{title}</h1>
      <p className="mt-2 max-w-xl text-[14px] text-[#516f90]">
        This area stays in the HubSpot navigation. Event Management, Contacts, and the standalone sync dashboard are the working sandbox pages.
      </p>
    </div>
  );
}
