"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HubSpotSprocket } from "@/components/brand";
import { GO_LIVE_HREF, GO_LIVE_LABEL } from "@/components/go-live-nav-link";
import { useShell } from "@/store/store";
import {
  FUSION_APPLICATIONS,
  FUSION_COMPANIES,
  FUSION_CONTACTS,
  FUSION_JOBS,
  FUSION_PLACEMENTS,
  FUSION_SUBMISSIONS,
  contactName,
} from "@/tenants/fusion/records";
import type { Notification } from "@/tenants/types";
import { relative } from "./format";
import { Icon, type IconName } from "./icons";
import { FusionChrome } from "./fusion/chrome";
import { BreezeCopilotPanel } from "./components/breeze-copilot-panel";
import { PreferencesModal } from "./components/preferences-modal";
import { SupportHelpDrawer } from "./components/support-help-drawer";
import { A, Avatar, cx, Menu, MenuItem, Tag, useClickOutside } from "./ui";

type NavItem = { to: string; label: string; icon: IconName; testId: string };
type NavGroup = { id: string; group: string; icon: IconName; items: NavItem[] };

const FUSION_NAV: NavGroup[] = [
  {
    id: "crm",
    group: "CRM",
    icon: "contacts",
    items: [
      { to: "/contacts", label: "Contacts", icon: "contacts", testId: "nav-contacts" },
      { to: "/companies", label: "Companies", icon: "company", testId: "nav-companies" },
      { to: "/jobs", label: "Jobs", icon: "briefcase", testId: "nav-jobs" },
      { to: "/job-applications", label: "Job Applications", icon: "file", testId: "nav-job-applications" },
      { to: "/submissions", label: "Submissions", icon: "email", testId: "nav-submissions" },
      { to: "/placements", label: "Placements", icon: "task", testId: "nav-placements" },
    ],
  },
  {
    id: "data",
    group: "Data Management",
    icon: "layers",
    items: [{ to: "/events", label: "Custom Behavioral Events", icon: "filter", testId: "nav-custom-events" }],
  },
  {
    id: "apps",
    group: "Apps",
    icon: "layers",
    items: [{ to: "/sync", label: "Sync Dashboard", icon: "chart", testId: "nav-sync-dashboard" }],
  },
];

const BOOKMARKS: { to: string; label: string; icon: IconName }[] = [
  { to: "/sales-workspace", label: "Sales Workspace", icon: "briefcase" },
  { to: "/deals", label: "Deals", icon: "deal" },
  { to: "/companies", label: "Companies", icon: "company" },
];

/** AMICO live CRM flyout order (Hub ID 44592643 crawl). */
const CRM_NAV_ITEMS: NavItem[] = [
  { to: "/contacts", label: "Contacts", icon: "contacts", testId: "nav-contacts" },
  { to: "/companies", label: "Companies", icon: "company", testId: "nav-companies" },
  { to: "/leads", label: "Leads", icon: "target", testId: "nav-leads" },
  { to: "/deals", label: "Deals", icon: "deal", testId: "nav-deals" },
  { to: "/tickets", label: "Tickets", icon: "ticket", testId: "nav-tickets" },
  { to: "/products", label: "Products", icon: "product", testId: "nav-products" },
  { to: "/quotes", label: "Orders", icon: "quote", testId: "nav-orders" },
  { to: "/projects", label: "Projects", icon: "project", testId: "nav-projects" },
  { to: "/addresses", label: "Addresses", icon: "company", testId: "nav-addresses" },
  { to: "/epicor-quotes", label: "Epicor Quotes", icon: "file", testId: "nav-epicor-quotes" },
  { to: "/segments", label: "Segments (Lists)", icon: "segments", testId: "nav-segments" },
  { to: "/tasks", label: "Inbox", icon: "inbox", testId: "nav-inbox" },
  { to: "/tasks", label: "Calls", icon: "call", testId: "nav-calls" },
  { to: "/tasks", label: "Meetings", icon: "meeting", testId: "nav-meetings" },
  { to: "/tasks", label: "Tasks", icon: "task", testId: "nav-tasks" },
  { to: "/workflows", label: "Playbooks", icon: "workflow", testId: "nav-playbooks" },
  { to: "/workflows", label: "Message Templates", icon: "email", testId: "nav-message-templates" },
  { to: "/workflows", label: "Snippets", icon: "note", testId: "nav-snippets" },
];

