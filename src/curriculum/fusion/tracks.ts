import type { TrainingTrackMeta } from "@/tenants/types";

const RECRUITER_DOS = [
  "Open the contact before you talk about an application, and read the Bullhorn ID, specialty, and recruiter.",
  "Filter the activity timeline to Custom Behavioral Events before you decide whether a start or submit landed.",
  "Leave an Active event definition Active. Inspect properties; do not rename an event that reporting already uses.",
];

const RECRUITER_DONTS = [
  "Do not create a second contact when bullhorn_candidate_id already matches a record.",
  "Do not edit custom behavioral event properties during a live reporting period.",
  "Do not treat the training sandbox as production portal 2305717.",
];

const SYNC_DOS = [
  "Check Live versus Dry run before you press a push button.",
  "Read why a row is Blocked or Excluded before you retry it.",
  "Use Preview, then Push sample, before Push all.",
];

const SYNC_DONTS = [
  "Do not expect a faster middleware run to find new Snowflake rows. Fusion refreshes Snowflake about once an hour.",
  "Do not push Excluded quick-apply rows into Submissions. Those counts stay on the contact.",
  "Do not change HubSpot property definitions from HubSpot setup Apply unless you mean to create missing fields only.",
];

export const FUSION_TRACKS: TrainingTrackMeta[] = [
  {
    id: "fusion-hubspot-crm",
    tenantSlug: "fusion",
    category: "core",
    title: "HubSpot CRM and custom behavioral events",
    subtitle: "Fusion recruiting records",
    division: "Recruiting",
    summary:
      "Work Contacts, Companies, Jobs, Job Applications, Submissions, and Placements, then read custom behavioral events on the timeline and in Data Management.",
    roleFilterTags: ["Recruiter"],
    modules: [
      {
        id: "fusion-crm-records",
        code: "FUS-1",
        title: "Navigating Fusion HubSpot records",
        summary:
          "Find a candidate, open the facility and job, then read the job application, submission stage timestamps, and placement rates.",
        objective: "Move through Fusion's CRM objects and read the Bullhorn and staffing properties on each record.",
        minutes: 8,
        roleTags: ["Recruiter"],
        defaultPersonaId: "recruiter",
        takeaways: [
          "Contacts are candidates. bullhorn_candidate_id is the upsert key, with specialty, recruiter, recent note, and application rollups.",
          "Companies are facilities, keyed by bullhorn_client_corporation_id.",
          "Jobs, Job Applications, Submissions, and Placements are custom objects. Submissions carry stage timestamps. Placements show bill_rate and pay_rate.",
        ],
        dos: RECRUITER_DOS,
        donts: RECRUITER_DONTS,
      },
      {
        id: "fusion-timeline-events",
        code: "FUS-2",
        title: "Custom behavioral events on the timeline",
        summary: "Filter a contact timeline to Custom Behavioral Events and read Application Start, Application Submitted, and the conversion click.",
        objective: "Confirm event name, page URL, UTM values, and session source on the contact and the job application.",
        minutes: 6,
        roleTags: ["Recruiter"],
        defaultPersonaId: "recruiter",
        takeaways: [
          "Custom behavioral events sit on the contact activity timeline.",
          "Application Submitted on the job modal carries utm_source, utm_medium, utm_campaign, session source, and page URL.",
          "The same event is associated to the Job Application record.",
        ],
        dos: RECRUITER_DOS,
        donts: RECRUITER_DONTS,
      },
      {
        id: "fusion-event-definitions",
        code: "FUS-3",
        title: "Custom Behavioral Event definitions",
        summary: "Open Data Management > Custom Behavioral Events, inspect a definition, and confirm it is Active without changing it.",
        objective: "Read trigger type, tracked behavior, properties, and status on an existing event definition.",
        minutes: 5,
        roleTags: ["Recruiter"],
        defaultPersonaId: "recruiter",
        takeaways: [
          "Definitions live under Data Management > Custom Behavioral Events.",
          "Each definition shows event name, internal name, trigger type, completions, and object Contact.",
          "Properties such as utm_campaign stay on the definition. Leave Active events Active.",
        ],
        dos: RECRUITER_DOS,
        donts: RECRUITER_DONTS,
      },
    ],
  },
  {
    id: "fusion-sync-dashboard",
    tenantSlug: "fusion",
    category: "sync",
    title: "Snowflake to HubSpot sync dashboard",
    subtitle: "Fusion · Snowflake → HubSpot",
    division: "Data sync",
    summary:
      "Operate the sync dashboard: mode and hourly cadence, pipeline actions, staged records, data quality, mapping, and runs.",
    roleFilterTags: ["Sync operator"],
    modules: [
      {
        id: "fusion-sync-operate",
        code: "SYN-1",
        title: "Dashboard mode, cadence, and pipeline",
        summary: "Read Live versus Dry run and the hourly Snowflake cadence, then run the pipeline actions in order.",
        objective: "Use Dashboard to load Snowflake, build payloads, preview, and push a sample.",
        minutes: 7,
        roleTags: ["Sync operator"],
        defaultPersonaId: "sync-operator",
        takeaways: [
          "The header is Fusion · Snowflake → HubSpot. Dry run is the default when no HubSpot token is set.",
          "Snowflake rebuilds about once an hour. A faster middleware run does not create new rows.",
          "Pipeline order is Load from Snowflake, Build HubSpot payloads, then Preview or Push sample. Push all sends every Ready row.",
        ],
        dos: SYNC_DOS,
        donts: SYNC_DONTS,
      },
      {
        id: "fusion-sync-records",
        code: "SYN-2",
        title: "Staged records and the record drawer",
        summary: "Filter staged records and open the slide-over drawer: Linked records, HubSpot payload, and Snowflake row.",
        objective: "Find a candidate row and read why it is Ready, Blocked, or Excluded.",
        minutes: 6,
        roleTags: ["Sync operator"],
        defaultPersonaId: "sync-operator",
        takeaways: [
          "Object pills are Candidates, Facilities, Jobs, Submissions, Placements, and Applications.",
          "Status pills are All, Ready, Blocked, Excluded, HubSpot errors, and Demo sample only.",
          "The drawer shows the Bullhorn ID, HubSpot status, linked journey, payload properties, and the Snowflake row.",
        ],
        dos: SYNC_DOS,
        donts: SYNC_DONTS,
      },
      {
        id: "fusion-sync-quality",
        code: "SYN-3",
        title: "Data quality, mapping, and runs",
        summary: "Triage Blocked and Rejected rows, read the property mapping, and filter run logs.",
        objective: "Use Data quality, Mapping, and Runs & logs without changing production field definitions.",
        minutes: 6,
        roleTags: ["Sync operator"],
        defaultPersonaId: "sync-operator",
        takeaways: [
          "Quick-apply New Lead rows on DO NOT USE - QUICK APPLY APPS are excluded from Submissions and rolled up on the contact.",
          "Emails shared by more than 20 candidates are treated as placeholders.",
          "Mapping is keyed on Bullhorn IDs. Runs & logs shows stage, status, and per-record messages.",
        ],
        dos: SYNC_DOS,
        donts: SYNC_DONTS,
      },
    ],
  },
];
