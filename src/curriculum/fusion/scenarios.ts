import { flag, has, type TrainingScript, type TrainingStep } from "@/curriculum/types";
import type { TrainingModuleMeta, TrainingTrackMeta } from "@/tenants/types";

/**
 * Production custom-event UAT for Fusion Medical Staffing.
 * Tester text is the sign-off set: setup, steps, expected result, and sign-off.
 * Portal API errors, correlation ids, scope names, and the failed event-definition read are omitted.
 */

const SIGN_OFF_PASS = "☐ Pass ☐ Fail — Name ________ — Date ________ — Notes ________";
const SIGN_OFF_CONFIRM = "☐ Confirmed ☐ Not confirmed — Name ________ — Date ________ — Notes ________";

const SHARED_SETUP = [
  "Fusion Medical Staffing · HubSpot production portal 2305717 · for use 2–4 Dec 2026 (America/Chicago).",
  "Use production HubSpot (portal 2305717), not the sandbox. Site: fusionmedstaff.com. Do not change the forms.",
  "Use one browser with normal tracking (no ad blocker or script blocker). These events are captured in the browser and should show within a few minutes. They do not wait on the Snowflake sync.",
  "Use one test email your team controls, and that is not a real candidate. Use it on every scenario so the events land on one contact.",
  "Before each action, note the time (America/Chicago), the page, and the surface (open form or job modal).",
  "Where to look: find that contact in production HubSpot and open the activity timeline. For a submit, also open the associated Application record when one is present.",
  "If open testing already covered a scenario, you may sign it off from that run. Record the contact and the time.",
  "If HubSpot shows a different label, write that label in the notes. If no event appears after one retry in a normal browser, mark Fail.",
];

const SHARED_DOS = [
  "Use production HubSpot (portal 2305717), not the sandbox. Site: fusionmedstaff.com.",
  "Use one browser with normal tracking (no ad blocker or script blocker).",
  "Use one test email your team controls, and that is not a real candidate. Use it on every scenario so the events land on one contact.",
  "Before each action, note the time (America/Chicago), the page, and the surface (open form or job modal).",
];

const SHARED_DONTS = ["Do not change the forms."];

type Scenario = {
  id: string;
  code: string;
  title: string;
  minutes: number;
  summary: string;
  objective: string;
  setup: string[];
  steps: string[];
  expected: string;
  signOff: string;
  donts?: string[];
};

