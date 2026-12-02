/** Synthetic Fusion staffing records for the HubSpot training shell. Not production data. */

export type FusionProperty = { label: string; internalName: string; value: string };

export type FusionContact = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  lifecycle: string;
  bullhornCandidateId: string;
  specialty: string;
  recruiter: string;
  recruiterEmail: string;
  recentNote: string;
  recentNoteDate: string;
  totalApplicationSubmissions: string;
  mostRecentApplicationDate: string;
  fmsApplicationCount: string;
  fmsLastApplicationDate: string;
};

export type FusionCompany = {
  id: string;
  name: string;
  domain: string;
  city: string;
  state: string;
  phone: string;
  bullhornClientCorporationId: string;
  recordIdBullhorn: string;
  type: string;
};

export type FusionJob = {
  id: string;
  title: string;
  facilityId: string;
  bullhornJobOrderId: string;
  jobId: string;
  specialty: string;
  shift: string;
  status: "Open" | "Filled";
  pageUrl: string;
};

export type FusionJobApplication = {
  id: string;
  applicationUid: string;
  contactId: string;
  jobId: string | null;
  source: string;
  status: string;
  pageUrl: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  sessionSource: string;
};

export type FusionSubmission = {
  id: string;
  contactId: string;
  jobId: string;
  facilityId: string;
  bullhornSubmissionId: string;
  submissionId: string;
  stage: string;
  dateWebResponse: string;
  fmsSubmittedAt: string;
  fmsClientSubmittedAt: string;
  fmsInterviewAt: string;
  fmsOfferedAt: string;
  fmsPlacedAt: string;
  fmsLastStatusChangeAt: string;
};

export type FusionPlacement = {
  id: string;
  contactId: string;
  jobId: string;
  facilityId: string;
  placementId: string;
  status: string;
  startDate: string;
  billRate: string;
  payRate: string;
};

export type FusionBehaviorEvent = {
  id: string;
  contactId: string;
  applicationId: string | null;
  name: string;
  whenLabel: string;
  pageUrl: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  sessionSource: string;
  stage?: string;
  division?: string;
  loggedIn?: string;
  sessionUtmSource?: string;
};

export type FusionEventDefinition = {
  id: string;
  name: string;
  internalName: string;
  triggerType: string;
  completions: string;
  object: "Contact";
  status: "Active";
  tracked: string;
  properties: { label: string; internalName: string; type: string }[];
};

