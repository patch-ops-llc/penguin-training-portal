"use client";

import { useState } from "react";
import { useSeen, useShell } from "@/store/store";
import {
  FUSION_APPLICATIONS,
  FUSION_BEHAVIOR_EVENTS,
  FUSION_COMPANIES,
  FUSION_CONTACTS,
  FUSION_JOBS,
  FUSION_OBJECT_LINKS,
  FUSION_PLACEMENTS,
  FUSION_SUBMISSIONS,
  applicationById,
  companyById,
  contactById,
  contactName,
  jobById,
  placementById,
  submissionById,
  type FusionBehaviorEvent,
  type FusionProperty,
} from "@/tenants/fusion/records";
import { A, Button, Empty, Prop, Tag } from "../ui";
import { IndexPage, type Column } from "./index-table";

function Missing({ label }: { label: string }) {
  return (
    <div className="p-8">
      <Empty title={`${label} not in this sandbox`}>Use the CRM menu to pick another record.</Empty>
    </div>
  );
}

function contactColumns(): Column<(typeof FUSION_CONTACTS)[number]>[] {
  return [
    { id: "name", label: "Name", sort: (row) => contactName(row), cell: (row) => <A to={`/contacts/${row.id}`} className="font-semibold text-[#006162]">{contactName(row)}</A> },
    { id: "email", label: "Email", sort: (row) => row.email, cell: (row) => row.email },
    { id: "bh", label: "bullhorn_candidate_id", sort: (row) => row.bullhornCandidateId, cell: (row) => row.bullhornCandidateId },
    { id: "specialty", label: "Specialty", sort: (row) => row.specialty, cell: (row) => row.specialty },
    { id: "recruiter", label: "Recruiter", sort: (row) => row.recruiter, cell: (row) => row.recruiter },
    { id: "apps", label: "Applications", sort: (row) => Number(row.fmsApplicationCount), cell: (row) => row.fmsApplicationCount },
  ];
}

export function FusionContactsIndex() {
  const { world, dispatch } = useShell();
  const query = world.ui["fusion.contacts.query"] ?? "";
  return (
    <IndexPage
      title="Contacts"
      objectSwitcherLabel="Contacts"
      objectItems={[...FUSION_OBJECT_LINKS]}
      noun="contact"
      rows={FUSION_CONTACTS}
      rowKey={(row) => row.id}
      columns={contactColumns()}
      views={[
        { id: "all", label: "All contacts", filter: () => true },
        { id: "icu", label: "ICU", filter: (row) => row.specialty === "ICU" },
      ]}
      filters={[]}
      searchText={(row) => `${contactName(row)} ${row.email} ${row.bullhornCandidateId} ${row.specialty}`}
      controlledQuery={query}
      onQueryChange={(value) => dispatch({ t: "ui", k: "fusion.contacts.query", v: value })}
      searchLabel="Search name, email, or Bullhorn ID"
    />
  );
}

export function FusionCompaniesIndex() {
  return (
    <IndexPage
      title="Companies"
      objectSwitcherLabel="Companies"
      objectItems={[...FUSION_OBJECT_LINKS]}
      noun="company"
      rows={FUSION_COMPANIES}
      rowKey={(row) => row.id}
      columns={[
        { id: "name", label: "Name", sort: (row) => row.name, cell: (row) => <A to={`/companies/${row.id}`} className="font-semibold text-[#006162]">{row.name}</A> },
        { id: "bh", label: "bullhorn_client_corporation_id", sort: (row) => row.bullhornClientCorporationId, cell: (row) => row.bullhornClientCorporationId },
        { id: "city", label: "City", sort: (row) => row.city, cell: (row) => `${row.city}, ${row.state}` },
        { id: "type", label: "Type", cell: (row) => row.type },
      ]}
      views={[{ id: "all", label: "All companies", filter: () => true }]}
      searchText={(row) => `${row.name} ${row.city} ${row.bullhornClientCorporationId}`}
    />
  );
}