const SCENARIOS: Scenario[] = [
  {
    id: "snowflake-sync-limitation",
    code: "UAT-1",
    title: "Snowflake sync limitation confirmation",
    minutes: 5,
    summary:
      "Confirm Snowflake sync into HubSpot is hourly, not 15–30 minutes. HubSpot can poll faster. Fusion controls the Snowflake side.",
    objective:
      "Confirm the hourly Snowflake limitation: the 15–30 minute cadence is not running, HubSpot can poll faster, and a faster cadence is a Fusion change in Snowflake.",
    setup: [
      "No site work. The project owner can sign this while the event tests run.",
      "This is a confirmation, not a timed sync test. The hourly cadence was stated on the Dec 1 call (Ezra, via Zach). It was not read from HubSpot.",
    ],
    steps: [
      "Read the statement in Expected.",
      "Confirm it with the people who own Snowflake, or mark Fail and say what you believe the cadence is.",
    ],
    expected:
      "Confirm all of the following: Snowflake sync into HubSpot is hourly. The 15–30 minute cadence is not what is running. HubSpot can poll faster. Fusion controls the Snowflake side, so a faster cadence is a Fusion change in Snowflake.",
    signOff: SIGN_OFF_CONFIRM,
  },
  {
    id: "application-start-open-form",
    code: "UAT-2",
    title: "Application start — open application form",
    minutes: 10,
    summary:
      "Open the general application form, type in the first field, and stop before submit. Confirm an Application Start event for that time and page.",
    objective: "An Application Start event for that time and page, on the test contact. Do not submit.",
    setup: [
      "Proposal behavior. Portal label was not read. Do not submit during this scenario.",
      "Open the general application form (not a specific job).",
    ],
    steps: [
      "Note the time and the page URL.",
      "Open the form and type in the first field.",
      "Stop before submit.",
      "In HubSpot, open the test contact’s activity timeline.",
    ],
    expected: "An Application Start event for that time and page, on the test contact.",
    signOff: SIGN_OFF_PASS,
    donts: ["Do not submit during this scenario."],
  },
  {
    id: "application-start-job-modal",
    code: "UAT-3",
    title: "Application start — job-specific application modal",
    minutes: 10,
    summary:
      "Open a live job’s application modal, type in the first field, and stop before submit. Confirm an Application Start event on that job page.",
    objective: "An Application Start event for that time and job page, on the test contact. Do not submit.",
    setup: [
      "Proposal behavior. Portal label was not read. Do not submit during this scenario.",
      "Open any live job that uses the application modal.",
    ],
    steps: [
      "Note the time, the job title, and the page URL.",
      "Open the modal and type in the first field.",
      "Stop before submit.",
      "In HubSpot, open the test contact’s activity timeline.",
    ],
    expected:
      "An Application Start event for that time and job page, on the test contact. You can tell it from the open-form start by the page.",
    signOff: SIGN_OFF_PASS,
    donts: ["Do not submit during this scenario."],
  },
  {
    id: "application-submitted-open-form",
    code: "UAT-4",
    title: "Application submitted — open form",
    minutes: 15,
    summary:
      "Submit the general application form with utm_source=uat, utm_medium=test, and utm_campaign=dec2-open. Confirm Application Submitted, a session source, and the same attribution on the contact and Application record.",
    objective:
      "An Application Submitted event shows uat / test / dec2-open and a session source, on the contact and the Application record.",
    setup: [
      "Proposal behavior, including UTM and session source written to the contact and the associated Application record. Portal property names were not read. Check the values you put on the link, not a fixed internal name.",
      "Open the general application form with this query string on the URL: utm_source=uat&utm_medium=test&utm_campaign=dec2-open",
    ],
    steps: [
      "Note the time.",
      "Complete the form with the test email and submit it.",
      "Leave the form and the intake path as they are. Do not change them to force a result.",
      "In HubSpot, open the test contact’s timeline and any associated Application record.",
    ],
    expected:
      "Within a few minutes, an Application Submitted event for that time and page. The event shows uat / test / dec2-open and a session source. The same attribution is on the contact for this submission and on the Application record. On a contact that already existed, this submission still carries those UTM values. The form finishes the way it does today.",
    signOff: SIGN_OFF_PASS,
  },
  {
    id: "application-submitted-job-modal",
    code: "UAT-5",
    title: "Application submitted — job modal",
    minutes: 15,
    summary:
      "Submit a live job’s application modal with utm_source=uat, utm_medium=test, and utm_campaign=dec2-job. Confirm Application Submitted and the same attribution on the contact and Application record.",
    objective:
      "An Application Submitted event shows uat / test / dec2-job and a session source, on the contact and the Application record.",
    setup: [
      "Proposal behavior, including UTM and session source written to the contact and the associated Application record. Portal property names were not read. Check the values you put on the link, not a fixed internal name.",
      "Open a live job’s application modal with this query string: utm_source=uat&utm_medium=test&utm_campaign=dec2-job",
    ],
    steps: [
      "Note the time, the job title, and the page URL.",
      "Complete the modal with the test email and submit it.",
      "In HubSpot, open the test contact’s timeline and any associated Application record.",
    ],
    expected:
      "Within a few minutes, an Application Submitted event for that time and job page. The event shows uat / test / dec2-job and a session source. The same attribution is on the contact for this submission and on the Application record. The modal still submits the way it does today.",
    signOff: SIGN_OFF_PASS,
  },
  {
    id: "key-conversion-click-open-form",
    code: "UAT-6",
    title: "Key conversion click — open form",
    minutes: 10,
    summary:
      "Click the main control that opens or starts the general application, once. Confirm a key-conversion click event for that time and page.",
    objective:
      "A key-conversion click event for that time and page. If the only event from that click is Application Start, mark Fail.",
    setup: [
      "Proposal behavior. The proposal does not name the control. Use the main control that starts an application on that surface. Portal label was not read.",
      "General application form.",
    ],
    steps: [
      "Note the time and the page URL.",
      "Click the main control that opens or starts the application, once.",
      "In HubSpot, open the test contact’s activity timeline.",
    ],
    expected:
      "A key-conversion click event for that time and page. If the only event from that click is Application Start, mark Fail and write the event name you saw.",
    signOff: SIGN_OFF_PASS,
  },
  {
    id: "key-conversion-click-job-modal",
    code: "UAT-7",
    title: "Key conversion click — job modal",
    minutes: 10,
    summary:
      "Click the main control that opens the job application modal, once. Confirm a key-conversion click event for that time and job page.",
    objective:
      "A key-conversion click event for that time and job page. If the only event from that click is Application Start, mark Fail.",
    setup: [
      "Proposal behavior. The proposal does not name the control. Use the main control that starts an application on that surface. Portal label was not read.",
      "A live job page that opens the application modal.",
    ],
    steps: [
      "Note the time, the job title, and the page URL.",
      "Click the main control that opens the application modal, once.",
      "In HubSpot, open the test contact’s activity timeline.",
    ],
    expected:
      "A key-conversion click event for that time and job page. If the only event from that click is Application Start, mark Fail and write the event name you saw.",
    signOff: SIGN_OFF_PASS,
  },
  {
    id: "reconcile-application-events",
    code: "UAT-8",
    title: "Reconcile existing Application Start and Application Submitted",
    minutes: 10,
    summary:
      "After the open-form start and submit, reconcile existing and new Application Start and Application Submitted events on the same test contact.",
    objective:
      "One consistent story for the open-form run. The events agree on contact, page, and time, and this application would not be reported twice.",
    setup: [
      "The proposal says these events are already in the portal and should be reconciled so reporting stays consistent. That claim was not confirmed by the API. Do this after the open-form start and submit.",
      "Use the same test contact as the open-form scenarios.",
    ],
    steps: [
      "On that contact, list every Application Start and Application Submitted event from this run (existing and new).",
      "Compare contact, page, and time.",
    ],
    expected:
      "One consistent story for the open-form run. The events agree on contact, page, and time. This application would not be reported twice under disagreeing sources. A single matching pair is a Pass. No event at all is a Fail.",
    signOff: SIGN_OFF_PASS,
  },
];