export const FUSION_CONTACTS: FusionContact[] = [
  {
    id: "cand-riley",
    firstName: "Riley",
    lastName: "Chen",
    email: "riley.chen@example.com",
    phone: "(402) 555-0148",
    city: "Omaha",
    state: "NE",
    lifecycle: "Lead",
    bullhornCandidateId: "88421",
    specialty: "ICU",
    recruiter: "Jordan Hale",
    recruiterEmail: "jordan.hale@fusionmedstaff.com",
    recentNote: "Asked about night-shift ICU contracts in Omaha.",
    recentNoteDate: "Dec 2, 2026",
    totalApplicationSubmissions: "2",
    mostRecentApplicationDate: "Dec 2, 2026",
    fmsApplicationCount: "3",
    fmsLastApplicationDate: "Dec 2, 2026",
  },
  {
    id: "cand-avery",
    firstName: "Avery",
    lastName: "Brooks",
    email: "avery.brooks.uat@example.com",
    phone: "(515) 555-0194",
    city: "Des Moines",
    state: "IA",
    lifecycle: "Customer",
    bullhornCandidateId: "77104",
    specialty: "Med-Surg",
    recruiter: "Jordan Hale",
    recruiterEmail: "jordan.hale@fusionmedstaff.com",
    recentNote: "Placement started. Do not use this record for the Dec 2 event run.",
    recentNoteDate: "Nov 18, 2026",
    totalApplicationSubmissions: "4",
    mostRecentApplicationDate: "Nov 12, 2026",
    fmsApplicationCount: "4",
    fmsLastApplicationDate: "Nov 12, 2026",
  },
  {
    id: "cand-jordan",
    firstName: "Jordan",
    lastName: "Alvarez",
    email: "jordan.alvarez@example.com",
    phone: "(404) 555-0172",
    city: "Atlanta",
    state: "GA",
    lifecycle: "Lead",
    bullhornCandidateId: "89012",
    specialty: "ER",
    recruiter: "Jordan Hale",
    recruiterEmail: "jordan.hale@fusionmedstaff.com",
    recentNote: "Started a skills checklist for ER.",
    recentNoteDate: "Dec 2, 2026",
    totalApplicationSubmissions: "1",
    mostRecentApplicationDate: "Dec 2, 2026",
    fmsApplicationCount: "1",
    fmsLastApplicationDate: "Dec 2, 2026",
  },
  {
    id: "cand-morgan",
    firstName: "Morgan",
    lastName: "Patel",
    email: "morgan.patel@example.com",
    phone: "(319) 555-0119",
    city: "Iowa City",
    state: "IA",
    lifecycle: "Lead",
    bullhornCandidateId: "89044",
    specialty: "ICU",
    recruiter: "Jordan Hale",
    recruiterEmail: "jordan.hale@fusionmedstaff.com",
    recentNote: "Submitted a skills checklist for ICU.",
    recentNoteDate: "Dec 2, 2026",
    totalApplicationSubmissions: "1",
    mostRecentApplicationDate: "Dec 2, 2026",
    fmsApplicationCount: "1",
    fmsLastApplicationDate: "Dec 2, 2026",
  },
];

export const FUSION_COMPANIES: FusionCompany[] = [
  {
    id: "fac-lakeside",
    name: "Lakeside Regional Medical Center",
    domain: "lakeside-regional.example",
    city: "Omaha",
    state: "NE",
    phone: "(402) 555-0100",
    bullhornClientCorporationId: "22018",
    recordIdBullhorn: "22018",
    type: "Hospital",
  },
  {
    id: "fac-northbridge",
    name: "Northbridge Community Hospital",
    domain: "northbridge-hospital.example",
    city: "Des Moines",
    state: "IA",
    phone: "(515) 555-0160",
    bullhornClientCorporationId: "22044",
    recordIdBullhorn: "22044",
    type: "Hospital",
  },
];

export const FUSION_JOBS: FusionJob[] = [
  {
    id: "job-icu",
    title: "ICU RN — Nights",
    facilityId: "fac-lakeside",
    bullhornJobOrderId: "44110",
    jobId: "44110",
    specialty: "ICU",
    shift: "Nights",
    status: "Open",
    pageUrl: "https://fusionmedstaff.com/jobs/icu-rn-nights",
  },
  {
    id: "job-medsurg",
    title: "Med-Surg RN — Days",
    facilityId: "fac-northbridge",
    bullhornJobOrderId: "43802",
    jobId: "43802",
    specialty: "Med-Surg",
    shift: "Days",
    status: "Filled",
    pageUrl: "https://fusionmedstaff.com/jobs/med-surg-rn-days",
  },
];

export const FUSION_APPLICATIONS: FusionJobApplication[] = [
  {
    id: "app-open-start",
    applicationUid: "APP-OPEN-START",
    contactId: "cand-riley",
    jobId: null,
    source: "Open form",
    status: "Started",
    pageUrl: "https://fusionmedstaff.com/apply",
    utmSource: "",
    utmMedium: "",
    utmCampaign: "",
    sessionSource: "",
  },
  {
    id: "app-job-submit",
    applicationUid: "APP-JOB-DEC2",
    contactId: "cand-riley",
    jobId: "job-icu",
    source: "Job modal",
    status: "Submitted",
    pageUrl: "https://fusionmedstaff.com/jobs/icu-rn-nights",
    utmSource: "uat",
    utmMedium: "test",
    utmCampaign: "dec2-job",
    sessionSource: "Direct traffic",
  },
  {
    id: "app-avery",
    applicationUid: "APP-AVERY-1",
    contactId: "cand-avery",
    jobId: "job-medsurg",
    source: "Job modal",
    status: "Submitted",
    pageUrl: "https://fusionmedstaff.com/jobs/med-surg-rn-days",
    utmSource: "",
    utmMedium: "",
    utmCampaign: "",
    sessionSource: "Organic search",
  },
];