const HUBSPOT_NAV: NavGroup[] = [
  { id: "crm", group: "CRM", icon: "contacts", items: CRM_NAV_ITEMS },
  {
    id: "marketing",
    group: "Marketing",
    icon: "target",
    items: [{ to: "/marketing/email", label: "Marketing Email", icon: "email", testId: "nav-marketing-email" }],
  },
  {
    id: "content",
    group: "Content",
    icon: "file",
    items: [{ to: "/reporting", label: "Website Pages", icon: "globe", testId: "nav-website-pages" }],
  },
  {
    id: "sales",
    group: "Sales",
    icon: "briefcase",
    items: [
      { to: "/sales-workspace", label: "Sales Workspace", icon: "briefcase", testId: "nav-sales-workspace" },
      { to: "/sales-workspace", label: "Calendar", icon: "meeting", testId: "nav-sales-calendar" },
      { to: "/companies", label: "Target Accounts", icon: "target", testId: "nav-target-accounts" },
      { to: "/tasks", label: "Sequences", icon: "workflow", testId: "nav-sequences" },
      { to: "/reporting", label: "Sales Analytics", icon: "chart", testId: "nav-sales-analytics" },
    ],
  },
  {
    id: "revenue",
    group: "Revenue",
    icon: "quote",
    items: [
      { to: "/reporting", label: "Overview", icon: "chart", testId: "nav-revenue-overview" },
      { to: "/quotes", label: "Quotes", icon: "quote", testId: "nav-quotes" },
      { to: "/quotes", label: "Contracts", icon: "file", testId: "nav-contracts" },
      { to: "/quotes", label: "Invoices", icon: "quote", testId: "nav-invoices" },
    ],
  },
  {
    id: "service",
    group: "Service",
    icon: "ticket",
    items: [{ to: "/tickets", label: "Tickets", icon: "ticket", testId: "nav-service-tickets" }],
  },
  {
    id: "data",
    group: "Data Management",
    icon: "layers",
    items: [{ to: "/segments", label: "Data Quality", icon: "filter", testId: "nav-data-quality" }],
  },
  {
    id: "agents",
    group: "Agents",
    icon: "sparkle",
    items: [{ to: "/sales-workspace", label: "Prospecting Agent", icon: "sparkle", testId: "nav-prospecting-agent" }],
  },
  {
    id: "automation",
    group: "Automation",
    icon: "workflow",
    items: [{ to: "/workflows", label: "Workflows", icon: "workflow", testId: "nav-workflows" }],
  },
  {
    id: "reporting",
    group: "Reporting",
    icon: "chart",
    items: [{ to: "/reporting", label: "Dashboards", icon: "chart", testId: "nav-reporting" }],
  },
  {
    id: "development",
    group: "Development",
    icon: "settings",
    items: [{ to: "/reporting", label: "Developer Overview", icon: "globe", testId: "nav-development" }],
  },
];