const RECORD_PATH: Record<string, string> = {
  "snowflake-sync-limitation": "/candidates/cand-riley",
  "application-start-open-form": "/applications/app-open-start",
  "application-start-job-modal": "/applications/app-job-start",
  "application-submitted-open-form": "/submissions/sub-dec2-open",
  "application-submitted-job-modal": "/submissions/sub-dec2-job",
  "key-conversion-click-open-form": "/applications/app-open-click",
  "key-conversion-click-job-modal": "/applications/app-job-click",
  "reconcile-application-events": "/candidates/cand-riley",
};

function acknowledge(moduleId: string, id: string, title: string, hint: string, recordPath: string): TrainingStep {
  const key = `fusion.${moduleId}.${id}`;
  return {
    id,
    title,
    hint,
    path: () => recordPath,
    tourTarget: "training-step",
    done: (c) => has(c, key),
    script: () => [flag(key)],
  };
}

function scriptForScenario(scenario: Scenario): TrainingScript {
  const recordPath = RECORD_PATH[scenario.id] ?? "/candidates";
  const steps: TrainingStep[] = [
    acknowledge(scenario.id, "setup", "Setup", [...SHARED_SETUP, ...scenario.setup].join("\n"), recordPath),
    ...scenario.steps.map((text, index) => acknowledge(scenario.id, `step-${index + 1}`, text, text, recordPath)),
    acknowledge(scenario.id, "expected", "Expected result", scenario.expected, recordPath),
    acknowledge(scenario.id, "signoff", "Sign-off", scenario.signOff, recordPath),
  ];
  return { moduleId: scenario.id, steps };
}

function moduleForScenario(scenario: Scenario): TrainingModuleMeta {
  return {
    id: scenario.id,
    code: scenario.code,
    title: scenario.title,
    summary: scenario.summary,
    objective: scenario.objective,
    minutes: scenario.minutes,
    roleTags: ["UAT"],
    defaultPersonaId: "uat-tester",
    takeaways: [scenario.expected],
    dos: SHARED_DOS,
    donts: [...SHARED_DONTS, ...(scenario.donts ?? [])],
  };
}

export const FUSION_TRACK_ID = "fusion-custom-events-uat";

export const FUSION_TRACKS: TrainingTrackMeta[] = [
  {
    id: FUSION_TRACK_ID,
    tenantSlug: "fusion",
    category: "core",
    title: "Fusion Custom Events: Production UAT",
    subtitle: "2–4 Dec 2026 (America/Chicago) · Portal 2305717 · fusionmedstaff.com",
    division: "Production UAT",
    summary:
      "Production sign-off for custom events on fusionmedstaff.com (HubSpot portal 2305717), for 2–4 Dec 2026 (America/Chicago). One module per scenario. Custom events are cleared only when every scenario is Confirmed or Pass. A Fail stays open. Sandbox data UAT is separate. Go-live still waits on that clearance and on Fusion saying they are ready. Target discussed: Monday, 7 Dec 2026 (America/Chicago).",
    roleFilterTags: ["UAT"],
    modules: SCENARIOS.map(moduleForScenario),
  },
];

export const FUSION_SCRIPTS: Record<string, TrainingScript> = Object.fromEntries(
  SCENARIOS.map((scenario) => [scenario.id, scriptForScenario(scenario)]),
);
