"use client";

import { useMemo, useState } from "react";
import { useSeen, useShell } from "@/store/store";
import {
  FUSION_MANAGED_EVENTS,
  managedEventById,
  trackingSnippet,
  type ManagedEvent,
  type ManagedEventFolder,
  type ManagedEventProperty,
} from "@/tenants/fusion/managed-events";
import { A } from "../ui";
import { Icon } from "../icons";

const FOLDERS: { id: "all" | ManagedEventFolder; label: string }[] = [
  { id: "all", label: "All events" },
  { id: "autocapture", label: "Autocapture page clicks" },
  { id: "app", label: "App events" },
  { id: "custom", label: "Custom events" },
];

function folderOf(value: string | undefined): "all" | ManagedEventFolder {
  if (value === "custom" || value === "app" || value === "autocapture") return value;
  return "all";
}

export function FusionEventManage() {
  const { world, dispatch } = useShell();
  useSeen("seen.fusion.events", true);
  const folder = folderOf(world.ui["fusion.events.folder"]);
  const query = world.ui["fusion.events.query"] ?? "";
  const setup = world.ui["fusion.events.setup"] ?? "all";
  const objectFilter = world.ui["fusion.events.object"] ?? "all";
  const creator = world.ui["fusion.events.creator"] ?? "all";
  const [createOpen, setCreateOpen] = useState(false);
  const [limitsOpen, setLimitsOpen] = useState(false);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FUSION_MANAGED_EVENTS.filter((event) => {
      if (folder !== "all" && event.folder !== folder) return false;
      if (setup !== "all" && event.setup !== setup) return false;
      if (objectFilter !== "all" && event.primaryObject !== objectFilter) return false;
      if (creator !== "all" && event.lastUpdatedBy !== creator) return false;
      if (q && !event.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [folder, query, setup, objectFilter, creator]);

  const setFolder = (id: "all" | ManagedEventFolder) => dispatch({ t: "ui", k: "fusion.events.folder", v: id });

  return (
    <div className="min-h-full bg-white px-8 py-6 text-[#1f1f1f]" data-testid="fusion-event-management">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-[28px] font-semibold tracking-tight">Event Management</h1>
        <div className="flex items-center gap-3">
          <div className="relative">
            <button type="button" className="inline-flex items-center gap-1 text-[13px] text-[#33475b]" onClick={() => setLimitsOpen((open) => !open)} data-testid="event-limits">
              Event limits <Icon name="info" size={14} className="text-[#516f90]" />
            </button>
            {limitsOpen ? (
              <div className="absolute right-0 z-20 mt-2 w-64 rounded-md border border-[#dfe3eb] bg-white p-3 text-[12.5px] text-[#33475b] shadow-lg">
                This sandbox lists the custom events configured for portal 2305717.
              </div>
            ) : null}
          </div>
          <div className="relative">
            <button
              type="button"
              data-testid="create-event"
              onClick={() => setCreateOpen((open) => !open)}
              className="inline-flex items-center gap-2 rounded-full bg-[#0b4f4a] px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-[#083f3b]"
            >
              Create an event <Icon name="chevronDown" size={14} />
            </button>
            {createOpen ? (
              <div className="absolute right-0 z-20 mt-2 w-64 overflow-hidden rounded-md border border-[#dfe3eb] bg-white shadow-lg">
                <A
                  to="/events/new/edit"
                  data-testid="create-event-javascript"
                  className="block px-3 py-2.5 text-[13px] text-[#33475b] hover:bg-[#f5f8fa]"
                  onClick={() => setCreateOpen(false)}
                >
                  Send via custom JavaScript
                </A>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-5 flex gap-6 border-b border-[#dfe3eb] text-[14px]">
        {["Explore", "Manage", "Occurrences", "Analyze", "Monitor"].map((tab) => (
          <span key={tab} className={tab === "Manage" ? "-mb-px border-b-2 border-[#1f1f1f] pb-2 font-semibold" : "pb-2 text-[#516f90]"}>
            {tab}
          </span>
        ))}
      </div>

      <div className="mt-4 flex items-end">
        {FOLDERS.map((item, index) => {
          const active = folder === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`event-folder-${item.id}`}
              onClick={() => setFolder(item.id)}
              className={
                active
                  ? "relative z-10 -mb-px rounded-t-md border border-b-white border-[#dfe3eb] bg-white px-4 py-2 text-[13.5px] font-semibold"
                  : "border border-transparent px-4 py-2 text-[13.5px] text-[#516f90] hover:text-[#1f1f1f]"
              }
              style={index === 0 ? undefined : { marginLeft: -1 }}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="relative z-0 -mt-px rounded-b-md rounded-tr-md border border-[#dfe3eb]">
        <div className="flex flex-wrap items-center gap-3 px-3 py-3">
          <label className="relative">
            <Icon name="search" size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7c98b6]" />
            <input
              value={query}
              onChange={(e) => dispatch({ t: "ui", k: "fusion.events.query", v: e.target.value })}
              placeholder="Search events"
              data-testid="event-search"
              className="h-9 w-64 rounded-full border border-[#cbd6e2] pl-8 pr-3 text-[13px] outline-none focus:border-[#0b4f4a]"
            />
          </label>
          <FilterSelect
            testId="event-filter-setup"
            label="Setup type"
            value={setup}
            options={["all", "Custom JavaScript", "Webhook", "Microsoft Clarity"]}
            onChange={(value) => dispatch({ t: "ui", k: "fusion.events.setup", v: value })}
          />
          <FilterSelect
            testId="event-filter-object"
            label="Primary object"
            value={objectFilter}
            options={["all", "Contacts"]}
            onChange={(value) => dispatch({ t: "ui", k: "fusion.events.object", v: value })}
          />
          <FilterSelect
            testId="event-filter-creator"
            label="Creator"
            value={creator}
            options={["all", "Fusion Web Team", "Marketing Ops"]}
            onChange={(value) => dispatch({ t: "ui", k: "fusion.events.creator", v: value })}
          />
        </div>
        <table className="w-full border-t border-[#dfe3eb] text-left text-[13px]">
          <thead className="text-[12px] text-[#516f90]">
            <tr>
              {["", "Event", "Primary Object", "Properties", "Used in", "Last Updated", "Last occurrence"].map((heading) => (
                <th key={heading || "check"} className="px-3 py-2 font-medium">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((event) => (
              <tr key={event.id} className="border-t border-[#eaf0f6] align-top hover:bg-[#f8fafb]">
                <td className="px-3 py-3"><input type="checkbox" aria-label={`Select ${event.name}`} /></td>
                <td className="px-3 py-3">
                  <A to={`/events/${event.id}`} data-testid={`event-row-${event.id}`} data-tour={`event-row-${event.id}`} className="font-medium text-[#006865] hover:underline">
                    {event.name}
                  </A>
                  <SetupLine event={event} />
                </td>
                <td className="px-3 py-3">{event.primaryObject}</td>
                <td className="px-3 py-3">
                  <div>{event.propertyCount} properties</div>
                  {event.customCount != null ? <div className="text-[#516f90]">{event.customCount} custom</div> : null}
                </td>
                <td className="px-3 py-3">{event.usedIn === "--" ? <span className="text-[#7c98b6]">--</span> : <span className="font-medium text-[#006865]">{event.usedIn}</span>}</td>
                <td className="px-3 py-3">
                  <div>{event.lastUpdated}</div>
                  <div className="text-[#516f90]">by {event.lastUpdatedBy}</div>
                </td>
                <td className="px-3 py-3">{event.lastOccurrence}</td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-10 text-center text-[#516f90]">No events in this folder.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SetupLine({ event }: { event: ManagedEvent }) {
  if (event.setup === "Webhook") {
    return (
      <div className="mt-0.5 text-[12px] text-[#516f90]">
        <span className="mr-1 inline-block h-2 w-2 rounded-full bg-[#d1242f]" />
        <span className="text-[#d1242f]">{event.setupNote}</span>
        <span> | Webhook</span>
      </div>
    );
  }
  if (event.setup === "Microsoft Clarity") {
    return <div className="mt-0.5 text-[12px] text-[#516f90]">▲ Microsoft Clarity</div>;
  }
  return <div className="mt-0.5 text-[12px] text-[#516f90]">Custom JavaScript</div>;
}

function FilterSelect({
  testId,
  label,
  value,
  options,
  onChange,
}: {
  testId: string;
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="inline-flex items-center gap-1 text-[13px] text-[#33475b]">
      <span className="sr-only">{label}</span>
      <select data-testid={testId} value={value} onChange={(e) => onChange(e.target.value)} className="h-9 rounded-md border border-transparent bg-transparent px-1 font-medium outline-none hover:bg-[#f5f8fa]">
        {options.map((option) => (
          <option key={option} value={option}>
            {option === "all" ? `${label}` : option}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FusionEventDetail({ id }: { id: string }) {
  const event = managedEventById(id);
  const { world, dispatch } = useShell();
  useSeen(`seen.fusion.event.${id}`, Boolean(event));
  const tab = world.ui["fusion.event.tab"] === "properties" ? "properties" : "occurrences";
  const query = (world.ui["fusion.event.occurrenceQuery"] ?? "").toLowerCase();
  const [copied, setCopied] = useState(false);
  if (!event) {
    return (
      <div className="p-8">
        <A to="/events" className="text-[13px] text-[#006865]">‹ Back to event management</A>
        <p className="mt-4 text-[14px] text-[#516f90]">That event is not in this sandbox.</p>
      </div>
    );
  }
  const rows = event.occurrences.filter((row) => !query || row.label.toLowerCase().includes(query));
  const setTab = (value: "occurrences" | "properties") => dispatch({ t: "ui", k: "fusion.event.tab", v: value });

  return (
    <div className="min-h-full bg-white px-8 py-5 text-[#1f1f1f]" data-testid="fusion-event-detail">
      <A to="/events" className="inline-flex items-center text-[13px] text-[#33475b] hover:underline">‹ Back to event management</A>
      <div className="mt-3 flex items-start justify-between gap-4">
        <h1 className="flex items-center gap-2 text-[28px] font-semibold">
          {event.name}
          <Icon name="edit" size={16} className="text-[#516f90]" />
        </h1>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-[#cbd6e2] px-3 py-1.5 text-[13px]">View usages</span>
          <span className="rounded-full border border-[#cbd6e2] px-3 py-1.5 text-[13px]">Import</span>
          <span className="rounded-full border border-[#cbd6e2] px-3 py-1.5 text-[13px]">Use in ▾</span>
          <A to={`/events/${event.id}/edit`} data-testid="event-edit" data-tour="event-edit" className="rounded-full bg-[#0b4f4a] px-4 py-1.5 text-[13px] font-semibold text-white">
            Edit event
          </A>
        </div>
      </div>
      <p className="mt-2 max-w-4xl text-[13.5px] text-[#33475b]">Description: {event.description}</p>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#516f90]">
        <span className="inline-flex items-center gap-1">
          Internal name: {event.internalName}
          <button
            type="button"
            aria-label="Copy internal name"
            className="text-[#33475b]"
            onClick={() => {
              void navigator.clipboard?.writeText(event.internalName);
              setCopied(true);
            }}
          >
            <Icon name="copy" size={13} />
          </button>
          {copied ? <span>Copied</span> : null}
        </span>
        <span>Object: Contact</span>
        <span>Setup: {event.setup}</span>
        <span>Created: {event.created} by {event.lastUpdatedBy}</span>
      </p>
      <div className="mt-4 flex gap-6 border-b border-[#dfe3eb] text-[14px]">
        <button type="button" data-testid="event-tab-occurrences" data-tour="event-tab-occurrences" onClick={() => setTab("occurrences")} className={tab === "occurrences" ? "-mb-px border-b-2 border-[#1f1f1f] pb-2 font-semibold" : "pb-2 text-[#516f90]"}>
          Occurrences
        </button>
        <button type="button" data-testid="event-tab-properties" data-tour="event-tab-properties" onClick={() => setTab("properties")} className={tab === "properties" ? "-mb-px border-b-2 border-[#1f1f1f] pb-2 font-semibold" : "pb-2 text-[#516f90]"}>
          Property info
        </button>
        <span className="pb-2 text-[#516f90]">Analyze</span>
      </div>

      {tab === "properties" ? (
        <table className="mt-4 w-full text-left text-[13px]" data-testid="event-property-info">
          <thead className="text-[12px] text-[#516f90]">
            <tr>
              {["Property name", "Internal name", "Field type", "Description"].map((heading) => (
                <th key={heading} className="border-b border-[#dfe3eb] px-2 py-2 font-medium">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {event.properties.map((property) => (
              <tr key={property.internal} className="border-b border-[#eaf0f6]">
                <td className="px-2 py-2">{property.name}</td>
                <td className="px-2 py-2 text-[#516f90]">{property.internal}</td>
                <td className="px-2 py-2">{property.type}</td>
                <td className="px-2 py-2 text-[#516f90]">{world.ui[`fusion.event.propDesc.${property.internal}`] || property.description || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <Icon name="search" size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7c98b6]" />
              <input
                value={world.ui["fusion.event.occurrenceQuery"] ?? ""}
                onChange={(e) => dispatch({ t: "ui", k: "fusion.event.occurrenceQuery", v: e.target.value })}
                placeholder="Search by object"
                data-testid="occurrence-search"
                className="h-9 w-72 rounded-full border border-[#cbd6e2] pl-8 pr-3 text-[13px] outline-none"
              />
            </label>
            <span className="rounded-md border border-[#cbd6e2] px-3 py-1.5 text-[13px]">Date range: Custom date range ▾</span>
            <input aria-label="Start date" defaultValue="11/03/2026" className="h-9 w-28 rounded-md border border-[#cbd6e2] px-2 text-[13px]" />
            <span className="text-[13px] text-[#516f90]">to</span>
            <input aria-label="End date" defaultValue="12/02/2026" className="h-9 w-28 rounded-md border border-[#cbd6e2] px-2 text-[13px]" />
            <span className="rounded-md border border-[#cbd6e2] px-3 py-1.5 text-[13px]">Edit columns</span>
          </div>
          <table className="mt-3 w-full text-left text-[13px]">
            <thead className="text-[12px] text-[#516f90]">
              <tr>
                {["", "Contact", "Occurrence date", "Page URL", "Country", "Region"].map((heading) => (
                  <th key={heading || "check"} className="border-b border-[#dfe3eb] px-2 py-2 font-medium">{heading === "Occurrence date" ? "Occurrence date ↓" : heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-[#eaf0f6]">
                  <td className="px-2 py-2.5"><input type="checkbox" aria-label={`Select ${row.label}`} /></td>
                  <td className="px-2 py-2.5">
                    {row.contactId ? (
                      <A to={`/contacts/${row.contactId}`} data-testid={`occurrence-contact-${row.contactId}`} data-tour={`occurrence-contact-${row.contactId}`} className="font-medium text-[#006865] hover:underline">
                        {row.label}
                      </A>
                    ) : (
                      <span>{row.label}</span>
                    )}
                  </td>
                  <td className="px-2 py-2.5">{row.when}</td>
                  <td className="max-w-[280px] truncate px-2 py-2.5 text-[#006865]">{row.pageUrl}</td>
                  <td className="px-2 py-2.5">{row.country}</td>
                  <td className="px-2 py-2.5">{row.region}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-center gap-3 py-4 text-[13px] text-[#516f90]">
            <span>‹ Prev</span>
            <span className="rounded bg-[#eaf0f6] px-2 py-0.5 font-semibold text-[#1f1f1f]">1</span>
            <span>Next ›</span>
            <span className="ml-4">10 per page ▾</span>
          </div>
        </div>
      )}
    </div>
  );
}

const DRAFT: ManagedEvent = {
  id: "new",
  name: "",
  folder: "custom",
  setup: "Custom JavaScript",
  primaryObject: "Contacts",
  propertyCount: 32,
  customCount: 0,
  usedIn: "--",
  lastUpdated: "Dec 2, 2026",
  lastUpdatedBy: "Fusion Web Team",
  lastOccurrence: "—",
  internalName: "pe2305717_new_event",
  description: "",
  created: "Dec 2, 2026",
  properties: [
    { name: "division", internal: "division", type: "String", description: "" },
    { name: "logged_in", internal: "logged_in", type: "Boolean", description: "" },
  ],
  occurrences: [],
};

export function FusionEventSetup({ id }: { id: string }) {
  const source = id === "new" ? DRAFT : managedEventById(id);
  const { world, dispatch } = useShell();
  useSeen("seen.fusion.event.editor", Boolean(source));
  const step = world.ui["fusion.event.wizard"] === "snippet" ? "snippet" : "details";
  const [name, setName] = useState(source?.name ?? "");
  const [description, setDescription] = useState(source?.description ?? "");
  const [includeDefaults, setIncludeDefaults] = useState(true);
  const [rows, setRows] = useState<ManagedEventProperty[]>(source?.properties ?? []);
  const [saved, setSaved] = useState(false);
  const divisionOverride = world.ui["fusion.event.propDesc.division"];
  const visibleRows = rows.map((row) =>
    row.internal === "division" && divisionOverride ? { ...row, description: divisionOverride } : row,
  );

  if (!source) {
    return <div className="p-8 text-[14px] text-[#516f90]">That event is not in this sandbox.</div>;
  }

  const setStep = (value: "details" | "snippet") => dispatch({ t: "ui", k: "fusion.event.wizard", v: value });
  const snippet = trackingSnippet(source.internalName);

  return (
    <div className="flex h-full min-h-0 flex-col bg-white" data-testid="fusion-event-setup">
      <header className="flex h-12 shrink-0 items-center bg-[#1f1f1f] px-4 text-white">
        <A to={id === "new" ? "/events" : `/events/${id}`} className="rounded-full border border-white/30 px-3 py-1 text-[13px]">Exit</A>
        <h1 className="flex-1 text-center text-[15px] font-medium">Custom event setup</h1>
        <button
          type="button"
          data-testid="event-setup-save"
          data-tour="event-setup-save"
          onClick={() => {
            dispatch({ t: "flag", k: "fusion.event.saved" });
            setSaved(true);
          }}
          className="rounded-full bg-white px-4 py-1 text-[13px] font-semibold text-[#1f1f1f]"
        >
          Save
        </button>
      </header>
      <div className="flex justify-center gap-10 border-b border-[#dfe3eb] bg-white py-3 text-[13.5px]">
        <button type="button" data-testid="event-wizard-details" onClick={() => setStep("details")} className={step === "details" ? "border-b-2 border-[#1f1f1f] pb-2 font-semibold" : "pb-2 text-[#516f90]"}>
          1. Event details
        </button>
        <button type="button" data-testid="event-wizard-snippet" data-tour="event-wizard-snippet" onClick={() => setStep("snippet")} className={step === "snippet" ? "border-b-2 border-[#1f1f1f] pb-2 font-semibold" : "pb-2 text-[#516f90]"}>
          2. Snippet
        </button>
      </div>
      {saved ? <p className="bg-[#e5f8f6] px-8 py-2 text-[13px] font-semibold text-[#006c5f]" data-testid="event-saved-note">Event setup saved in this sandbox.</p> : null}
      <div className="hs-scroll min-h-0 flex-1 overflow-y-auto px-8 py-8">
        {step === "snippet" ? <SnippetPanel code={snippet} /> : (
          <div className="mx-auto max-w-5xl">
            <h2 className="text-[28px] font-semibold">Event details</h2>
            <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div>
                <label className="block text-[13px] font-semibold">Event name *</label>
                <p className="mt-1 text-[12.5px] text-[#516f90]">A name that helps you identify the event in HubSpot. You can change it any time.</p>
                <input value={name} onChange={(e) => setName(e.target.value)} data-testid="event-setup-name" className="mt-2 h-9 w-full max-w-md rounded-md border border-[#cbd6e2] px-3 text-[13px]" />
                <label className="mt-5 block text-[13px] font-semibold">Description</label>
                <p className="mt-1 text-[12.5px] text-[#516f90]">Describe what action this event captures and what triggers the event. This information will be used as context for Breeze intelligence.</p>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="mt-2 w-full max-w-md rounded-md border border-[#cbd6e2] px-3 py-2 text-[13px]" />
                <label className="mt-5 block text-[13px] font-semibold">Link to object</label>
                <p className="mt-1 text-[12.5px] text-[#516f90]">View and track changes on the relevant object.</p>
                <select disabled className="mt-2 h-9 w-full max-w-md rounded-md border border-[#cbd6e2] bg-[#f5f8fa] px-3 text-[13px] text-[#516f90]" data-testid="event-link-object">
                  <option>Contacts</option>
                </select>
              </div>
              <BreezePreview />
            </div>
            <h2 className="mt-10 text-[22px] font-semibold">Define event properties</h2>
            <p className="mt-2 max-w-3xl text-[13px] text-[#516f90]">Event properties are additional information you&apos;d like to capture when the event occurs. HubSpot recommends sending properties whenever possible to form a more complete picture of what your users are doing.</p>
            <div className="mt-4 flex items-center gap-3 text-[13.5px] font-semibold text-[#0b4f4a]">
              Include HubSpot 32 default properties
              <button
                type="button"
                role="switch"
                aria-checked={includeDefaults}
                data-testid="event-default-properties"
                onClick={() => setIncludeDefaults((value) => !value)}
                className={includeDefaults ? "relative h-5 w-9 rounded-full bg-[#0b4f4a]" : "relative h-5 w-9 rounded-full bg-[#cbd6e2]"}
              >
                <span className={includeDefaults ? "absolute left-4 top-0.5 h-4 w-4 rounded-full bg-white" : "absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white"} />
              </button>
            </div>
            <div className="mt-4 overflow-x-auto">
              <div className="grid min-w-[760px] grid-cols-[1.1fr_1.1fr_0.8fr_1.2fr_32px] gap-3 text-[12px] text-[#516f90]">
                <span>Property name*</span>
                <span>Internal name*</span>
                <span>Field type*</span>
                <span>Description</span>
                <span />
                {visibleRows.map((row, index) => (
                  <PropertyRow
                    key={`${row.internal}-${index}`}
                    row={row}
                    onChange={(next) => {
                      setRows((current) => current.map((item, itemIndex) => (itemIndex === index ? next : item)));
                      if (next.internal === "division") dispatch({ t: "ui", k: "fusion.event.propDesc.division", v: next.description });
                    }}
                    onDelete={() => setRows((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                  />
                ))}
              </div>
            </div>
            <button
              type="button"
              data-testid="event-add-property"
              className="mt-3 text-[13px] font-semibold text-[#006865]"
              onClick={() => setRows((current) => [...current, { name: "", internal: `property_${current.length + 1}`, type: "String", description: "" }])}
            >
              + Add property
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function PropertyRow({
  row,
  onChange,
  onDelete,
}: {
  row: ManagedEventProperty;
  onChange: (row: ManagedEventProperty) => void;
  onDelete: () => void;
}) {
  return (
    <>
      <input value={row.name} onChange={(e) => onChange({ ...row, name: e.target.value })} className="h-9 rounded-md border border-[#cbd6e2] px-2 text-[13px] text-[#1f1f1f]" />
      <input value={row.internal} onChange={(e) => onChange({ ...row, internal: e.target.value })} className="h-9 rounded-md border border-[#cbd6e2] px-2 text-[13px] text-[#1f1f1f]" />
      <select value={row.type} onChange={(e) => onChange({ ...row, type: e.target.value as ManagedEventProperty["type"] })} className="h-9 rounded-md border border-[#cbd6e2] px-2 text-[13px] text-[#1f1f1f]">
        <option>String</option>
        <option>Boolean</option>
        <option>Number</option>
      </select>
      <input
        value={row.description}
        data-testid={row.internal === "division" ? "event-prop-desc-division" : undefined}
        data-tour={row.internal === "division" ? "event-prop-desc-division" : undefined}
        onChange={(e) => onChange({ ...row, description: e.target.value })}
        className="h-9 rounded-md border border-[#cbd6e2] px-2 text-[13px] text-[#1f1f1f]"
      />
      <button type="button" aria-label={`Delete ${row.name || "property"}`} onClick={onDelete} className="text-[#516f90]">
        <Icon name="close" size={16} />
      </button>
    </>
  );
}

function BreezePreview() {
  return (
    <div className="relative h-48" aria-hidden="true">
      <div className="absolute left-0 top-8 w-56 rounded-xl border border-[#dfe3eb] bg-white p-3 shadow-md">
        <div className="flex items-center gap-2 text-[12px]">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#efe6ff] text-[11px] font-semibold text-[#5b3cc4]">JD</span>
          <span className="min-w-0">
            <span className="block font-semibold">Jane Doe</span>
            <span className="block truncate text-[#7c98b6]">jane.doe@example.com</span>
          </span>
        </div>
        <div className="mt-3 flex items-center gap-2 text-[12px] text-[#516f90]">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-[#e5f8f6] text-[#0b4f4a]">✓</span>
          <span>Abandoned cart<br /><span className="text-[11px]">{`{"Product name": "sneakers"}`}</span></span>
        </div>
      </div>
      <div className="absolute right-2 top-2 flex items-center gap-2 rounded-full border border-[#f3c7b2] bg-white px-3 py-2 text-[12.5px] shadow">
        <Icon name="sparkle" size={16} className="text-[#ff7a59]" />
        Forgot your sneakers?
      </div>
    </div>
  );
}

function SnippetPanel({ code }: { code: string }) {
  const lines = code.split("\n");
  return (
    <div className="mx-auto max-w-4xl" data-testid="event-snippet">
      <h2 className="text-[26px] font-semibold">Lastly, use this snippet to track the event in HubSpot</h2>
      <p className="mt-2 text-[13.5px] text-[#006865]">Learn more about creating events with custom JavaScript ↗</p>
      <div className="mt-4 overflow-hidden rounded-md border border-[#cbd6e2]">
        <div className="flex items-center gap-3 border-b border-[#dfe3eb] bg-[#f5f8fa] px-3 py-2 text-[12.5px] text-[#33475b]">
          <span>Editor options:</span>
          <span>Insert property</span>
          <Icon name="info" size={13} />
          <span className="text-[#dfe3eb]">|</span>
          <span>Auto format</span>
        </div>
        <pre className="overflow-x-auto bg-white px-0 py-2 font-mono text-[12.5px] leading-5 text-[#33475b]">
          {lines.map((line, index) => (
            <div key={`${index}-${line}`} className="grid grid-cols-[36px_minmax(0,1fr)]">
              <span className="select-none pr-2 text-right text-[#99acc2]">{index + 1}</span>
              <span>{line || " "}</span>
            </div>
          ))}
        </pre>
      </div>
      <p className="mt-4 text-[14px] font-bold leading-snug">
        Any code you add will automatically be included as part of your HubSpot tracking code. Delete this code if you don&apos;t want HubSpot to start tracking this event.
      </p>
    </div>
  );
}
