"use client";

import { useSeen, useShell } from "@/store/store";
import { FUSION_EVENT_DEFINITIONS, eventDefinitionById } from "@/tenants/fusion/records";
import { A, Button, Empty, Tag } from "../ui";
import { IndexPage } from "./index-table";

export function FusionEventsIndex() {
  useSeen("seen.fusion.events", true);
  return (
    <IndexPage
      title="Custom Behavioral Events"
      noun="event"
      rows={FUSION_EVENT_DEFINITIONS}
      rowKey={(row) => row.id}
      columns={[
        {
          id: "name",
          label: "Event name",
          sort: (row) => row.name,
          cell: (row) => (
            <A to={`/events/${row.id}`} className="font-semibold text-[#006162]">
              {row.name}
            </A>
          ),
        },
        { id: "internal", label: "Internal name", sort: (row) => row.internalName, cell: (row) => row.internalName },
        { id: "trigger", label: "Trigger type", cell: (row) => row.triggerType },
        { id: "completions", label: "Completions", align: "right", sort: (row) => row.completions, cell: (row) => row.completions },
        { id: "object", label: "Object", cell: (row) => row.object },
        { id: "status", label: "Status", cell: (row) => <Tag tone="green">{row.status}</Tag> },
      ]}
      views={[{ id: "all", label: "All custom events", filter: () => true }]}
      searchText={(row) => `${row.name} ${row.internalName} ${row.triggerType}`}
      searchLabel="Search events"
    />
  );
}

export function FusionEventDefinition({ id }: { id: string }) {
  const definition = eventDefinitionById(id);
  const { world, dispatch } = useShell();
  useSeen(`seen.fusion.eventdef.${id}`, Boolean(definition));
  if (!definition) {
    return (
      <div className="p-8">
        <Empty title="Event definition not in this sandbox">Go back to Custom Behavioral Events.</Empty>
      </div>
    );
  }
  const tab = world.ui["fusion.eventdef.tab"] === "properties" ? "properties" : "overview";
  const verified = world.flags["fusion.eventdef.active-checked"] === true;
  return (
    <div className="min-h-full bg-white" data-testid="fusion-event-definition" data-tour="fusion-event-definition">
      <header className="border-b border-[#dfe3eb] px-6 py-4">
        <p className="text-[12px] text-[#516f90]">Data Management / Custom Behavioral Events</p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="hs-heading text-[22px] font-bold text-[#33475b]">{definition.name}</h1>
          <Tag tone="green">{definition.status}</Tag>
        </div>
        <p className="mt-1 text-[13px] text-[#516f90]">Internal name {definition.internalName} · Object {definition.object}</p>
      </header>
      <div className="flex gap-2 border-b border-[#dfe3eb] px-6">
        <button type="button" data-testid="eventdef-tab-overview" onClick={() => dispatch({ t: "ui", k: "fusion.eventdef.tab", v: "overview" })} className={tab === "overview" ? "border-b-2 border-[#33475b] px-3 py-2 text-[13px] font-semibold text-[#33475b]" : "px-3 py-2 text-[13px] font-semibold text-[#516f90]"}>
          Overview
        </button>
        <button type="button" data-testid="eventdef-tab-properties" data-tour="eventdef-tab-properties" onClick={() => dispatch({ t: "ui", k: "fusion.eventdef.tab", v: "properties" })} className={tab === "properties" ? "border-b-2 border-[#33475b] px-3 py-2 text-[13px] font-semibold text-[#33475b]" : "px-3 py-2 text-[13px] font-semibold text-[#516f90]"}>
          Properties
        </button>
      </div>
      <div className="max-w-[760px] px-6 py-5 text-[13px] text-[#33475b]">
        {tab === "overview" ? (
          <dl className="space-y-3">
            <div><dt className="text-[12px] text-[#516f90]">Trigger type</dt><dd className="font-semibold">{definition.triggerType}</dd></div>
            <div><dt className="text-[12px] text-[#516f90]">Completions</dt><dd>{definition.completions}</dd></div>
            <div><dt className="text-[12px] text-[#516f90]">Tracked</dt><dd>{definition.tracked}</dd></div>
            <div><dt className="text-[12px] text-[#516f90]">Status</dt><dd>{definition.status}. Leave this Active so existing reporting keeps counting completions.</dd></div>
          </dl>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#dfe3eb] text-[11px] uppercase tracking-wide text-[#516f90]">
                <th className="py-2 font-semibold">Property</th>
                <th className="py-2 font-semibold">Internal name</th>
                <th className="py-2 font-semibold">Type</th>
              </tr>
            </thead>
            <tbody>
              {definition.properties.map((prop) => (
                <tr key={prop.internalName} className="border-b border-[#eaf0f6]">
                  <td className="py-2">{prop.label}</td>
                  <td className="py-2">{prop.internalName}</td>
                  <td className="py-2">{prop.type}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <Button size="sm" disabled>
            Edit properties
          </Button>
          <Button
            size="sm"
            data-testid="eventdef-verify-active"
            data-tour="eventdef-verify-active"
            onClick={() => dispatch({ t: "flag", k: "fusion.eventdef.active-checked" })}
          >
            {verified ? "Status stays Active" : "Verify active status"}
          </Button>
        </div>
        <p className="mt-2 text-[12px] text-[#516f90]">Edit properties is unavailable in this sandbox so the definition cannot be renamed or turned off.</p>
      </div>
    </div>
  );
}