function Sidebar() {
  const { route, pack } = useShell();
  const fusion = pack.tenantSlug === "fusion";
  const [pinned, setPinned] = useState(true);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const section = `/${route.segments[0] ?? (fusion ? "contacts" : "deals")}`;
  const labelVis = pinned ? "" : "opacity-0 group-hover/nav:opacity-100";

  const toggleGroup = (id: string) =>
    setCollapsedGroups((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));

  return (
    <nav
      aria-label="HubSpot Primary Navigation"
      data-testid="hubspot-left-nav"
      className={cx(
        "group/nav relative z-30 shrink-0 border-r border-[#33475b] bg-[#333333]",
        pinned ? "w-[236px]" : "w-[64px]",
      )}
    >
      <div
        className={cx(
          "absolute inset-y-0 left-0 flex flex-col overflow-hidden bg-[#333333] text-white transition-[width] duration-100",
          pinned ? "w-[236px]" : "w-[64px] hover:w-[236px] hover:shadow-[8px_0_24px_rgba(15,23,42,0.4)]",
        )}
      >
        <div className="hs-scroll flex-1 overflow-y-auto overflow-x-hidden pb-2 pt-2">
          {fusion
            ? FUSION_NAV.map((group) => {
                const isCollapsed = Boolean(collapsedGroups[group.id]);
                return (
                  <div key={group.id} className="mt-1.5">
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.id)}
                      className={cx(
                        "flex h-6 w-full items-center justify-between whitespace-nowrap px-3.5 text-left text-[10.5px] font-bold uppercase tracking-[0.07em] text-[#99acc2] hover:text-white",
                        labelVis,
                      )}
                    >
                      <span>{group.group}</span>
                      <Icon name={isCollapsed ? "chevronRight" : "chevronDown"} size={12} />
                    </button>
                    {!isCollapsed
                      ? group.items.map((item) => {
                          const itemSection = `/${item.to.split("/")[1] ?? ""}`;
                          const active = section === itemSection;
                          return (
                            <A
                              key={item.to}
                              to={item.to}
                              data-testid={item.testId}
                              data-tour={item.testId}
                              className={cx(
                                "relative mx-1.5 mt-0.5 flex h-8 items-center gap-2.5 whitespace-nowrap rounded-[4px] px-2.5 text-[13px] transition-colors",
                                active
                                  ? "bg-[#444444] font-semibold text-white before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-r before:bg-[#b3f0ed]"
                                  : "text-[#dfe3eb] hover:bg-[#444444] hover:text-white",
                              )}
                            >
                              <Icon name={item.icon} size={16} className={cx("shrink-0", active ? "text-[#b3f0ed]" : "text-[#99acc2]")} />
                              <span className={labelVis}>{item.label}</span>
                            </A>
                          );
                        })
                      : null}
                  </div>
                );
              })
            : null}
          {fusion ? null : (
          <>
          {/* Bookmarks Group */}
          <div className="mb-2 border-b border-white/10 pb-2">
            <p
              className={cx(
                "flex h-5 items-center gap-1.5 whitespace-nowrap px-3.5 text-[10.5px] font-bold uppercase tracking-[0.07em] text-[#99acc2]",
                labelVis,
              )}
            >
              <Icon name="bookmark" size={11} /> Bookmarks
            </p>
            {BOOKMARKS.map((bm) => (
              <A
                key={`bm-${bm.to}`}
                to={bm.to}
                className={cx(
                  "mx-1.5 mt-0.5 flex h-7 items-center gap-2.5 whitespace-nowrap rounded-[4px] px-2.5 text-[12.5px] text-[#cbd6e2] hover:bg-[#444444] hover:text-white",
                )}
              >
                <Icon name={bm.icon} size={14} className="shrink-0 text-[#99acc2]" />
                <span className={labelVis}>{bm.label}</span>
              </A>
            ))}
          </div>

          {/* HubSpot Collapsible Hub Groups */}
          {HUBSPOT_NAV.map((group) => {
            const isCollapsed = Boolean(collapsedGroups[group.id]);
            return (
              <div key={group.id} className="mt-1.5">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className={cx(
                    "flex h-6 w-full items-center justify-between whitespace-nowrap px-3.5 text-left text-[10.5px] font-bold uppercase tracking-[0.07em] text-[#99acc2] hover:text-white",
                    labelVis,
                  )}
                >
                  <span>{group.group}</span>
                  <Icon name={isCollapsed ? "chevronRight" : "chevronDown"} size={12} />
                </button>
                {!isCollapsed
                  ? group.items.map((item) => {
                      const itemSection = `/${item.to.split("/")[1] ?? ""}`;
                      const active = section === itemSection;
                      return (
                        <A
                          key={item.to}
                          to={item.to}
                          data-testid={item.testId}
                          data-tour={item.testId}
                          className={cx(
                            "relative mx-1.5 mt-0.5 flex h-8 items-center gap-2.5 whitespace-nowrap rounded-[4px] px-2.5 text-[13px] transition-colors",
                            active
                              ? "bg-[#444444] font-semibold text-white before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-r before:bg-[#b3f0ed]"
                              : "text-[#dfe3eb] hover:bg-[#444444] hover:text-white",
                          )}
                        >
                          <Icon name={item.icon} size={16} className={cx("shrink-0", active ? "text-[#b3f0ed]" : "text-[#99acc2]")} />
                          <span className={labelVis}>{item.label}</span>
                        </A>
                      );
                    })
                  : null}
              </div>
            );
          })}
          </>
          )}
        </div>

        {/* Bottom Rail Settings Gear & Collapse Toggle */}
        <div className="border-t border-white/10 p-1.5">
          <A
            to="/profile"
            className="flex h-8 items-center gap-2.5 whitespace-nowrap rounded-[4px] px-2.5 text-[12.5px] text-[#cbd6e2] hover:bg-[#444444] hover:text-white"
          >
            <Icon name="settings" size={16} className="shrink-0 text-[#99acc2]" />
            <span className={labelVis}>Settings</span>
          </A>
          <button
            type="button"
            onClick={() => setPinned((p) => !p)}
            data-testid="sidebar-collapse-toggle"
            className="mt-0.5 flex h-8 w-full items-center gap-2.5 whitespace-nowrap rounded-[4px] px-2.5 text-[12px] text-[#99acc2] hover:bg-[#444444] hover:text-white"
          >
            <Icon name={pinned ? "chevronLeft" : "chevronRight"} size={16} className="shrink-0" />
            <span className={labelVis}>{pinned ? "Collapse sidebar" : "Expand sidebar"}</span>
          </button>
        </div>
      </div>
    </nav>
  );
}

