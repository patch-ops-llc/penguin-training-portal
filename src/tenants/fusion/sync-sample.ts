/** Training slice of the Fusion Snowflake → HubSpot dashboard. Counts match these rows. */

export type SyncObjectName = "Candidates" | "Facilities" | "Jobs" | "Submissions" | "Placements" | "Applications";

export type SyncStatus = "Ready" | "Blocked" | "Excluded";

export type SyncRecord = {
  id: string;
  object: SyncObjectName;
  name: string;
  email: string;
  bullhornId: string;
  status: SyncStatus;
  reason: string;
  hubspotStatus: string;
  demoSample: boolean;
  linked: { label: string; detail: string }[];
  payload: { label: string; internalName: string; value: string }[];
  snowflake: Record<string, string>;
};

export const SYNC_OBJECTS: SyncObjectName[] = ["Candidates", "Facilities", "Jobs", "Submissions", "Placements", "Applications"];

export const SYNC_RECORDS: SyncRecord[] = [
  {
    id: "sync-riley",
    object: "Candidates",
    name: "Riley Chen",
    email: "riley.chen.uat@example.com",
    bullhornId: "88421",
    status: "Ready",
    reason: "",
    hubspotStatus: "Not in HubSpot yet",
    demoSample: true,
    linked: [
      { label: "Applications", detail: "APP-JOB-DEC2 · ICU RN — Nights" },
      { label: "Submissions", detail: "55088 · Submitted" },
      { label: "Jobs", detail: "44110 · ICU RN — Nights" },
      { label: "Facilities", detail: "22018 · Lakeside Regional Medical Center" },
    ],
    payload: [
      { label: "Bullhorn candidate ID", internalName: "bullhorn_candidate_id", value: "88421" },
      { label: "Bullhorn ID", internalName: "bullhorn_id", value: "88421" },
      { label: "Email", internalName: "email", value: "riley.chen.uat@example.com" },
      { label: "Specialty", internalName: "specialty", value: "ICU" },
      { label: "Primary recruiter email", internalName: "primary_recruiter_email_snowflake", value: "jordan.hale@fusionmedstaff.com" },
      { label: "Recent note", internalName: "recent_note_type_snowflake", value: "Asked about night-shift ICU contracts in Omaha." },
      { label: "Recent note date", internalName: "recent_note_date_snowflake", value: "2026-12-02" },
      { label: "Application submissions", internalName: "total_application_submissions", value: "2" },
      { label: "Quick-apply count", internalName: "fms_application_count", value: "3" },
    ],
    snowflake: {
      TABLE: "VAULT.CANDIDATE_HUB",
      BULLHORN_CANDIDATE_ID: "88421",
      EMAIL: "riley.chen.uat@example.com",
      SPECIALTY: "ICU",
    },
  },
  {
    id: "sync-shared-email",
    object: "Candidates",
    name: "Shared inbox",
    email: "jobs@example.com",
    bullhornId: "10002",
    status: "Excluded",
    reason: "Email shared by more than 20 candidates",
    hubspotStatus: "Excluded",
    demoSample: false,
    linked: [],
    payload: [{ label: "Email", internalName: "email", value: "jobs@example.com" }],
    snowflake: { TABLE: "VAULT.CANDIDATE_HUB", BULLHORN_CANDIDATE_ID: "10002", EMAIL: "jobs@example.com" },
  },
  {
    id: "sync-lakeside",
    object: "Facilities",
    name: "Lakeside Regional Medical Center",
    email: "",
    bullhornId: "22018",
    status: "Ready",
    reason: "",
    hubspotStatus: "In HubSpot",
    demoSample: false,
    linked: [{ label: "Jobs", detail: "44110 · ICU RN — Nights" }],
    payload: [
      { label: "Bullhorn client corporation ID", internalName: "bullhorn_client_corporation_id", value: "22018" },
      { label: "Record ID Bullhorn", internalName: "record_id_bullhorn", value: "22018" },
      { label: "Company name", internalName: "name", value: "Lakeside Regional Medical Center" },
    ],
    snowflake: { TABLE: "VAULT.ENTITY_HUB", BULLHORN_CLIENT_CORPORATION_ID: "22018" },
  },
  {
    id: "sync-job-icu",
    object: "Jobs",
    name: "ICU RN — Nights",
    email: "",
    bullhornId: "44110",
    status: "Blocked",
    reason: "Rejected by HubSpot",
    hubspotStatus: "Rejected by HubSpot",
    demoSample: false,
    linked: [{ label: "Facilities", detail: "22018 · Lakeside Regional Medical Center" }],
    payload: [
      { label: "Bullhorn job order ID", internalName: "bullhorn_job_order_id", value: "44110" },
      { label: "Job ID", internalName: "job_id", value: "44110" },
    ],
    snowflake: { TABLE: "VAULT.JOB_HUB", BULLHORN_JOB_ORDER_ID: "44110" },
  },
  {
    id: "sync-quick-apply",
    object: "Submissions",
    name: "Quick apply — New Lead",
    email: "",
    bullhornId: "55001",
    status: "Excluded",
    reason: "New Lead on DO NOT USE - QUICK APPLY APPS",
    hubspotStatus: "Excluded",
    demoSample: false,
    linked: [{ label: "Candidates", detail: "Rolled up on the contact as fms_application_count" }],
    payload: [{ label: "Bullhorn submission ID", internalName: "bullhorn_submission_id", value: "55001" }],
    snowflake: { TABLE: "VAULT.SUBMISSION_HUB", STATUS: "New Lead", JOB: "DO NOT USE - QUICK APPLY APPS" },
  },
  {
    id: "sync-sub-icu",
    object: "Submissions",
    name: "Riley Chen · ICU RN — Nights",
    email: "riley.chen.uat@example.com",
    bullhornId: "55088",
    status: "Ready",
    reason: "",
    hubspotStatus: "Not in HubSpot yet",
    demoSample: true,
    linked: [
      { label: "Candidates", detail: "88421 · Riley Chen" },
      { label: "Jobs", detail: "44110 · ICU RN — Nights" },
    ],
    payload: [
      { label: "Bullhorn submission ID", internalName: "bullhorn_submission_id", value: "55088" },
      { label: "Submission ID", internalName: "submission_id", value: "55088" },
      { label: "Web response", internalName: "date_web_response", value: "2026-12-02T15:14:00Z" },
      { label: "Submitted", internalName: "fms_submitted_at", value: "2026-12-02T15:40:00Z" },
      { label: "Last status change", internalName: "fms_last_status_change_at", value: "2026-12-02T15:40:00Z" },
    ],
    snowflake: { TABLE: "VAULT.SUBMISSION_HUB", BULLHORN_SUBMISSION_ID: "55088" },
  },
  {
    id: "sync-place-avery",
    object: "Placements",
    name: "Avery Brooks · Med-Surg RN — Days",
    email: "avery.brooks.uat@example.com",
    bullhornId: "PL-3091",
    status: "Ready",
    reason: "",
    hubspotStatus: "In HubSpot",
    demoSample: false,
    linked: [
      { label: "Candidates", detail: "77104 · Avery Brooks" },
      { label: "Facilities", detail: "22044 · Northbridge Community Hospital" },
    ],
    payload: [
      { label: "Placement ID", internalName: "placement_id", value: "PL-3091" },
      { label: "Bill rate", internalName: "bill_rate", value: "92.00" },
      { label: "Pay rate", internalName: "pay_rate", value: "62.00" },
    ],
    snowflake: { TABLE: "VAULT.PLACEMENT_HUB", PLACEMENT_ID: "PL-3091", BILL_RATE: "92.00", PAY_RATE: "62.00" },
  },
  {
    id: "sync-app-job",
    object: "Applications",
    name: "APP-JOB-DEC2",
    email: "riley.chen.uat@example.com",
    bullhornId: "APP-JOB-DEC2",
    status: "Ready",
    reason: "",
    hubspotStatus: "Not in HubSpot yet",
    demoSample: true,
    linked: [
      { label: "Candidates", detail: "BULLHORN_CANDIDATE_ID 88421" },
      { label: "Jobs", detail: "BULLHORN_POSITION_ID 44110" },
    ],
    payload: [
      { label: "Application UID", internalName: "application_uid", value: "APP-JOB-DEC2" },
      { label: "Source", internalName: "source", value: "Job modal" },
      { label: "UTM campaign", internalName: "utm_campaign", value: "dec2-job" },
      { label: "Page URL", internalName: "page_url", value: "https://fusionmedstaff.com/jobs/icu-rn-nights" },
    ],
    snowflake: { TABLE: "VAULT.JOB_APPLICATION_HUB", APPLICATION_UID: "APP-JOB-DEC2", SOURCE: "Job modal" },
  },
];

