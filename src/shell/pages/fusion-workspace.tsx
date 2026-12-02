"use client";

import { A, Card, Empty, Tag } from "../ui";
import {
  FUSION_APPLICATIONS,
  FUSION_CANDIDATES,
  FUSION_FACILITIES,
  FUSION_JOBS,
  FUSION_PLACEMENTS,
  FUSION_SUBMISSIONS,
  FUSION_TIMELINE,
  applicationById,
  candidateById,
  facilityById,
  jobById,
  type FusionApplication,
} from "@/tenants/fusion/records";

const SECTIONS = [
  { id: "candidates", label: "Candidates" },
  { id: "facilities", label: "Facilities" },
  { id: "jobs", label: "Jobs" },
  { id: "applications", label: "Applications" },
  { id: "submissions", label: "Submissions" },
  { id: "placements", label: "Placements" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function isSection(value: string | undefined): value is SectionId {
  return SECTIONS.some((section) => section.id === value);
}

export function FusionWorkspace({ section, id }: { section?: string; id?: string }) {
  const current = isSection(section) ? section : "candidates";
  const label = SECTIONS.find((item) => item.id === current)?.label ?? "Candidates";

  return (
    <div className="min-h-full bg-[#f5f8fa]" data-testid="fusion-workspace">
      <div className="border-b border-[#dfe3eb] bg-white px-6 py-4">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#0091ae]">Fusion Medical Staffing</p>
        <h1 className="mt-1 text-[22px] font-semibold text-[#33475b]" data-testid="fusion-workspace-title">
          {label}
        </h1>
        <p className="mt-1 max-w-[46rem] text-[13px] text-[#516f90]">
          Sample candidates, facilities, jobs, applications, submissions, and placements. Production checks run on fusionmedstaff.com, HubSpot portal 2305717. Snowflake sync into HubSpot is hourly. HubSpot can poll faster. Fusion controls the Snowflake side.
        </p>
      </div>
      <div className="px-6 py-5">
        {id ? <Record section={current} id={id} /> : <Index section={current} />}
      </div>
    </div>
  );
}

function Index({ section }: { section: SectionId }) {
  if (section === "candidates") {
    return (
      <Table
        headers={["Candidate", "Email", "Discipline", "Status"]}
        rows={FUSION_CANDIDATES.map((row) => ({
          href: `/candidates/${row.id}`,
          cells: [row.name, row.email, row.discipline, row.status],
        }))}
      />
    );
  }
  if (section === "facilities") {
    return (
      <Table
        headers={["Facility", "City", "State", "Kind"]}
        rows={FUSION_FACILITIES.map((row) => ({
          href: `/facilities/${row.id}`,
          cells: [row.name, row.city, row.state, row.kind],
        }))}
      />
    );
  }
  if (section === "jobs") {
    return (
      <Table
        headers={["Job", "Facility", "Shift", "Status"]}
        rows={FUSION_JOBS.map((row) => ({
          href: `/jobs/${row.id}`,
          cells: [row.title, facilityById(row.facilityId)?.name ?? "—", row.shift, row.status],
        }))}
      />
    );
  }
  if (section === "applications") {
    return (
      <Table
        headers={["Candidate", "Surface", "Job", "Status"]}
        rows={FUSION_APPLICATIONS.map((row) => ({
          href: `/applications/${row.id}`,
          cells: [candidateById(row.candidateId)?.name ?? "—", row.surface, row.jobId ? jobById(row.jobId)?.title ?? "—" : "General application", row.status],
        }))}
      />
    );
  }
  if (section === "submissions") {
    return (
      <Table
        headers={["When", "Campaign", "Session source", "Page"]}
        rows={FUSION_SUBMISSIONS.map((row) => ({
          href: `/submissions/${row.id}`,
          cells: [row.whenLabel, row.utmCampaign, row.sessionSource, row.pageUrl],
        }))}
      />
    );
  }
  return (
    <Table
      headers={["Candidate", "Job", "Facility", "Status"]}
      rows={FUSION_PLACEMENTS.map((row) => ({
        href: `/placements/${row.id}`,
        cells: [
          candidateById(row.candidateId)?.name ?? "—",
          jobById(row.jobId)?.title ?? "—",
          facilityById(row.facilityId)?.name ?? "—",
          row.status,
        ],
      }))}
    />
  );
}

function Record({ section, id }: { section: SectionId; id: string }) {
  if (section === "candidates") return <CandidateRecord id={id} />;
  if (section === "facilities") return <FacilityRecord id={id} />;
  if (section === "jobs") return <JobRecord id={id} />;
  if (section === "applications") return <ApplicationRecord id={id} />;
  if (section === "submissions") return <SubmissionRecord id={id} />;
  return <PlacementRecord id={id} />;
}

function CandidateRecord({ id }: { id: string }) {
  const candidate = candidateById(id);
  if (!candidate) return <Missing noun="candidate" back="/candidates" backLabel="Candidates" />;
  const applications = FUSION_APPLICATIONS.filter((row) => row.candidateId === candidate.id);
  const events = FUSION_TIMELINE.filter((row) => row.candidateId === candidate.id);
  return (
    <Card title={candidate.name} testId="fusion-candidate">
      <Fields
        rows={[
          ["Email", candidate.email],
          ["Phone", candidate.phone],
          ["Discipline", candidate.discipline],
          ["Status", candidate.status],
        ]}
      />
      <h3 className="mt-4 text-[13px] font-semibold text-[#33475b]">Applications</h3>
      <ul className="mt-2 space-y-1 text-[13px]">
        {applications.map((row) => (
          <li key={row.id}>
            <A to={`/applications/${row.id}`} className="text-[#006162]">
              {row.surface} · {row.status}
            </A>
          </li>
        ))}
      </ul>
      <h3 className="mt-4 text-[13px] font-semibold text-[#33475b]">Activity timeline</h3>
      <p className="mt-1 text-[12.5px] text-[#516f90]">
        Sample open-form pair. Existing and new events agree on contact, page, and time. Confirm the live contact on portal 2305717.
      </p>
      <ul className="mt-2 space-y-2 text-[13px] text-[#33475b]" data-testid="fusion-timeline">
        {events.map((event) => (
          <li key={event.id} className="rounded border border-[#dfe3eb] bg-[#f5f8fa] px-3 py-2">
            <span className="font-semibold">{event.kind}</span>
            <span className="text-[#516f90]"> · {event.origin} · {event.whenLabel}</span>
            <div className="text-[12px] text-[#516f90]">{event.pageUrl}</div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function FacilityRecord({ id }: { id: string }) {
  const facility = facilityById(id);
  if (!facility) return <Missing noun="facility" back="/facilities" backLabel="Facilities" />;
  const jobs = FUSION_JOBS.filter((row) => row.facilityId === facility.id);
  return (
    <Card title={facility.name} testId="fusion-facility">
      <Fields
        rows={[
          ["City", facility.city],
          ["State", facility.state],
          ["Kind", facility.kind],
        ]}
      />
      <h3 className="mt-4 text-[13px] font-semibold text-[#33475b]">Jobs</h3>
      <ul className="mt-2 space-y-1 text-[13px]">
        {jobs.map((row) => (
          <li key={row.id}>
            <A to={`/jobs/${row.id}`} className="text-[#006162]">
              {row.title}
            </A>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function JobRecord({ id }: { id: string }) {
  const job = jobById(id);
  if (!job) return <Missing noun="job" back="/jobs" backLabel="Jobs" />;
  const applications = FUSION_APPLICATIONS.filter((row) => row.jobId === job.id);
  return (
    <Card title={job.title} testId="fusion-job">
      <Fields
        rows={[
          ["Facility", facilityById(job.facilityId)?.name ?? "—"],
          ["Specialty", job.specialty],
          ["Shift", job.shift],
          ["Status", job.status],
          ["Page", job.pageUrl],
        ]}
      />
      <h3 className="mt-4 text-[13px] font-semibold text-[#33475b]">Applications</h3>
      <ul className="mt-2 space-y-1 text-[13px]">
        {applications.map((row) => (
          <li key={row.id}>
            <A to={`/applications/${row.id}`} className="text-[#006162]">
              {row.surface} · {row.status}
            </A>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ApplicationRecord({ id }: { id: string }) {
  const application = applicationById(id);
  if (!application) return <Missing noun="application" back="/applications" backLabel="Applications" />;
  return (
    <Card title={`${application.surface} · ${application.status}`} testId="fusion-application">
      <ApplicationFields application={application} />
    </Card>
  );
}

function SubmissionRecord({ id }: { id: string }) {
  const submission = FUSION_SUBMISSIONS.find((row) => row.id === id);
  if (!submission) return <Missing noun="submission" back="/submissions" backLabel="Submissions" />;
  const application = applicationById(submission.applicationId);
  return (
    <Card title={`Submission · ${submission.utmCampaign}`} testId="fusion-submission">
      <Fields
        rows={[
          ["Candidate", candidateById(submission.candidateId)?.name ?? "—"],
          ["When", submission.whenLabel],
          ["utm_source", submission.utmSource],
          ["utm_medium", submission.utmMedium],
          ["utm_campaign", submission.utmCampaign],
          ["Session source", submission.sessionSource],
          ["Page", submission.pageUrl],
        ]}
      />
      {application ? (
        <p className="mt-3 text-[13px]">
          <A to={`/applications/${application.id}`} className="text-[#006162]">
            Open the Application record
          </A>
        </p>
      ) : null}
    </Card>
  );
}

function PlacementRecord({ id }: { id: string }) {
  const placement = FUSION_PLACEMENTS.find((row) => row.id === id);
  if (!placement) return <Missing noun="placement" back="/placements" backLabel="Placements" />;
  return (
    <Card title="Placement" testId="fusion-placement">
      <Fields
        rows={[
          ["Candidate", candidateById(placement.candidateId)?.name ?? "—"],
          ["Job", jobById(placement.jobId)?.title ?? "—"],
          ["Facility", facilityById(placement.facilityId)?.name ?? "—"],
          ["Status", placement.status],
          ["Note", placement.startLabel],
        ]}
      />
    </Card>
  );
}

function ApplicationFields({ application }: { application: FusionApplication }) {
  return (
    <>
      <div className="mb-3">
        <Tag tone={application.status === "Submitted" ? "green" : application.status === "Clicked" ? "blue" : "amber"}>{application.status}</Tag>
      </div>
      <Fields
        rows={[
          ["Candidate", candidateById(application.candidateId)?.name ?? "—"],
          ["Surface", application.surface],
          ["Job", application.jobId ? jobById(application.jobId)?.title ?? "—" : "General application"],
          ["Page", application.pageUrl],
          ["utm_source", application.utmSource ?? "—"],
          ["utm_medium", application.utmMedium ?? "—"],
          ["utm_campaign", application.utmCampaign ?? "—"],
          ["Session source", application.sessionSource ?? "—"],
          ["Note", application.note],
        ]}
      />
    </>
  );
}

function Fields({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="grid grid-cols-[9rem_1fr] gap-x-3 gap-y-2 text-[13px]">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-[#516f90]">{label}</dt>
          <dd className="text-[#33475b]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Table({ headers, rows }: { headers: string[]; rows: { href: string; cells: string[] }[] }) {
  return (
    <div className="overflow-hidden rounded border border-[#dfe3eb] bg-white">
      <table className="w-full text-left text-[13px]">
        <thead className="bg-[#f5f8fa] text-[12px] uppercase tracking-wide text-[#516f90]">
          <tr>
            {headers.map((header) => (
              <th key={header} className="px-4 py-2 font-semibold">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.href} className="border-t border-[#eaf0f6]">
              {row.cells.map((cell, index) => (
                <td key={`${row.href}-${index}`} className="px-4 py-2.5 text-[#33475b]">
                  {index === 0 ? (
                    <A to={row.href} className="font-semibold text-[#006162]">
                      {cell}
                    </A>
                  ) : (
                    cell
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Missing({ noun, back, backLabel }: { noun: string; back: string; backLabel: string }) {
  return (
    <Card title={`${noun} not found`}>
      <Empty title={`That ${noun} is not in the sample set.`}>
        <A to={back} className="text-[#006162]">
          Back to {backLabel}
        </A>
      </Empty>
    </Card>
  );
}
