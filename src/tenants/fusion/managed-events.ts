/** Synthetic Event Management catalog for the Fusion training shell. Names and emails are fixtures. */

export type ManagedEventFolder = "custom" | "app" | "autocapture";

export type ManagedEventProperty = {
  name: string;
  internal: string;
  type: "String" | "Boolean" | "Number";
  description: string;
};

export type ManagedOccurrence = {
  id: string;
  contactId: string | null;
  label: string;
  when: string;
  pageUrl: string;
  country: string;
  region: string;
};

export type ManagedEvent = {
  id: string;
  name: string;
  folder: ManagedEventFolder;
  setup: "Custom JavaScript" | "Webhook" | "Microsoft Clarity";
  setupNote?: string;
  primaryObject: "Contacts";
  propertyCount: number;
  customCount: number | null;
  usedIn: string;
  lastUpdated: string;
  lastUpdatedBy: string;
  lastOccurrence: string;
  internalName: string;
  description: string;
  created: string;
  properties: ManagedEventProperty[];
  occurrences: ManagedOccurrence[];
};

const WEB = "Fusion Web Team";
const OPS = "Marketing Ops";

const SKILLS_URL = "https://www.fusionmedstaff.com/skills-checklist/icu";
const APPLY_URL = "https://www.fusionmedstaff.com/jobs/icu-rn-nights";

const CUSTOM_PROPS: ManagedEventProperty[] = [
  { name: "division", internal: "division", type: "String", description: "" },
  { name: "logged_in", internal: "logged_in", type: "Boolean", description: "" },
  { name: "stage", internal: "stage", type: "String", description: "" },
  { name: "session_utm_source", internal: "session_utm_source", type: "String", description: "" },
  { name: "page_url", internal: "page_url", type: "String", description: "" },
];

function occurrence(
  id: string,
  contactId: string | null,
  label: string,
  when: string,
  pageUrl: string,
  region: string,
): ManagedOccurrence {
  return { id, contactId, label, when, pageUrl, country: "United States", region };
}