export function FusionJobsIndex() {
  const { world, dispatch } = useShell();
  return (
    <IndexPage
      title="Jobs"
      objectSwitcherLabel="Jobs"
      objectItems={[...FUSION_OBJECT_LINKS]}
      noun="job"
      rows={FUSION_JOBS}
      rowKey={(row) => row.id}
      columns={[
        { id: "title", label: "Job", sort: (row) => row.title, cell: (row) => <A to={`/jobs/${row.id}`} className="font-semibold text-[#006162]">{row.title}</A> },
        { id: "bh", label: "bullhorn_job_order_id", sort: (row) => row.bullhornJobOrderId, cell: (row) => row.bullhornJobOrderId },
        { id: "facility", label: "Facility", cell: (row) => companyById(row.facilityId)?.name ?? "—" },
        { id: "status", label: "Status", cell: (row) => <Tag tone={row.status === "Open" ? "green" : "neutral"}>{row.status}</Tag> },
      ]}
      views={[
        { id: "all", label: "All jobs", filter: () => true },
        { id: "open", label: "Open jobs", filter: (row) => row.status === "Open" },
      ]}
      activeViewId={world.ui["fusion.jobs.view"] || "all"}
      onViewChange={(id) => dispatch({ t: "ui", k: "fusion.jobs.view", v: id })}
      searchText={(row) => `${row.title} ${row.specialty} ${row.bullhornJobOrderId}`}
    />
  );
}

export function FusionApplicationsIndex() {
  return (
    <IndexPage
      title="Job Applications"
      objectSwitcherLabel="Job Applications"
      objectItems={[...FUSION_OBJECT_LINKS]}
      noun="job application"
      rows={FUSION_APPLICATIONS}
      rowKey={(row) => row.id}
      columns={[
        { id: "uid", label: "application_uid", sort: (row) => row.applicationUid, cell: (row) => <A to={`/job-applications/${row.id}`} className="font-semibold text-[#006162]">{row.applicationUid}</A> },
        { id: "contact", label: "Contact", cell: (row) => contactById(row.contactId) ? contactName(contactById(row.contactId)!) : "—" },
        { id: "job", label: "Job", cell: (row) => (row.jobId ? jobById(row.jobId)?.title : "Open form") ?? "—" },
        { id: "status", label: "Status", cell: (row) => row.status },
        { id: "campaign", label: "utm_campaign", cell: (row) => row.utmCampaign || "—" },
      ]}
      views={[{ id: "all", label: "All job applications", filter: () => true }]}
      searchText={(row) => `${row.applicationUid} ${row.source} ${row.utmCampaign}`}
    />
  );
}

export function FusionSubmissionsIndex() {
  return (
    <IndexPage
      title="Submissions"
      objectSwitcherLabel="Submissions"
      objectItems={[...FUSION_OBJECT_LINKS]}
      noun="submission"
      rows={FUSION_SUBMISSIONS}
      rowKey={(row) => row.id}
      columns={[
        { id: "id", label: "bullhorn_submission_id", sort: (row) => row.bullhornSubmissionId, cell: (row) => <A to={`/submissions/${row.id}`} className="font-semibold text-[#006162]">{row.bullhornSubmissionId}</A> },
        { id: "contact", label: "Contact", cell: (row) => contactName(contactById(row.contactId)!) },
        { id: "stage", label: "Stage", cell: (row) => row.stage },
        { id: "submitted", label: "fms_submitted_at", cell: (row) => row.fmsSubmittedAt },
      ]}
      views={[{ id: "all", label: "All submissions", filter: () => true }]}
      searchText={(row) => `${row.bullhornSubmissionId} ${row.stage}`}
    />
  );
}

