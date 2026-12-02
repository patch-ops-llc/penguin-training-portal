# Custom events UAT

Production sign-off for custom events on fusionmedstaff.com, HubSpot portal 2305717. Testing window: 2–4 Dec 2026 (America/Chicago).

Run each scenario on the live site, then record Pass or Fail here. Sandbox data checks are a separate workstream. Passing this set does not clear data quality.

## Shared setup

- Use production HubSpot (portal 2305717), not the sandbox. Site: fusionmedstaff.com. Do not change the forms.
- Use one browser with normal tracking (no ad blocker or script blocker). These events are captured in the browser and should show within a few minutes. They do not wait on the Snowflake sync.
- Use one test email your team controls, and that is not a real candidate. Use it on every scenario so the events land on one contact.
- Before each action, note the time (America/Chicago), the page, and the surface (open form or job modal).
- Where to look: find that contact in production HubSpot and open the activity timeline. For a submit, also open the associated Job Application record when one is present.
- If open testing already covered a scenario, you may sign it off from that run. Record the contact and the time.

## Snowflake sync limitation confirmation

**Setup**

No site work. The project owner can confirm this while event tests run.

**Steps**

1. Review the expected cadence below.
2. Confirm it with the Snowflake owner, or mark Not confirmed and add notes.

**Expected**

Snowflake syncs into HubSpot hourly, not every 15–30 minutes. HubSpot can poll faster. Fusion controls the Snowflake refresh schedule, so a faster cadence is a Snowflake-side change.

## Application start — open application form

**Setup**

Shared setup. Open the general application form (not a specific job). Do not submit during this scenario.

**Steps**

1. Note the time and the page URL.
2. Open the form and type in the first field.
3. Stop before submit.
4. In HubSpot, open the test contact’s activity timeline.

**Expected**

An Application Start event for that time and page, on the test contact.

## Application start — job-specific application modal

**Setup**

Shared setup. Open any live job that uses the application modal. Do not submit during this scenario.

**Steps**

1. Note the time, the job title, and the page URL.
2. Open the modal and type in the first field.
3. Stop before submit.
4. In HubSpot, open the test contact’s activity timeline.

**Expected**

An Application Start event for that time and job page, on the test contact. You can tell it from the open-form start by the page.

## Application submitted — open form

**Setup**

Shared setup. Open the general application form with this query string on the URL: `utm_source=uat&utm_medium=test&utm_campaign=dec2-open`

**Steps**

1. Note the time.
2. Complete the form with the test email and submit it.
3. Leave the form and the intake path as they are. Do not change them to force a result.
4. In HubSpot, open the test contact’s timeline and any associated Job Application record.

**Expected**

Within a few minutes, an Application Submitted event for that time and page. The event shows `uat` / `test` / `dec2-open` and a session source. The same attribution is on the contact for this submission and on the Job Application record. On a contact that already existed, this submission still carries those UTM values. The form finishes the way it does today.

## Application submitted — job modal

**Setup**

Shared setup. Open a live job’s application modal with this query string: `utm_source=uat&utm_medium=test&utm_campaign=dec2-job`

**Steps**

1. Note the time, the job title, and the page URL.
2. Complete the modal with the test email and submit it.
3. In HubSpot, open the test contact’s timeline and any associated Job Application record.

**Expected**

Within a few minutes, an Application Submitted event for that time and job page. The event shows `uat` / `test` / `dec2-job` and a session source. The same attribution is on the contact for this submission and on the Job Application record. The modal still submits the way it does today.

## Key conversion click — open form

**Setup**

Shared setup. General application form. Use the main control that starts an application on that surface.

**Steps**

1. Note the time and the page URL.
2. Click the main control that opens or starts the application, once.
3. In HubSpot, open the test contact’s activity timeline.

**Expected**

A key-conversion click event for that time and page. If the only event from that click is Application Start, mark Fail and write the event name you saw.

## Key conversion click — job modal

**Setup**

Shared setup. A live job page that opens the application modal. Use the main control that starts an application on that surface.

**Steps**

1. Note the time, the job title, and the page URL.
2. Click the main control that opens the application modal, once.
3. In HubSpot, open the test contact’s activity timeline.

**Expected**

A key-conversion click event for that time and job page. If the only event from that click is Application Start, mark Fail and write the event name you saw.

## Reconcile existing Application Start and Application Submitted

**Setup**

Shared setup. Use the same test contact as the open-form scenarios. Do this after the open-form start and submit.

**Steps**

1. On that contact, list every Application Start and Application Submitted event from this run.
2. Compare contact, page, and time.

**Expected**

One consistent story for the open-form run. The events agree on contact, page, and time. This application would not be reported twice under disagreeing sources. A single matching pair is a Pass. No event at all is a Fail.

## Clear the set

Custom events are cleared only when every scenario above is Confirmed or Pass. A Fail stays open. Sandbox data checks remain separate.