export const FUSION_SUBMISSIONS: FusionSubmission[] = [
  {
    id: "sub-icu",
    contactId: "cand-riley",
    jobId: "job-icu",
    facilityId: "fac-lakeside",
    bullhornSubmissionId: "55088",
    submissionId: "55088",
    stage: "Submitted",
    dateWebResponse: "Dec 2, 2026 9:14 AM CT",
    fmsSubmittedAt: "Dec 2, 2026 9:40 AM CT",
    fmsClientSubmittedAt: "—",
    fmsInterviewAt: "—",
    fmsOfferedAt: "—",
    fmsPlacedAt: "—",
    fmsLastStatusChangeAt: "Dec 2, 2026 9:40 AM CT",
  },
  {
    id: "sub-avery",
    contactId: "cand-avery",
    jobId: "job-medsurg",
    facilityId: "fac-northbridge",
    bullhornSubmissionId: "54810",
    submissionId: "54810",
    stage: "Placed",
    dateWebResponse: "Nov 2, 2026",
    fmsSubmittedAt: "Nov 3, 2026",
    fmsClientSubmittedAt: "Nov 6, 2026",
    fmsInterviewAt: "Nov 8, 2026",
    fmsOfferedAt: "Nov 10, 2026",
    fmsPlacedAt: "Nov 18, 2026",
    fmsLastStatusChangeAt: "Nov 18, 2026",
  },
];

export const FUSION_PLACEMENTS: FusionPlacement[] = [
  {
    id: "place-avery",
    contactId: "cand-avery",
    jobId: "job-medsurg",
    facilityId: "fac-northbridge",
    placementId: "PL-3091",
    status: "Active",
    startDate: "Nov 18, 2026",
    billRate: "92.00",
    payRate: "62.00",
  },
];

export const FUSION_BEHAVIOR_EVENTS: FusionBehaviorEvent[] = [
  {
    id: "evt-start-open",
    contactId: "cand-riley",
    applicationId: "app-open-start",
    name: "Application Start",
    whenLabel: "Dec 2, 2026 9:02 AM CT",
    pageUrl: "https://fusionmedstaff.com/apply",
    utmSource: "",
    utmMedium: "",
    utmCampaign: "",
    sessionSource: "Direct traffic",
  },
  {
    id: "evt-click-job",
    contactId: "cand-riley",
    applicationId: "app-job-submit",
    name: "Key conversion click",
    whenLabel: "Dec 2, 2026 9:11 AM CT",
    pageUrl: "https://fusionmedstaff.com/jobs/icu-rn-nights",
    utmSource: "uat",
    utmMedium: "test",
    utmCampaign: "dec2-job",
    sessionSource: "Direct traffic",
  },
  {
    id: "evt-submit-job",
    contactId: "cand-riley",
    applicationId: "app-job-submit",
    name: "Application Submitted",
    whenLabel: "Dec 2, 2026 9:14 AM CT",
    pageUrl: "https://fusionmedstaff.com/jobs/icu-rn-nights",
    utmSource: "uat",
    utmMedium: "test",
    utmCampaign: "dec2-job",
    sessionSource: "Direct traffic",
  },
  {
    id: "evt-skills",
    contactId: "cand-riley",
    applicationId: null,
    name: "Skills Checklist",
    whenLabel: "Dec 2, 2026 12:53 PM",
    pageUrl: "https://www.fusionmedstaff.com/skills-checklist/icu",
    utmSource: "direct",
    utmMedium: "",
    utmCampaign: "",
    sessionSource: "Direct traffic",
    stage: "started",
    division: "Nursing",
    loggedIn: "true",
    sessionUtmSource: "direct",
  },
  {
    id: "evt-app-submitted",
    contactId: "cand-riley",
    applicationId: "app-job-submit",
    name: "Candidate Application Submitted",
    whenLabel: "Dec 2, 2026 12:25 PM",
    pageUrl: "https://www.fusionmedstaff.com/jobs/icu-rn-nights",
    utmSource: "uat",
    utmMedium: "test",
    utmCampaign: "dec2-job",
    sessionSource: "Direct traffic",
    stage: "submitted",
    division: "Nursing",
    loggedIn: "true",
    sessionUtmSource: "uat",
  },
];