type Hit = { key: string; group: string; title: string; sub: string; to: string };

function Search() {
  const { world, dispatch, navigate, pack } = useShell();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useClickOutside(wrapRef, () => setOpen(false), open);

  // Authentic HubSpot global search keyboard shortcuts: ⌘K / Ctrl+K or `/`
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = Boolean(
        target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable),
      );
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey && e.key === "/") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const hits = useMemo<Hit[]>(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const match = (...values: (string | undefined)[]) => values.some((v) => v?.toLowerCase().includes(q));
    if (pack.tenantSlug === "fusion") {
      const out: Hit[] = [];
      for (const row of FUSION_CONTACTS) {
        if (match(contactName(row), row.email, row.bullhornCandidateId)) {
          out.push({ key: row.id, group: "Contacts", title: contactName(row), sub: row.email, to: `/contacts/${row.id}` });
        }
      }
      for (const row of FUSION_COMPANIES) {
        if (match(row.name, row.city, row.bullhornClientCorporationId)) {
          out.push({ key: row.id, group: "Companies", title: row.name, sub: `${row.city}, ${row.state}`, to: `/companies/${row.id}` });
        }
      }
      for (const row of FUSION_JOBS) {
        if (match(row.title, row.specialty, row.bullhornJobOrderId)) {
          out.push({ key: row.id, group: "Jobs", title: row.title, sub: row.specialty, to: `/jobs/${row.id}` });
        }
      }
      for (const row of FUSION_APPLICATIONS) {
        if (match(row.applicationUid, row.source, row.utmCampaign)) {
          out.push({ key: row.id, group: "Job Applications", title: row.applicationUid, sub: row.source, to: `/job-applications/${row.id}` });
        }
      }
      for (const row of FUSION_SUBMISSIONS) {
        if (match(row.bullhornSubmissionId, row.stage)) {
          out.push({ key: row.id, group: "Submissions", title: row.bullhornSubmissionId, sub: row.stage, to: `/submissions/${row.id}` });
        }
      }
      for (const row of FUSION_PLACEMENTS) {
        if (match(row.placementId, row.status)) {
          out.push({ key: row.id, group: "Placements", title: row.placementId, sub: row.status, to: `/placements/${row.id}` });
        }
      }
      return out.slice(0, 14);
    }
    const out: Hit[] = [];
    for (const c of world.companies) {
      if (match(c.name, c.domain, c.erp?.accountNumber)) {
        out.push({
          key: c.id,
          group: "Companies",
          title: c.name,
          sub: `${c.crossDivision?.primaryDivision ?? c.industry} · ${c.domain || "No domain"}`,
          to: `/companies/${c.id}`,
        });
      }
    }
    for (const c of world.contacts) {
      if (match(`${c.firstName} ${c.lastName}`, c.email, c.phone)) {
        out.push({ key: c.id, group: "Contacts", title: `${c.firstName} ${c.lastName}`, sub: c.email, to: `/contacts/${c.id}` });
      }
    }
    for (const d of world.deals) {
      if (match(d.name, d.customerPo, d.amicoOrderNumber, d.quoteNumber)) {
        const companyName = world.companies.find((c) => c.id === d.companyId)?.name ?? "";
        out.push({ key: d.id, group: "Deals", title: d.name, sub: `${d.division} · ${companyName}`, to: `/deals/${d.id}` });
      }
    }
    for (const p of world.projects) {
      if (match(p.name, p.code)) {
        out.push({ key: p.id, group: "Projects", title: p.name, sub: `${p.code} · ${p.status}`, to: `/projects/${p.id}` });
      }
    }
    for (const eq of world.epicorQuotes) {
      if (match(eq.quoteNumber, eq.title, eq.epicorCustomerId, eq.customerPo)) {
        out.push({ key: eq.id, group: "Epicor Quotes", title: `${eq.quoteNumber}: ${eq.title}`, sub: eq.status, to: `/epicor-quotes/${eq.id}` });
      }
    }
    for (const qt of world.quotes) {
      if (match(qt.number, qt.title)) {
        out.push({ key: qt.id, group: "Quotes", title: `${qt.number}: ${qt.title}`, sub: qt.status, to: `/quotes/${qt.id}` });
      }
    }
    return out.slice(0, 14);
  }, [pack.tenantSlug, query, world]);

  return (
    <div ref={wrapRef} className="relative w-[430px]">
      <Icon name="search" size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#99acc2]" />
      <input
        ref={inputRef}
        value={query}
        onChange={(e) => {
          const val = e.target.value;
          setQuery(val);
          setOpen(true);
          if (val.trim().length >= 2) {
            dispatch({ t: "search.query", q: val.trim() });
          }
        }}
        onFocus={() => setOpen(true)}
        placeholder="Find in HubSpot"
        aria-label="Find in HubSpot"
        data-testid="global-search"
        data-tour="global-search"
        className="h-8 w-full rounded-[4px] border border-[#3e5266] bg-[#333333] pl-8 pr-14 text-[13px] text-white placeholder:text-[#99acc2] focus:border-[#006162] focus:bg-white focus:text-[#33475b] focus:outline-none focus:placeholder:text-[#7c98b6]"
      />
      <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-[3px] border border-white/15 bg-[#333333]/80 px-1.5 py-0.5 text-[10.5px] font-medium text-[#cbd6e2]">
        ⌘K
      </kbd>
      {open && query.trim().length >= 2 ? (
        <div
          className="hs-pop absolute left-0 top-full z-[70] mt-1.5 max-h-[440px] w-[510px] overflow-y-auto rounded-[4px] border border-[#cbd6e2] bg-white py-1.5 text-[#33475b] shadow-[0_12px_32px_rgba(31,42,55,0.24)]"
          data-testid="search-results"
        >
          <div className="flex items-center justify-between border-b border-[#eaf0f6] px-4 py-1.5 text-[11px] text-[#516f90]">
            <span>Showing top Smart CRM matches for &ldquo;{query.trim()}&rdquo;</span>
            <span>ESC to close</span>
          </div>
          {hits.length === 0 ? (
            <p className="px-4 py-4 text-[13px] text-[#516f90]">
              No records match &ldquo;{query.trim()}&rdquo; — safe to create a new record without duplicating.
            </p>
          ) : null}
          {hits.map((hit, i) => (
            <div key={hit.key}>
              {i === 0 || hits[i - 1].group !== hit.group ? (
                <p className="bg-[#f5f8fa] px-4 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#516f90]">{hit.group}</p>
              ) : null}
              <button
                type="button"
                data-testid={`search-hit-${hit.key}`}
                className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left hover:bg-[#e6f7f7]"
                onClick={() => {
                  dispatch({ t: "search.query", q: query.trim() });
                  setOpen(false);
                  setQuery("");
                  navigate(hit.to);
                }}
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-[#006162]">{hit.title}</p>
                  <p className="truncate text-[11.5px] text-[#516f90]">{hit.sub}</p>
                </div>
                <Tag tone="neutral">{hit.group.replace(/s$/, "")}</Tag>
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** HubSpot `+` Global Quick-Create button right next to Search HubSpot */
function GlobalQuickCreate() {
  const { navigate, dispatch, pack } = useShell();
  if (pack.tenantSlug === "fusion") return null;
  return (
    <Menu
      width={230}
      menuTestId="global-quick-create-menu"
      button={({ toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-label="Quick create record"
          title="Create record"
          data-testid="global-quick-create"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#516f90] bg-[#333333] text-white hover:border-white/60 hover:bg-[#33475b]"
        >
          <Icon name="plus" size={15} />
        </button>
      )}
    >
      {(close) => (
        <>
          <p className="px-3.5 pb-1 pt-1 text-[10.5px] font-bold uppercase tracking-wider text-[#516f90]">Quick create</p>
          <MenuItem
            testId="quick-create-contact"
            onClick={() => {
              close();
              dispatch({ t: "ui", k: "quickCreate", v: "contact" });
              navigate("/contacts");
            }}
          >
            <span className="flex items-center gap-2 font-medium">
              <Icon name="contacts" size={14} className="text-[#006162]" /> Contact
            </span>
          </MenuItem>
          <MenuItem
            testId="quick-create-company"
            onClick={() => {
              close();
              navigate("/companies");
            }}
          >
            <span className="flex items-center gap-2 font-medium">
              <Icon name="company" size={14} className="text-[#006162]" /> Company
            </span>
          </MenuItem>
          <MenuItem
            testId="quick-create-deal"
            onClick={() => {
              close();
              dispatch({ t: "ui", k: "quickCreate", v: "deal" });
              navigate("/deals");
            }}
          >
            <span className="flex items-center gap-2 font-medium">
              <Icon name="deal" size={14} className="text-[#006162]" /> Deal
            </span>
          </MenuItem>
          <MenuItem
            testId="quick-create-ticket"
            onClick={() => {
              close();
              navigate("/tickets");
            }}
          >
            <span className="flex items-center gap-2 font-medium">
              <Icon name="ticket" size={14} className="text-[#006162]" /> Ticket
            </span>
          </MenuItem>
          <MenuItem
            testId="quick-create-task"
            onClick={() => {
              close();
              navigate("/tasks");
            }}
          >
            <span className="flex items-center gap-2 font-medium">
              <Icon name="task" size={14} className="text-[#006162]" /> Task
            </span>
          </MenuItem>
        </>
      )}
    </Menu>
  );
}

function BreezeCopilotButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      data-testid="breeze-copilot-btn"
      data-tour="breeze-copilot-btn"
      className="inline-flex h-7 items-center gap-1.5 rounded-[4px] border border-[#516f90]/70 bg-[#333333] px-2.5 text-[12px] font-semibold text-white hover:bg-[#33475b]"
    >
      <Icon name="sparkle" size={13} className="text-[#ff8fb1]" />
      <span>Breeze Assistant</span>
    </button>
  );
}

function HelpButton({ onOpen }: { onOpen: () => void }) {
  const { pack } = useShell();
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={pack.tenantSlug === "fusion" ? "HubSpot Help & Fusion enablement" : "HubSpot Help & AMICO Enablement"}
      data-testid="help-menu"
      data-tour="help-menu"
      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#cbd6e2] hover:bg-[#444444] hover:text-white"
    >
      <Icon name="help" size={17} />
    </button>
  );
}

function Bell() {
  const { world, persona, dispatch, navigate } = useShell();
  const ref = useRef<HTMLDivElement>(null);
  const open = world.ui.bell === "open";
  const items = world.notifications.filter((n) => n.personaId === persona.id || n.personaId === "all");
  const unread = items.filter((n) => !n.read).length;
  const close = () => dispatch({ t: "ui", k: "bell", v: "closed" });
  useClickOutside(ref, close, open);

  const toggle = () => {
    if (open) return close();
    dispatch([
      { t: "ui", k: "bell", v: "open" },
      { t: "flag", k: "notif.opened" },
    ]);
  };

  const openItem = (n: Notification) => {
    dispatch([
      { t: "notif.read", id: n.id },
      { t: "flag", k: "notif.opened" },
      { t: "ui", k: "bell", v: "closed" },
    ]);
    navigate(n.path);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={`Notifications, ${unread} unread`}
        data-testid="bell"
        data-tour="bell"
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-full text-[#cbd6e2] hover:bg-[#444444] hover:text-white"
      >
        <Icon name="bell" size={17} />
        {unread > 0 ? (
          <span
            className="absolute -right-0.5 -top-0.5 inline-flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#ff5c35] px-1 text-[10px] font-bold text-white ring-2 ring-[#333333]"
            data-testid="bell-count"
          >
            {unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div
          className="hs-pop absolute right-0 top-full z-[70] mt-1.5 w-[400px] rounded-[4px] border border-[#cbd6e2] bg-white text-[#33475b] shadow-[0_12px_32px_rgba(31,42,55,0.22)]"
          data-testid="bell-panel"
        >
          <div className="flex items-center justify-between border-b border-[#dfe3eb] bg-[#f5f8fa] px-4 py-2.5">
            <p className="text-[13.5px] font-semibold">Notifications</p>
            <Tag tone="blue">{unread} unread</Tag>
          </div>
          <div className="hs-scroll max-h-[420px] overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-6 text-center text-[13px] text-[#516f90]">No alerts for {persona.name}.</p>
            ) : null}
            {items.map((n) => (
              <div key={n.id} className={cx("border-b border-[#eaf0f6] px-4 py-3 last:border-b-0", !n.read && "bg-[#e6f7f7]/55")}>
                <button type="button" onClick={() => openItem(n)} className="block w-full text-left" data-testid={`notif-${n.id}`}>
                  <span className="flex items-center gap-2">
                    {!n.read ? <span className="h-2 w-2 shrink-0 rounded-full bg-[#ff5c35]" /> : null}
                    <span className="text-[13px] font-semibold text-[#33475b]">{n.title}</span>
                    <span className="ml-auto shrink-0 text-[11px] text-[#516f90]">{relative(n.at)}</span>
                  </span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug text-[#516f90]">{n.body}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SettingsGear({ onOpen }: { onOpen: () => void }) {
  const { route } = useShell();
  const active = route.segments[0] === "profile";
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Profile & Preferences"
      title="Profile & Preferences"
      data-testid="settings-gear"
      data-tour="settings-gear"
      className={cx(
        "inline-flex h-8 w-8 items-center justify-center rounded-full text-[#cbd6e2] hover:bg-[#444444] hover:text-white",
        active && "bg-[#33475b] text-white",
      )}
    >
      <Icon name="settings" size={17} />
    </button>
  );
}

function AccountMenu() {
  const { persona, navigate, pack } = useShell();
  const fusion = pack.tenantSlug === "fusion";
  return (
    <Menu
      align="right"
      width={310}
      button={({ toggle }) => (
        <button
          type="button"
          onClick={toggle}
          data-testid="account-menu"
          className="flex h-8 items-center gap-2 rounded-[4px] px-2 text-[12.5px] text-white hover:bg-[#444444]"
        >
          <Avatar name={persona.name} color={persona.color} size={24} />
          <span className="max-w-[185px] truncate font-medium" data-testid="portal-account-name">
            {fusion ? "Fusion Medical Staffing" : "AMICO"}
          </span>
          <Icon name="chevronDown" size={13} className="text-[#99acc2]" />
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="flex items-center gap-3 px-3.5 pb-3 pt-2">
            <Avatar name={persona.name} color={persona.color} size={36} />
            <div className="min-w-0">
              <p className="text-[13.5px] font-semibold text-[#33475b]" data-testid="persona-name">
                {persona.name}
              </p>
              <p className="truncate text-[12px] text-[#516f90]">{persona.title}</p>
              <p className="truncate text-[11.5px] text-[#516f90]">{persona.division}</p>
            </div>
          </div>
          <div className="border-t border-[#eaf0f6] px-3.5 py-2.5">
            <p className="text-[13px] font-semibold text-[#33475b]">Account · {fusion ? "Fusion Medical Staffing" : "AMICO"}</p>
            <p className="text-[11.5px] text-[#516f90]">Hub ID: {fusion ? "2305717" : "44592643"}</p>
            <p className="mt-1.5">
              <Tag tone="amber">{fusion ? "Sample staffing data" : "Sandbox · Synthetic Training Data"}</Tag>
            </p>
          </div>
          <div className="border-t border-[#eaf0f6] py-1">
            <MenuItem
              testId="menu-profile-prefs"
              onClick={() => {
                close();
                navigate("/profile");
              }}
            >
              <span className="block font-semibold">Profile &amp; Preferences</span>
              <span className="block text-[11.5px] font-normal text-[#516f90]">
                Timezone, working hours, notifications &amp; Outlook 365
              </span>
            </MenuItem>
          </div>
          <div className="border-t border-[#eaf0f6] py-1">
            {fusion ? (
              <a href="/custom-events-uat" className="block px-3.5 py-2 text-[13px] text-[#006162] hover:bg-[#e6f7f7]" data-testid="nav-custom-events-uat-link">
                Custom events UAT
              </a>
            ) : (
              <a href={GO_LIVE_HREF} className="block px-3.5 py-2 text-[13px] text-[#006162] hover:bg-[#e6f7f7]" data-testid="nav-golive-readiness-link">
                {GO_LIVE_LABEL}
              </a>
            )}
            <a href="/launchpad" className="block px-3.5 py-2 text-[13px] text-[#006162] hover:bg-[#e6f7f7]" data-testid="exit-launchpad">
              ← Exit to Penguin Training Launchpad
            </a>
          </div>
        </>
      )}
    </Menu>
  );
}

export function Chrome({ children }: { children: React.ReactNode }) {
  const { dispatch, pack } = useShell();
  const fusion = pack.tenantSlug === "fusion";
  const [breezeOpen, setBreezeOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const openBreeze = () => {
    setBreezeOpen(true);
    dispatch({ t: "flag", k: "breeze.panelOpened" });
  };
  const openPrefs = () => {
    setPrefsOpen(true);
    dispatch({ t: "flag", k: "prefs.modalOpened" });
  };
  const openHelp = () => {
    setHelpOpen(true);
    dispatch({ t: "flag", k: "help.opened" });
  };

  if (fusion) return <FusionChrome>{children}</FusionChrome>;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#333333]">
      <header
        data-testid="hubspot-top-bar"
        className="relative z-[35] flex h-[44px] shrink-0 items-center gap-2.5 border-b border-[#8a8a8a] bg-[#333333] px-3 text-white"
      >
        <A
          to={fusion ? "/contacts" : "/deals"}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] hover:bg-[#444444]"
          aria-label="HubSpot home"
          data-testid="hubspot-sprocket-home"
        >
          <HubSpotSprocket size={23} />
        </A>
        <Search />
        <GlobalQuickCreate />

        <div className="ml-auto flex items-center gap-1">
          <BreezeCopilotButton onOpen={openBreeze} />
          <span className="mx-1 h-4 w-px bg-white/15" aria-hidden="true" />
          <HelpButton onOpen={openHelp} />
          <SettingsGear onOpen={openPrefs} />
          <Bell />
          <span className="mx-1 h-4 w-px bg-white/15" aria-hidden="true" />
          <AccountMenu />
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main
          className="hs-scroll relative min-w-0 flex-1 overflow-y-auto bg-[#f0f0f0]"
          data-testid="shell-main"
          data-tour="shell-main"
          id="shell-main"
        >
          {children}
        </main>
      </div>
      <BreezeCopilotPanel open={breezeOpen} onClose={() => setBreezeOpen(false)} />
      <PreferencesModal open={prefsOpen} onClose={() => setPrefsOpen(false)} />
      <SupportHelpDrawer open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
