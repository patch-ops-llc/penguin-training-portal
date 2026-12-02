/** Synthetic Fusion staffing records for the training shell. Not production HubSpot data. */

export type FusionFacility = {
  id: string;
  name: string;
  city: string;
  state: string;
  kind: string;
};

export type FusionJob = {
  id: string;
  title: string;
  facilityId: string;
  specialty: string;
  shift: string;
  status: "Open" | "Filled";
  pageUrl: string;
};

export type FusionCandidate = {
  id: string;
  name: string;
  email: string;
  phone: string;
  discipline: string;
  status: string;
};

export type FusionApplication = {
  id: string;
  candidateId: string;
  jobId: string | null;
  surface: "Open form" | "Job modal";
  status: "Clicked" | "Started" | "Submitted";
  pageUrl: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  sessionSource?: string;
  note: string;
};

export type FusionSubmission = {
  id: string;
  applicationId: string;
  candidateId: string;
  pageUrl: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  sessionSource: string;
  whenLabel: string;
};

export type FusionPlacement = {
  id: string;
  candidateId: string;
  jobId: string;
  facilityId: string;
  status: string;
  startLabel: string;
};

export type FusionTimelineEvent = {
  id: string;
  candidateId: string;
  kind: "Application Start" | "Application Submitted";
  pageUrl: string;
  whenLabel: string;
  origin: "Existing" | "This run";
};

export const FUSION_FACILITIES: FusionFacility[] = [
  { id: "fac-lakeside", name: "Lakeside Regional Medical Center", city: "Omaha", state: "NE", kind: "Hospital" },
  { id: "fac-northbridge", name: "Northbridge Community Hospital", city: "Des Moines", state: "IA", kind: "Hospital" },
];

export const FUSION_JOBS: FusionJob[] = [
  {
    id: "job-icu",
    title: "ICU RN — Nights",
    facilityId: "fac-lakeside",
    specialty: "ICU",
    shift: "Nights",
    status: "Open",
    pageUrl: "https://fusionmedstaff.com/jobs/icu-rn-nights",
  },
  {
    id: "job-medsurg",
    title: "Med-Surg RN — Days",
    facilityId: "fac-northbridge",
    specialty: "Med-Surg",
    shift: "Days",
    status: "Filled",
    pageUrl: "https://fusionmedstaff.com/jobs/med-surg-rn-days",
  },
];

export const FUSION_CANDIDATES: FusionCandidate[] = [
  {
    id: "cand-riley",
    name: "Riley Chen",
    email: "riley.chen.uat@example.com",
    phone: "(402) 555-0148",
    discipline: "RN",
    status: "Test contact — not a real candidate",
  },
  {
    id: "cand-avery",
    name: "Avery Brooks",
    email: "avery.brooks.sample@example.com",
    phone: "(515) 555-0194",
    discipline: "RN",
    status: "Placed",
  },
];

export const FUSION_APPLICATIONS: FusionApplication[] = [
  {
    id: "app-open-start",
    candidateId: "cand-riley",
    jobId: null,
    surface: "Open form",
    status: "Started",
    pageUrl: "https://fusionmedstaff.com/apply",
    note: "General application form. First field typed. Not submitted.",
  },
  {
    id: "app-job-start",
    candidateId: "cand-riley",
    jobId: "job-icu",
    surface: "Job modal",
    status: "Started",
    pageUrl: "https://fusionmedstaff.com/jobs/icu-rn-nights",
    note: "Job application modal. First field typed. Not submitted.",
  },
  {
    id: "app-open-submit",
    candidateId: "cand-riley",
    jobId: null,
    surface: "Open form",
    status: "Submitted",
    pageUrl: "https://fusionmedstaff.com/apply",
    utmSource: "uat",
    utmMedium: "test",
    utmCampaign: "dec2-open",
    sessionSource: "Direct traffic",
    note: "Open form submitted with the test email. Form left as it is today.",
  },
  {
    id: "app-job-submit",
    candidateId: "cand-riley",
    jobId: "job-icu",
    surface: "Job modal",
    status: "Submitted",
    pageUrl: "https://fusionmedstaff.com/jobs/icu-rn-nights",
    utmSource: "uat",
    utmMedium: "test",
    utmCampaign: "dec2-job",
    sessionSource: "Direct traffic",
    note: "Job modal submitted with the test email. Modal still submits the way it does today.",
  },
  {
    id: "app-open-click",
    candidateId: "cand-riley",
    jobId: null,
    surface: "Open form",
    status: "Clicked",
    pageUrl: "https://fusionmedstaff.com/apply",
    note: "Main control that opens the general application, clicked once. Distinct from Application Start.",
  },
  {
    id: "app-job-click",
    candidateId: "cand-riley",
    jobId: "job-icu",
    surface: "Job modal",
    status: "Clicked",
    pageUrl: "https://fusionmedstaff.com/jobs/icu-rn-nights",
    note: "Main control that opens the job application modal, clicked once. Distinct from Application Start.",
  },
];

export const FUSION_SUBMISSIONS: FusionSubmission[] = [
  {
    id: "sub-dec2-open",
    applicationId: "app-open-submit",
    candidateId: "cand-riley",
    pageUrl: "https://fusionmedstaff.com/apply",
    utmSource: "uat",
    utmMedium: "test",
    utmCampaign: "dec2-open",
    sessionSource: "Direct traffic",
    whenLabel: "Open-form run",
  },
  {
    id: "sub-dec2-job",
    applicationId: "app-job-submit",
    candidateId: "cand-riley",
    pageUrl: "https://fusionmedstaff.com/jobs/icu-rn-nights",
    utmSource: "uat",
    utmMedium: "test",
    utmCampaign: "dec2-job",
    sessionSource: "Direct traffic",
    whenLabel: "Job-modal run",
  },
];

export const FUSION_PLACEMENTS: FusionPlacement[] = [
  {
    id: "place-avery",
    candidateId: "cand-avery",
    jobId: "job-medsurg",
    facilityId: "fac-northbridge",
    status: "Active",
    startLabel: "Sample placement — not part of the Dec 2 event run",
  },
];

export const FUSION_TIMELINE: FusionTimelineEvent[] = [
  {
    id: "evt-start-existing",
    candidateId: "cand-riley",
    kind: "Application Start",
    pageUrl: "https://fusionmedstaff.com/apply",
    whenLabel: "Open-form run",
    origin: "Existing",
  },
  {
    id: "evt-start-new",
    candidateId: "cand-riley",
    kind: "Application Start",
    pageUrl: "https://fusionmedstaff.com/apply",
    whenLabel: "Open-form run",
    origin: "This run",
  },
  {
    id: "evt-submit-existing",
    candidateId: "cand-riley",
    kind: "Application Submitted",
    pageUrl: "https://fusionmedstaff.com/apply",
    whenLabel: "Open-form run",
    origin: "Existing",
  },
  {
    id: "evt-submit-new",
    candidateId: "cand-riley",
    kind: "Application Submitted",
    pageUrl: "https://fusionmedstaff.com/apply",
    whenLabel: "Open-form run",
    origin: "This run",
  },
];

export function facilityById(id: string): FusionFacility | undefined {
  return FUSION_FACILITIES.find((row) => row.id === id);
}

export function jobById(id: string): FusionJob | undefined {
  return FUSION_JOBS.find((row) => row.id === id);
}

export function candidateById(id: string): FusionCandidate | undefined {
  return FUSION_CANDIDATES.find((row) => row.id === id);
}

export function applicationById(id: string): FusionApplication | undefined {
  return FUSION_APPLICATIONS.find((row) => row.id === id);
}