export const FUSION_EVENT_DEFINITIONS: FusionEventDefinition[] = [
  {
    id: "application-start",
    name: "Application Start",
    internalName: "application_start",
    triggerType: "Code triggered",
    completions: "1,204",
    object: "Contact",
    status: "Active",
    tracked: "Fires when a visitor types in the first field of the open application form or the job application modal.",
    properties: [
      { label: "Page URL", internalName: "page_url", type: "string" },
      { label: "Session source", internalName: "session_source", type: "string" },
    ],
  },
  {
    id: "application-submitted",
    name: "Application Submitted",
    internalName: "application_submitted",
    triggerType: "Code triggered",
    completions: "866",
    object: "Contact",
    status: "Active",
    tracked: "Fires when the open application form or the job application modal is submitted.",
    properties: [
      { label: "UTM source", internalName: "utm_source", type: "string" },
      { label: "UTM medium", internalName: "utm_medium", type: "string" },
      { label: "UTM campaign", internalName: "utm_campaign", type: "string" },
      { label: "Session source", internalName: "session_source", type: "string" },
      { label: "Page URL", internalName: "page_url", type: "string" },
    ],
  },
  {
    id: "key-conversion-click",
    name: "Key conversion click",
    internalName: "key_conversion_click",
    triggerType: "Clicked element",
    completions: "2,441",
    object: "Contact",
    status: "Active",
    tracked: "Fires on the main control that starts an application, on the open form and on the job page.",
    properties: [
      { label: "Page URL", internalName: "page_url", type: "string" },
      { label: "UTM source", internalName: "utm_source", type: "string" },
      { label: "UTM medium", internalName: "utm_medium", type: "string" },
      { label: "UTM campaign", internalName: "utm_campaign", type: "string" },
      { label: "Session source", internalName: "session_source", type: "string" },
    ],
  },
];

export function contactName(contact: FusionContact): string {
  return `${contact.firstName} ${contact.lastName}`;
}

export function contactById(id: string): FusionContact | undefined {
  return FUSION_CONTACTS.find((row) => row.id === id);
}

export function companyById(id: string): FusionCompany | undefined {
  return FUSION_COMPANIES.find((row) => row.id === id);
}

export function jobById(id: string): FusionJob | undefined {
  return FUSION_JOBS.find((row) => row.id === id);
}

export function applicationById(id: string): FusionJobApplication | undefined {
  return FUSION_APPLICATIONS.find((row) => row.id === id);
}

export function submissionById(id: string): FusionSubmission | undefined {
  return FUSION_SUBMISSIONS.find((row) => row.id === id);
}

export function placementById(id: string): FusionPlacement | undefined {
  return FUSION_PLACEMENTS.find((row) => row.id === id);
}

export function eventDefinitionById(id: string): FusionEventDefinition | undefined {
  return FUSION_EVENT_DEFINITIONS.find((row) => row.id === id);
}

export const FUSION_OBJECT_LINKS = [
  { label: "Contacts", to: "/contacts" },
  { label: "Companies", to: "/companies" },
  { label: "Jobs", to: "/jobs" },
  { label: "Job Applications", to: "/job-applications" },
  { label: "Submissions", to: "/submissions" },
  { label: "Placements", to: "/placements" },
] as const;