export function FusionPlacementsIndex() {
  return (
    <IndexPage
      title="Placements"
      objectSwitcherLabel="Placements"
      objectItems={[...FUSION_OBJECT_LINKS]}
      noun="placement"
      rows={FUSION_PLACEMENTS}
      rowKey={(row) => row.id}
      columns={[
        { id: "id", label: "placement_id", sort: (row) => row.placementId, cell: (row) => <A to={`/placements/${row.id}`} className="font-semibold text-[#006162]">{row.placementId}</A> },
        { id: "contact", label: "Contact", cell: (row) => contactName(contactById(row.contactId)!) },
        { id: "bill", label: "bill_rate", cell: (row) => row.billRate },
        { id: "pay", label: "pay_rate", cell: (row) => row.payRate },
      ]}
      views={[{ id: "all", label: "All placements", filter: () => true }]}
      searchText={(row) => `${row.placementId} ${row.status}`}
    />
  );
}

function About({ properties }: { properties: FusionProperty[] }) {
  return (
    <aside className="hs-scroll w-[300px] shrink-0 overflow-y-auto border-r border-[#dfe3eb] bg-white" data-testid="fusion-about" data-tour="fusion-about">
      <div className="border-b border-[#dfe3eb] px-4 py-3 text-[12.5px] font-bold text-[#33475b]">About</div>
      <dl className="px-4">
        {properties.map((prop) => (
          <Prop key={prop.internalName} label={`${prop.label}`}>
            <span data-testid={`prop-${prop.internalName}`}>{prop.value || "—"}</span>
            <span className="mt-0.5 block text-[11px] text-[#7c98b6]">{prop.internalName}</span>
          </Prop>
        ))}
      </dl>
    </aside>
  );
}