export const FUSION_MANAGED_EVENTS: ManagedEvent[] = [
  {
    id: "profile-document-uploaded",
    name: "Profile Document Uploaded",
    folder: "custom",
    setup: "Custom JavaScript",
    primaryObject: "Contacts",
    propertyCount: 45,
    customCount: 11,
    usedIn: "--",
    lastUpdated: "Nov 24, 2026",
    lastUpdatedBy: WEB,
    lastOccurrence: "Dec 2, 2026 at 12:37 PM",
    internalName: "pe2305717_profile_document_uploaded",
    description: "Fires when a candidate uploads a document on their profile.",
    created: "Nov 24, 2026",
    properties: CUSTOM_PROPS,
    occurrences: [
      occurrence("doc-1", "cand-riley", "riley.chen@example.com", "Dec 2, 2026 12:37 PM", "https://www.fusionmedstaff.com/profile/documents", "Nebraska"),
    ],
  },
  {
    id: "skills-checklist",
    name: "Skills Checklist",
    folder: "custom",
    setup: "Custom JavaScript",
    primaryObject: "Contacts",
    propertyCount: 45,
    customCount: 11,
    usedIn: "--",
    lastUpdated: "Nov 24, 2026",
    lastUpdatedBy: WEB,
    lastOccurrence: "Dec 2, 2026 at 12:36 PM",
    internalName: "pe2305717_skills_checklist",
    description:
      "Fires when a visitor starts a skills checklist on /skills-checklist/{specialty}/ and when they submit it. stage tells the two moments apart.",
    created: "Nov 2, 2026",
    properties: CUSTOM_PROPS,
    occurrences: [
      occurrence("sk-1", null, "Unknown Contact", "Dec 2, 2026 12:54 PM", SKILLS_URL, "North Carolina"),
      occurrence("sk-2", "cand-riley", "riley.chen@example.com", "Dec 2, 2026 12:53 PM", SKILLS_URL, "Texas"),
      occurrence("sk-3", "cand-jordan", "jordan.alvarez@example.com", "Dec 2, 2026 12:45 PM", SKILLS_URL, "Georgia"),
      occurrence("sk-4", null, "Unknown Contact", "Dec 2, 2026 12:44 PM", SKILLS_URL, "New York"),
      occurrence("sk-5", "cand-riley", "riley.chen@example.com", "Dec 2, 2026 12:36 PM", SKILLS_URL, "Texas"),
      occurrence("sk-6", "cand-morgan", "morgan.patel@example.com", "Dec 2, 2026 12:34 PM", SKILLS_URL, "Iowa"),
      occurrence("sk-7", "cand-morgan", "morgan.patel@example.com", "Dec 2, 2026 12:30 PM", SKILLS_URL, "Iowa"),
      occurrence("sk-8", "cand-jordan", "jordan.alvarez@example.com", "Dec 2, 2026 12:29 PM", SKILLS_URL, "South Carolina"),
    ],
  },
  {
    id: "form-submitted",
    name: "Form Submitted",
    folder: "custom",
    setup: "Custom JavaScript",
    primaryObject: "Contacts",
    propertyCount: 47,
    customCount: 13,
    usedIn: "--",
    lastUpdated: "Nov 24, 2026",
    lastUpdatedBy: WEB,
    lastOccurrence: "Nov 28, 2026 at 10:56 AM",
    internalName: "pe2305717_form_submitted",
    description: "Fires when a marketing form on the careers site is submitted.",
    created: "Nov 18, 2026",
    properties: CUSTOM_PROPS,
    occurrences: [
      occurrence("fm-1", "cand-jordan", "jordan.alvarez@example.com", "Nov 28, 2026 10:56 AM", "https://www.fusionmedstaff.com/contact", "Georgia"),
    ],
  },
  {
    id: "candidate-application-submitted",
    name: "Candidate Application Submitted",
    folder: "custom",
    setup: "Custom JavaScript",
    primaryObject: "Contacts",
    propertyCount: 46,
    customCount: 12,
    usedIn: "--",
    lastUpdated: "Nov 24, 2026",
    lastUpdatedBy: WEB,
    lastOccurrence: "Dec 2, 2026 at 12:25 PM",
    internalName: "pe2305717_candidate_application_submitted",
    description: "Fires when a visitor submits a job application from the open form or the job modal.",
    created: "Nov 2, 2026",
    properties: CUSTOM_PROPS,
    occurrences: [
      occurrence("sub-1", "cand-riley", "riley.chen@example.com", "Dec 2, 2026 12:25 PM", APPLY_URL, "Texas"),
      occurrence("sub-2", "cand-morgan", "morgan.patel@example.com", "Dec 2, 2026 11:14 AM", APPLY_URL, "Iowa"),
      occurrence("sub-3", null, "Unknown Contact", "Dec 2, 2026 10:02 AM", "https://www.fusionmedstaff.com/apply", "Ohio"),
    ],
  },
  {
    id: "candidate-application-started",
    name: "Candidate Application Started",
    folder: "custom",
    setup: "Custom JavaScript",
    primaryObject: "Contacts",
    propertyCount: 46,
    customCount: 12,
    usedIn: "--",
    lastUpdated: "Nov 24, 2026",
    lastUpdatedBy: WEB,
    lastOccurrence: "Dec 2, 2026 at 12:38 PM",
    internalName: "pe2305717_candidate_application_started",
    description: "Fires when a visitor types in the first field of an application form.",
    created: "Nov 2, 2026",
    properties: CUSTOM_PROPS,
    occurrences: [
      occurrence("st-1", "cand-riley", "riley.chen@example.com", "Dec 2, 2026 12:38 PM", APPLY_URL, "Texas"),
    ],
  },
  {
    id: "applications-aild",
    name: "Applications (AILD)",
    folder: "app",
    setup: "Webhook",
    setupNote: "120 errors",
    primaryObject: "Contacts",
    propertyCount: 49,
    customCount: 49,
    usedIn: "1 report",
    lastUpdated: "Nov 20, 2026",
    lastUpdatedBy: OPS,
    lastOccurrence: "Dec 2, 2026 at 12:38 PM",
    internalName: "pe2305717_applications_aild",
    description: "Webhook intake for application events sent by the careers site.",
    created: "Nov 20, 2026",
    properties: CUSTOM_PROPS,
    occurrences: [
      occurrence("ai-1", "cand-jordan", "jordan.alvarez@example.com", "Dec 2, 2026 12:38 PM", APPLY_URL, "Georgia"),
    ],
  },
  {
    id: "recording",
    name: "Recording",
    folder: "app",
    setup: "Microsoft Clarity",
    primaryObject: "Contacts",
    propertyCount: 7,
    customCount: null,
    usedIn: "--",
    lastUpdated: "Nov 19, 2026",
    lastUpdatedBy: OPS,
    lastOccurrence: "Dec 2, 2026 at 12:38 PM",
    internalName: "pe2305717_recording",
    description: "Session recording event supplied by Microsoft Clarity.",
    created: "Nov 19, 2026",
    properties: [{ name: "page_url", internal: "page_url", type: "String", description: "" }],
    occurrences: [
      occurrence("rec-1", null, "Unknown Contact", "Dec 2, 2026 12:38 PM", "https://www.fusionmedstaff.com/", "Nebraska"),
    ],
  },
  {
    id: "smart-events",
    name: "Smart events",
    folder: "app",
    setup: "Microsoft Clarity",
    primaryObject: "Contacts",
    propertyCount: 7,
    customCount: null,
    usedIn: "1 lead score",
    lastUpdated: "Nov 19, 2026",
    lastUpdatedBy: OPS,
    lastOccurrence: "Dec 2, 2026 at 12:35 PM",
    internalName: "pe2305717_smart_events",
    description: "Smart event supplied by Microsoft Clarity.",
    created: "Nov 19, 2026",
    properties: [{ name: "page_url", internal: "page_url", type: "String", description: "" }],
    occurrences: [
      occurrence("sm-1", "cand-morgan", "morgan.patel@example.com", "Dec 2, 2026 12:35 PM", "https://www.fusionmedstaff.com/", "Iowa"),
    ],
  },
  {
    id: "account-creation",
    name: "Account Creation",
    folder: "custom",
    setup: "Custom JavaScript",
    primaryObject: "Contacts",
    propertyCount: 46,
    customCount: 12,
    usedIn: "--",
    lastUpdated: "Nov 17, 2026",
    lastUpdatedBy: WEB,
    lastOccurrence: "Dec 2, 2026 at 12:35 PM",
    internalName: "pe2305717_account_creation",
    description: "Fires when a visitor creates a candidate account.",
    created: "Nov 17, 2026",
    properties: CUSTOM_PROPS,
    occurrences: [
      occurrence("ac-1", "cand-jordan", "jordan.alvarez@example.com", "Dec 2, 2026 12:35 PM", "https://www.fusionmedstaff.com/signup", "Georgia"),
    ],
  },
];

export function managedEventById(id: string): ManagedEvent | undefined {
  return FUSION_MANAGED_EVENTS.find((event) => event.id === id);
}

export function trackingSnippet(internalName: string): string {
  const guard = internalName.replace(/[^a-z0-9_]/gi, "");
  return `(function () {
  if (window.__fms${guard}Listener) { return; }
  window.__fms${guard}Listener = true;
  var EVENT_NAME = '${internalName}';

  function utm(k) {
    try { return sessionStorage.getItem('utm_' + k); } catch (e) { return null; }
  }

  function storeUtms() {
    try {
      var qs = new URLSearchParams(window.location.search);
      ['source', 'medium', 'campaign', 'term', 'content'].forEach(function (k) {
        var v = qs.get('utm_' + k);
        if (v) { sessionStorage.setItem('utm_' + k, v); }
      });
    } catch (e) { return; }
  }

  function baseProps() {
    return {
      platform: 'web',
      logged_in: (window.Clerk && window.Clerk.user) ? 'true' : 'false',
      session_utm_source: utm('source'),
      page_url: window.location.href,
      event: EVENT_NAME
    };
  }

  storeUtms();
  return baseProps();
})();`;
}