export const SNOWFLAKE_TABLES = [
  { table: "VAULT.CANDIDATE_HUB", rows: "2", lastFullLoad: "02:04 UTC", lastRun: "02:20 UTC", rebuilt: "02:03 CT", watermark: "02:01 UTC" },
  { table: "VAULT.ENTITY_HUB", rows: "1", lastFullLoad: "02:04 UTC", lastRun: "02:20 UTC", rebuilt: "02:03 CT", watermark: "02:01 UTC" },
  { table: "VAULT.JOB_HUB", rows: "1", lastFullLoad: "02:04 UTC", lastRun: "02:20 UTC", rebuilt: "02:04 CT", watermark: "02:02 UTC" },
  { table: "VAULT.SUBMISSION_HUB", rows: "2", lastFullLoad: "02:05 UTC", lastRun: "02:21 UTC", rebuilt: "02:05 CT", watermark: "02:04 UTC" },
  { table: "VAULT.PLACEMENT_HUB", rows: "1", lastFullLoad: "02:05 UTC", lastRun: "02:21 UTC", rebuilt: "02:05 CT", watermark: "02:04 UTC" },
  { table: "VAULT.JOB_APPLICATION_HUB", rows: "1", lastFullLoad: "02:05 UTC", lastRun: "02:21 UTC", rebuilt: "02:05 CT", watermark: "02:04 UTC" },
];