function Assoc({ title, items }: { title: string; items: { label: string; to: string }[] }) {
  return (
    <div className="border-b border-[#dfe3eb] px-4 py-3">
      <p className="text-[13px] font-bold text-[#33475b]">{title} ({items.length})</p>
      <ul className="mt-2 space-y-1.5">
        {items.length === 0 ? <li className="text-[12.5px] text-[#516f90]">None</li> : null}
        {items.map((item) => (
          <li key={item.to}>
            <A to={item.to} className="text-[13px] font-semibold text-[#006162]">{item.label}</A>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Timeline({ contactId, applicationId }: { contactId: string; applicationId?: string }) {
  const { world, dispatch } = useShell();
  const filter = world.ui["fusion.timeline.filter"] === "custom" ? "custom" : "all";
  const events = FUSION_BEHAVIOR_EVENTS.filter((event) => {
    if (event.contactId !== contactId) return false;
    if (applicationId && event.applicationId !== applicationId) return false;
    return true;
  });
  const visible = filter === "custom" ? events : events;
  const setFilter = (value: "all" | "custom") => dispatch({ t: "ui", k: "fusion.timeline.filter", v: value });
  const openEvent = (event: FusionBehaviorEvent) => {
    dispatch([
      { t: "ui", k: "fusion.timeline.event", v: event.id },
      { t: "flag", k: `fusion.event.${event.id}` },
      ...(applicationId ? [{ t: "flag" as const, k: "fusion.event.on-application" }] : []),
    ]);
  };

  return (
    <section className="min-w-0 flex-1 bg-[#f5f8fa] p-4" data-testid="fusion-timeline" data-tour="fusion-timeline">
      <div className="rounded-[4px] border border-[#dfe3eb] bg-white p-3.5">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Activity filters">
          <button type="button" data-testid="timeline-filter-all" onClick={() => setFilter("all")} className={filter === "all" ? "rounded-full bg-[#33475b] px-2.5 py-1 text-[12px] font-semibold text-white" : "rounded-full border border-[#cbd6e2] px-2.5 py-1 text-[12px] font-semibold text-[#33475b]"}>
            All
          </button>
          <button type="button" data-testid="timeline-filter-custom" data-tour="timeline-filter-custom" onClick={() => setFilter("custom")} className={filter === "custom" ? "rounded-full bg-[#33475b] px-2.5 py-1 text-[12px] font-semibold text-white" : "rounded-full border border-[#cbd6e2] px-2.5 py-1 text-[12px] font-semibold text-[#33475b]"}>
            Custom Behavioral Events
          </button>
        </div>
        <div className="mt-3 space-y-2">
          {visible.map((event) => {
            const open = world.ui["fusion.timeline.event"] === event.id;
            return (
              <button
                key={event.id}
                type="button"
                data-testid={`event-card-${event.id}`}
                data-tour={`event-card-${event.id}`}
                onClick={() => openEvent(event)}
                className="block w-full rounded-[4px] border border-[#dfe3eb] px-3 py-2.5 text-left hover:border-[#7fd1de]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[#33475b]">{event.name}</span>
                  <Tag tone="blue">Custom behavioral event</Tag>
                </div>
                <p className="mt-1 text-[12px] text-[#516f90]">{event.whenLabel}</p>
                {open ? (
                  <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[12px] text-[#33475b]">
                    {event.stage ? <div><dt className="text-[#7c98b6]">stage</dt><dd>{event.stage}</dd></div> : null}
                    {event.division ? <div><dt className="text-[#7c98b6]">division</dt><dd>{event.division}</dd></div> : null}
                    {event.loggedIn ? <div><dt className="text-[#7c98b6]">logged_in</dt><dd>{event.loggedIn}</dd></div> : null}
                    {event.sessionUtmSource ? <div><dt className="text-[#7c98b6]">session_utm_source</dt><dd>{event.sessionUtmSource}</dd></div> : null}
                    <div><dt className="text-[#7c98b6]">utm_source</dt><dd>{event.utmSource || "—"}</dd></div>
                    <div><dt className="text-[#7c98b6]">utm_medium</dt><dd>{event.utmMedium || "—"}</dd></div>
                    <div><dt className="text-[#7c98b6]">utm_campaign</dt><dd>{event.utmCampaign || "—"}</dd></div>
                    <div><dt className="text-[#7c98b6]">session source</dt><dd>{event.sessionSource || "—"}</dd></div>
                    <div className="col-span-2"><dt className="text-[#7c98b6]">page_url</dt><dd className="break-all">{event.pageUrl}</dd></div>
                  </dl>
                ) : null}
              </button>
            );
          })}
          {visible.length === 0 ? <p className="text-[13px] text-[#516f90]">No custom behavioral events on this record.</p> : null}
        </div>
      </div>
    </section>
  );
}

function RecordFrame({
  crumb,
  title,
  properties,
  children,
  associations,
}: {
  crumb: string;
  title: string;
  properties: FusionProperty[];
  children: React.ReactNode;
  associations: { title: string; items: { label: string; to: string }[] }[];
}) {
  return (
    <div className="flex min-h-full flex-col bg-white" data-testid="fusion-record">
      <header className="border-b border-[#dfe3eb] px-6 py-3">
        <p className="text-[12px] text-[#516f90]">{crumb}</p>
        <h1 className="hs-heading text-[22px] font-bold text-[#33475b]">{title}</h1>
      </header>
      <div className="flex min-h-0 flex-1">
        <About properties={properties} />
        {children}
        <aside className="hs-scroll w-[280px] shrink-0 overflow-y-auto border-l border-[#dfe3eb] bg-white" data-testid="fusion-associations">
          {associations.map((group) => (
            <Assoc key={group.title} title={group.title} items={group.items} />
          ))}
        </aside>
      </div>
    </div>
  );
}

export function FusionContactRecord({ id }: { id: string }) {
  const contact = contactById(id);
  useSeen(`seen.fusion.contact.${id}`, Boolean(contact));
  const [tab, setTab] = useState<"overview" | "activities">("activities");
  if (!contact) return <Missing label="Contact" />;
  const applications = FUSION_APPLICATIONS.filter((row) => row.contactId === id);
  const placements = FUSION_PLACEMENTS.filter((row) => row.contactId === id);
  return (
    <div className="hs-record-3pane" data-testid="fusion-record">
      <aside className="hs-record-left hs-scroll">
        <div className="p-4">
          <A to="/contacts" className="inline-flex items-center gap-1 text-[12.5px] text-[#006865]">‹ Contacts</A>
          <h1 className="mt-3 text-[20px] font-bold text-[#33475b]">{contactName(contact)}</h1>
          <p className="truncate text-[13px] text-[#006865]">{contact.email}</p>
          <p className="mt-1 text-[12.5px] text-[#516f90]">{contact.specialty} · {contact.city}, {contact.state}</p>
        </div>
        <div className="border-t border-[#dfe3eb] px-4 py-3">
          <p className="text-[13px] font-bold text-[#33475b]">About this contact</p>
          <dl className="mt-2 space-y-2 text-[12.5px]">
            <div><dt className="text-[#7c98b6]">Email</dt><dd>{contact.email}</dd></div>
            <div><dt className="text-[#7c98b6]">Phone</dt><dd>{contact.phone}</dd></div>
            <div><dt className="text-[#7c98b6]">bullhorn_candidate_id</dt><dd>{contact.bullhornCandidateId}</dd></div>
            <div><dt className="text-[#7c98b6]">Specialty</dt><dd>{contact.specialty}</dd></div>
            <div><dt className="text-[#7c98b6]">Lifecycle</dt><dd>{contact.lifecycle}</dd></div>
            <div><dt className="text-[#7c98b6]">Recruiter</dt><dd>{contact.recruiter}</dd></div>
          </dl>
        </div>
      </aside>
      <section className="hs-record-center hs-scroll">
        <div className="flex gap-6 border-b border-[#dfe3eb] bg-white px-5 pt-3 text-[14px]">
          <button type="button" data-testid="record-tab-overview" onClick={() => setTab("overview")} className={tab === "overview" ? "-mb-px border-b-2 border-[#1f1f1f] pb-2 font-semibold" : "pb-2 text-[#516f90]"}>Overview</button>
          <button type="button" data-testid="record-tab-activities" onClick={() => setTab("activities")} className={tab === "activities" ? "-mb-px border-b-2 border-[#1f1f1f] pb-2 font-semibold" : "pb-2 text-[#516f90]"}>Activities</button>
        </div>
        {tab === "overview" ? (
          <div className="grid grid-cols-3 gap-3 p-5">
            {[
              ["Specialty", contact.specialty],
              ["Lifecycle", contact.lifecycle],
              ["Applications", contact.fmsApplicationCount],
            ].map(([label, value]) => (
              <div key={label} className="rounded-md bg-white p-3">
                <p className="text-[11px] font-semibold uppercase text-[#516f90]">{label}</p>
                <p className="mt-1 text-[16px] font-semibold text-[#33475b]">{value}</p>
              </div>
            ))}
          </div>
        ) : (
          <Timeline contactId={id} />
        )}
      </section>
      <aside className="hs-record-right hs-scroll" data-testid="fusion-associations">
        <Assoc title="Job Applications" items={applications.map((row) => ({ label: row.applicationUid, to: `/job-applications/${row.id}` }))} />
        <Assoc title="Placements" items={placements.map((row) => ({ label: row.placementId, to: `/placements/${row.id}` }))} />
      </aside>
    </div>
  );
}

export function FusionCompanyRecord({ id }: { id: string }) {
  const company = companyById(id);
  useSeen(`seen.fusion.company.${id}`, Boolean(company));
  if (!company) return <Missing label="Company" />;
  const jobs = FUSION_JOBS.filter((row) => row.facilityId === id);
  return (
    <RecordFrame
      crumb="Companies"
      title={company.name}
      properties={[
        { label: "Bullhorn client corporation ID", internalName: "bullhorn_client_corporation_id", value: company.bullhornClientCorporationId },
        { label: "Record ID Bullhorn", internalName: "record_id_bullhorn", value: company.recordIdBullhorn },
        { label: "City", internalName: "city", value: `${company.city}, ${company.state}` },
        { label: "Phone", internalName: "phone", value: company.phone },
        { label: "Type", internalName: "type", value: company.type },
      ]}
      associations={[{ title: "Jobs", items: jobs.map((row) => ({ label: row.title, to: `/jobs/${row.id}` })) }]}
    >
      <section className="flex-1 bg-[#f5f8fa] p-6 text-[13px] text-[#516f90]">Facility company. Jobs for this facility are in the right column.</section>
    </RecordFrame>
  );
}

export function FusionJobRecord({ id }: { id: string }) {
  const job = jobById(id);
  useSeen(`seen.fusion.job.${id}`, Boolean(job));
  if (!job) return <Missing label="Job" />;
  const facility = companyById(job.facilityId);
  return (
    <RecordFrame
      crumb="Jobs"
      title={job.title}
      properties={[
        { label: "Bullhorn job order ID", internalName: "bullhorn_job_order_id", value: job.bullhornJobOrderId },
        { label: "Job ID", internalName: "job_id", value: job.jobId },
        { label: "Specialty", internalName: "specialty", value: job.specialty },
        { label: "Shift", internalName: "shift", value: job.shift },
        { label: "Status", internalName: "status", value: job.status },
        { label: "Page URL", internalName: "page_url", value: job.pageUrl },
      ]}
      associations={[
        { title: "Companies", items: facility ? [{ label: facility.name, to: `/companies/${facility.id}` }] : [] },
        { title: "Job Applications", items: FUSION_APPLICATIONS.filter((row) => row.jobId === id).map((row) => ({ label: row.applicationUid, to: `/job-applications/${row.id}` })) },
      ]}
    >
      <section className="flex-1 bg-[#f5f8fa] p-6 text-[13px] text-[#33475b]">
        <Tag tone={job.status === "Open" ? "green" : "neutral"}>{job.status}</Tag>
        <p className="mt-3">{facility?.name}</p>
      </section>
    </RecordFrame>
  );
}

export function FusionApplicationRecord({ id }: { id: string }) {
  const application = applicationById(id);
  useSeen(`seen.fusion.application.${id}`, Boolean(application));
  if (!application) return <Missing label="Job Application" />;
  const contact = contactById(application.contactId);
  const job = application.jobId ? jobById(application.jobId) : undefined;
  return (
    <RecordFrame
      crumb="Job Applications"
      title={application.applicationUid}
      properties={[
        { label: "Application UID", internalName: "application_uid", value: application.applicationUid },
        { label: "Source", internalName: "source", value: application.source },
        { label: "Status", internalName: "status", value: application.status },
        { label: "UTM source", internalName: "utm_source", value: application.utmSource },
        { label: "UTM medium", internalName: "utm_medium", value: application.utmMedium },
        { label: "UTM campaign", internalName: "utm_campaign", value: application.utmCampaign },
        { label: "Session source", internalName: "session_source", value: application.sessionSource },
        { label: "Page URL", internalName: "page_url", value: application.pageUrl },
      ]}
      associations={[
        { title: "Contacts", items: contact ? [{ label: contactName(contact), to: `/contacts/${contact.id}` }] : [] },
        { title: "Jobs", items: job ? [{ label: job.title, to: `/jobs/${job.id}` }] : [] },
      ]}
    >
      <Timeline contactId={application.contactId} applicationId={id} />
    </RecordFrame>
  );
}

export function FusionSubmissionRecord({ id }: { id: string }) {
  const submission = submissionById(id);
  useSeen(`seen.fusion.submission.${id}`, Boolean(submission));
  if (!submission) return <Missing label="Submission" />;
  const contact = contactById(submission.contactId);
  const job = jobById(submission.jobId);
  const facility = companyById(submission.facilityId);
  return (
    <RecordFrame
      crumb="Submissions"
      title={`${contact ? contactName(contact) : "Submission"} · ${submission.bullhornSubmissionId}`}
      properties={[
        { label: "Bullhorn submission ID", internalName: "bullhorn_submission_id", value: submission.bullhornSubmissionId },
        { label: "Submission ID", internalName: "submission_id", value: submission.submissionId },
        { label: "Stage", internalName: "stage", value: submission.stage },
        { label: "Web response", internalName: "date_web_response", value: submission.dateWebResponse },
        { label: "Submitted", internalName: "fms_submitted_at", value: submission.fmsSubmittedAt },
        { label: "Client submitted", internalName: "fms_client_submitted_at", value: submission.fmsClientSubmittedAt },
        { label: "Interview", internalName: "fms_interview_at", value: submission.fmsInterviewAt },
        { label: "Offered", internalName: "fms_offered_at", value: submission.fmsOfferedAt },
        { label: "Placed", internalName: "fms_placed_at", value: submission.fmsPlacedAt },
        { label: "Last status change", internalName: "fms_last_status_change_at", value: submission.fmsLastStatusChangeAt },
      ]}
      associations={[
        { title: "Contacts", items: contact ? [{ label: contactName(contact), to: `/contacts/${contact.id}` }] : [] },
        { title: "Jobs", items: job ? [{ label: job.title, to: `/jobs/${job.id}` }] : [] },
        { title: "Companies", items: facility ? [{ label: facility.name, to: `/companies/${facility.id}` }] : [] },
      ]}
    >
      <section className="flex-1 bg-[#f5f8fa] p-6">
        <p className="text-[13px] font-semibold text-[#33475b]">Stage timestamps</p>
        <p className="mt-2 text-[13px] text-[#516f90]">These times come from SUBMISSION_HUB and SUBMISSIONS_HISTORY. They are sample values in this sandbox.</p>
        <Button size="sm" className="mt-4" onClick={() => undefined}>Stage is {submission.stage}</Button>
      </section>
    </RecordFrame>
  );
}

export function FusionPlacementRecord({ id }: { id: string }) {
  const placement = placementById(id);
  useSeen(`seen.fusion.placement.${id}`, Boolean(placement));
  if (!placement) return <Missing label="Placement" />;
  const contact = contactById(placement.contactId);
  const job = jobById(placement.jobId);
  const facility = companyById(placement.facilityId);
  return (
    <RecordFrame
      crumb="Placements"
      title={placement.placementId}
      properties={[
        { label: "Placement ID", internalName: "placement_id", value: placement.placementId },
        { label: "Status", internalName: "status", value: placement.status },
        { label: "Start date", internalName: "start_date", value: placement.startDate },
        { label: "Bill rate", internalName: "bill_rate", value: placement.billRate },
        { label: "Pay rate", internalName: "pay_rate", value: placement.payRate },
      ]}
      associations={[
        { title: "Contacts", items: contact ? [{ label: contactName(contact), to: `/contacts/${contact.id}` }] : [] },
        { title: "Jobs", items: job ? [{ label: job.title, to: `/jobs/${job.id}` }] : [] },
        { title: "Companies", items: facility ? [{ label: facility.name, to: `/companies/${facility.id}` }] : [] },
      ]}
    >
      <section className="flex-1 bg-[#f5f8fa] p-6 text-[13px] text-[#33475b]">
        <p>bill_rate {placement.billRate}</p>
        <p className="mt-1">pay_rate {placement.payRate}</p>
        <p className="mt-3 text-[#516f90]">Estimated revenue is not on this record. Finance has not put billed hours into Snowflake.</p>
      </section>
    </RecordFrame>
  );
}