export const SYNC_RUNS = [
  { id: "run-1", stage: "ingest", status: "success", started: "02:20 UTC", took: "48s", trigger: "schedule" },
  { id: "run-2", stage: "prepare", status: "success", started: "02:21 UTC", took: "22s", trigger: "schedule" },
  { id: "run-3", stage: "push", status: "dry_run", started: "02:21 UTC", took: "6s", trigger: "schedule" },
  { id: "run-4", stage: "push", status: "error", started: "01:21 UTC", took: "9s", trigger: "manual" },
];

export const SYNC_LOGS = [
  { id: "log-1", level: "info", stage: "ingest", message: "Loaded VAULT.CANDIDATE_HUB. No new rows after the hourly Snowflake rebuild." },
  { id: "log-2", level: "dry_run", stage: "push", message: "Preview only. DRY_RUN is on, so nothing was sent to HubSpot." },
  { id: "log-3", level: "error", stage: "push", message: "HubSpot rejected Jobs 44110. Record stays Blocked." },
  { id: "log-4", level: "warn", stage: "prepare", message: "Excluded quick-apply New Lead rows from Submissions and rolled the count onto the contact." },
];

export function syncCounts(object?: SyncObjectName) {
  const rows = object ? SYNC_RECORDS.filter((row) => row.object === object) : SYNC_RECORDS;
  return {
    ready: rows.filter((row) => row.status === "Ready").length,
    blocked: rows.filter((row) => row.status === "Blocked").length,
    excluded: rows.filter((row) => row.status === "Excluded").length,
    inHubspot: rows.filter((row) => row.hubspotStatus === "In HubSpot").length,
    rejected: rows.filter((row) => row.hubspotStatus === "Rejected by HubSpot").length,
  };
}
