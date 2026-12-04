# Fusion Medical Staffing Solution Documentation & Integration Runbook

Production HubSpot portal **2305717**. Site **fusionmedstaff.com**. This runbook is the operating guide for the candidate data model, the Snowflake sync, and custom behavioral events. Training modules and the custom-events checklist live in the same portal.

Record-level data moves one way: Snowflake, then Postgres staging, then HubSpot. Website events are captured in the browser and do not wait on that hourly sync.

## Data model and associations

HubSpot holds the candidate journey as standard objects plus four custom objects. Facilities are **Companies**. There is no separate facility object. The custom object for job applications is `job_applications`, not `applications`, because HubSpot reserves `applications` for developer apps.

| HubSpot object | API name | Snowflake source | Upsert key | Also written |
| --- | --- | --- | --- | --- |
| Contacts (candidates) | contacts | `VAULT.CANDIDATE_HUB` | `bullhorn_candidate_id` | `bullhorn_id` |
| Companies (facilities) | companies | `VAULT.ENTITY_HUB` | `bullhorn_client_corporation_id` | `record_id_bullhorn` |
| Jobs | `jobs` | `VAULT.JOB_HUB` | `bullhorn_job_order_id` | `job_id` |
| Job Applications | `job_applications` | `VAULT.JOB_APPLICATION_HUB` | `application_uid` | source and UTM fields when present |
| Submissions | `submission` | `VAULT.SUBMISSION_HUB` plus `REPORTING.SUBMISSIONS_HISTORY` | `bullhorn_submission_id` | `submission_id` and stage timestamps |
| Placements | `placements` | `VAULT.PLACEMENT_HUB` | `placement_id` | `bill_rate`, `pay_rate` |

`CORE Candidate ID` on a contact is a second identifier. The sync key is the Bullhorn candidate id. On a loaded record, `bullhorn_candidate_id`, `bullhorn_candidate_id_snowflake`, and `bullhorn_id` match. Job `bullhorn_job_order_id` matches `job_id`. Submission `bullhorn_submission_id` matches `submission_id`. Company `bullhorn_client_corporation_id` matches `record_id_bullhorn`. `placement_id_bullhorn` is not the key. Use `placement_id`.

### What each object carries

**Contacts.** Candidate status, specialty, division, recruiter email, and rollups. Latest note type and date come from `VAULT.NOTE_HUB` (`recent_note_type_snowflake`, `recent_note_date_snowflake`). Application rollups from job applications are `total_application_submissions` and `most_recent_application_date_snowflake`. Quick-apply rollups are `fms_application_count` and `fms_last_application_date`. Lifecycle stage is not a status field. Read candidate status from the Snowflake status property.

**Companies.** Active, in-scope facilities and past-client facilities. A past client has had a placement, or is marked Client, Active Account, or Active in Bullhorn. Prospects stay out. Domain is often empty. City, state, facility type, and facility status are the fields to use.

**Jobs.** Title, specialty, status, open flag, start date, and the facility. Every job is associated to its company. Jobs are not a direct association on the contact. Open the job from the application, the submission, or the placement.

**Job Applications.** `application_uid` is the application id. `BULLHORN_CANDIDATE_ID` links the candidate. `BULLHORN_POSITION_ID` links the job when the application is for a specific job. A general application has no job, and that is expected. `SOURCE` is the channel (web, partner, and similar). UTM and page properties are written when the site sent them.

**Submissions.** One Bullhorn submission, with stage history from `REPORTING.SUBMISSIONS_HISTORY`. Bullhorn uses several statuses that look similar and are not the same event:

| Bullhorn status | What it means | HubSpot timestamp |
| --- | --- | --- |
| Web Response | The candidate submitted on the website (a web submission). | `date_web_response` |
| Submitted | A recruiter submitted the candidate. | `fms_submitted_at` |
| Client Submission | The candidate was sent to the client (client submitted). | `fms_client_submitted_at` |
| Interviewed | An interview was recorded. | `fms_interview_at` |
| Offered | An offer was recorded. | `fms_offered_at` |
| Placed | The submission reached placement. | `fms_placed_at` |

`fms_last_status_change_at` is the latest of those changes. History times in `REPORTING.SUBMISSIONS_HISTORY` are US Central and are converted to UTC before they are stored. Do not treat Web Response, recruiter Submitted, and Client Submission as one milestone.

Quick-apply rows are different. A **New Lead** submission on a job named **DO NOT USE - QUICK APPLY APPS** is not sent as a Submission. Those counts stay on the contact (`fms_application_count`, `fms_last_application_date`).

**Placements.** Status, start date, facility, `bill_rate`, and `pay_rate` are sent. `total_revenue` stays empty until Finance puts actual billed hours or invoiced revenue into Snowflake. The sync does not send an estimate. A report built on Total Revenue will be blank. Bill rate and pay rate are the rate fields that are populated. Revenue by facility, once Finance supplies actuals, uses the placement and its company association.

### Associations

The chain a recruiter can open from a contact:

- Contact to Job Applications, Submissions, and Placements.
- Each job-specific application to its Job. General applications have no job.
- Each submission to its Contact, Job, and Company (facility).
- Each placement to its Contact, Company, Submission, and, in almost every case, its Job.
- Each job to its Company.

Jobs are reached from the application, submission, or placement, not from a jobs card on the contact itself. Some placements are associated to the same job under two association labels. That is one job record.

### Owners and fields that are not synced

`hubspot_owner_id` is set from `REPORTING.CORPORATE_USER_BASIC` when the recruiter or client manager has an `@fusionmedstaff.com` address that already exists as a HubSpot user. If that user is not in HubSpot, the owner is left blank so a hand-set owner is not overwritten. The directory covers active Sales and Compliance users only.

These Snowflake columns are not mapped: free-text descriptions and comments, birth date, gender, and vaccination.

Emails shared by more than 20 candidates are treated as placeholders and those rows are held back. Bullhorn deletes are excluded. If HubSpot rejects a contact because of its email, the contact is sent again without the email so the rest of the record still syncs. The push log names the record. The email is tried again after the Snowflake value changes.

## Sources of truth and sync cadence

| Layer | What it is | When it moves |
| --- | --- | --- |
| Snowflake | `PROD_FMS_STORE_DB`, schemas `VAULT` and `REPORTING`. Read-only. Warehouse `PROD_FMS_REPORTING_WHS`. | Fusion rebuilds VAULT and REPORTING together about once an hour, finishing around **:01–:05 UTC**. |
| Postgres staging | `source_record` holds the Snowflake rows. `outbound_record` holds the HubSpot payload, with Ready, Blocked, or Excluded, plus data-quality notes. | Filled by **Load from Snowflake**, then **Build HubSpot payloads**. |
| HubSpot | Portal 2305717 in production. | Hourly sync around **:20 UTC**. A run takes about two minutes. |
| Website | Custom behavioral events on fusionmedstaff.com. | Near real time in the browser. They do not wait on Snowflake. |

A Bullhorn edit reaches HubSpot about one to two hours later, because Snowflake itself is hourly. Running the middleware more often does not create new rows unless Fusion refreshes Snowflake sooner. HubSpot can poll faster. The Snowflake refresh schedule is Fusion's.

The in-scope tables are `VAULT.CANDIDATE_HUB`, `ENTITY_HUB`, `JOB_HUB`, `SUBMISSION_HUB`, `PLACEMENT_HUB`, `JOB_APPLICATION_HUB`, and `NOTE_HUB` (latest note per in-scope candidate only), plus `REPORTING.SUBMISSIONS_HISTORY` and `REPORTING.CORPORATE_USER_BASIC`.

`INGEST_SINCE` limits which submissions, applications, and placements are in scope, plus the candidates, jobs, and facilities they reference, open jobs, and past-client facilities. Moving that date is an operator change: set the variable, full-reload ingest, rebuild payloads, preview a prune, then push. Prune archives only custom-object records the sync created that are no longer ready. Contacts and companies are not removed.

## Marketing attribution and custom behavioral events

Application forms stay as they are. Attribution is captured with HubSpot custom behavioral events, deployed through Google Tag Manager next to the site tracking script. Open **More**, then **Data Management**, then **Event Management**.

Client-side capture is high and not guaranteed. Ad blockers and script blockers can drop an event. Measure the gap in aggregate: compare event counts with Bullhorn application counts for the same period. Do not expect a row-by-row explanation of every miss.

### Production custom events

Portal 2305717. Internal names use the `pe2305717_` prefix.

| Event | Setup | Object | Internal name |
| --- | --- | --- | --- |
| Profile Document Uploaded | Custom JavaScript | Contact | `pe2305717_profile_document_uploaded` |
| Skills Checklist | Custom JavaScript | Contact | `pe2305717_skills_checklist` |
| Form Submitted | Custom JavaScript | Contact | `pe2305717_form_submitted` |
| Candidate Application Submitted | Custom JavaScript | Contact | `pe2305717_candidate_application_submitted` |
| Candidate Application Started | Custom JavaScript | Contact | `pe2305717_candidate_application_started` |
| Applications (AILD) | Webhook | Contact | `pe2305717_applications_aild` |
| Recording | Microsoft Clarity | Contact | `pe2305717_recording` |
| Smart events | Microsoft Clarity | Contact | `pe2305717_smart_events` |
| Account Creation | Custom JavaScript | Contact | `pe2305717_account_creation` |

On an event, **Occurrences** lists the contact, time, page URL, country, and region. **Property info** lists the custom properties. A known contact opens that contact. On Activities, the event expands to `stage`, `division`, `logged_in`, `session_utm_source`, and `page_url` when those were sent.

UTM values (`utm_source`, `utm_medium`, `utm_campaign`, and the related session fields) are stored at the moment of the event and copied onto the Job Application when the application is job-specific. Bullhorn's single source field is not the marketing attribution record. Use the event and the application UTM properties.

Partner and offline applications are still Job Application records. Their `SOURCE` comes from Snowflake (`JOB_APPLICATION_HUB.SOURCE`), not from the browser snippet.

### Editing a custom JavaScript snippet

1. Open the event in Event Management and choose **Edit event**. The editor is full screen.
2. On **1. Event details**, the linked object stays **Contacts**. Custom properties have a name, an internal name, a field type, and a description. Leave **Include HubSpot 32 default properties** on unless you intend to stop sending the defaults. Do not rename an internal name that reporting already uses.
3. On **2. Snippet**, HubSpot shows the JavaScript that is included in the tracking code.

The snippet is an immediately invoked function. It registers its listener once, names the event, stores UTMs, and builds the property bag the event sends:

```javascript
(function () {
  if (window.__fmsSkillsChecklistListener) return;
  window.__fmsSkillsChecklistListener = true;
  var EVENT_NAME = "pe2305717_skills_checklist";

  function storeUtms() {
    var qs = new URLSearchParams(window.location.search);
    ["source", "medium", "campaign", "term", "content"].forEach(function (key) {
      var value = qs.get("utm_" + key);
      if (value) sessionStorage.setItem("utm_" + key, value);
    });
  }

  function baseProps() {
    return {
      platform: "web",
      logged_in: window.Clerk && window.Clerk.user ? "true" : "false",
      session_utm_source: sessionStorage.getItem("utm_source"),
      page_url: window.location.href,
      event: EVENT_NAME
    };
  }

  storeUtms();
  document.addEventListener("submit", function () {
    // Send EVENT_NAME with baseProps(), plus any properties defined on the event.
  });
})();
```

To change when the event fires, edit the `addEventListener` (the event name, the target, or the guard inside the handler). Keep property names identical to the internal names on **Event details**. A property sent by the snippet and missing from the definition is dropped. A definition property the snippet never sets stays empty.

Any code you add is included in the HubSpot tracking code. Delete the snippet if HubSpot should stop tracking that event. Roll snippet changes out per page in Google Tag Manager, with a way to roll back. Do not change form markup or the application intake pipeline.

Reconcile capture rate on a schedule: count `Candidate Application Submitted` (and `Candidate Application Started`) occurrences against Bullhorn applications for the same dates. A falling rate with unchanged Bullhorn volume means the snippet, the tag, or a blocker changed. It does not mean the Snowflake sync failed.

## Middleware operations and troubleshooting

The operator app is **Fusion · Snowflake → HubSpot**. It is a separate web application, not a page inside HubSpot. Sign in with the app password. The header shows the mode and the next sync.

Mode is one of **Live**, **Dry run**, or **Staging only** when no HubSpot token is set. Dry run is the default. Nothing is written to HubSpot until dry run is turned off on purpose. Read the mode before you press a push button.

### Pipeline

Run the stages in order. Buttons on **Dashboard**:

| Stage | What it does | Buttons |
| --- | --- | --- |
| Load from Snowflake | Copies VAULT and REPORTING into Postgres (`ingest`). | **Run**, **Full reload** |
| Build HubSpot payloads | Builds each outbound record and marks it Ready, Blocked, or Excluded (`prepare`). | **Run** |
| HubSpot setup | Checks custom objects and properties. **Apply** creates missing ones only. It does not change existing field definitions (`setup`). | **Check**, **Apply** |
| Push to HubSpot | Sends Ready rows (`push`). | **Preview**, **Push sample**, **Push all** |

**Preview** is a dry-run sample. **Push sample** sends the 50 most recently placed candidates who have an email and at least two submissions, plus their related records. **Push all** sends every Ready row, subject to the per-object push limit.

The dashboard also shows Ready, held back, and In HubSpot counts, the staged table, and the Snowflake table panel (rows staged, last full load, last run, table rebuilt in Central time, watermark in UTC).

### Triage Blocked, Excluded, and HubSpot errors

Open **Records**. Filter with the object pills (Candidates, Facilities, Jobs, Submissions, Placements, Applications) and the status pills (All, Ready, Blocked, Excluded, HubSpot errors, Demo sample only). Search by name, email, facility, or Bullhorn id.

Open a row. The drawer shows the Bullhorn id, the HubSpot link and status, the issue list, and three tabs:

- **Linked records** — the journey across candidate, applications, submissions, placements, jobs, and facilities.
- **HubSpot payload** — property label, internal name, value, and associations.
- **Snowflake row** — the source JSON and timestamps.

**Data quality** states the rules (quick-apply exclusion, shared-email placeholders, Bullhorn deletes) and a **Needs attention** table. **Blocked** and **Rejected by HubSpot** open Records already filtered. Fix the Snowflake value or the exclusion reason before you retry. Do not push an Excluded quick-apply row into Submissions.

**Mapping** shows which properties are the upsert key, which are standard, and which are custom, and lists the Snowflake columns that are intentionally left out.

**Runs & logs** lists recent runs with Stage, Status, Started, Took, and Trigger, plus the run stats. Filter the per-record log with all, error, warn, dry_run, or info. Start here when a push reports errors and the record drawer does not already name the property HubSpot rejected.

### If the numbers look stale

1. Check the Snowflake panel. If **Table rebuilt** is still the previous hour, Fusion has not refreshed the warehouse yet. A new middleware run will not help.
2. If Snowflake is fresh and HubSpot is not, open **Runs & logs** for the `:20` run. A failed Load or Build stage means the push had nothing new to send.
3. If the run succeeded and a record is still old, open it on **Records** and read Blocked or Excluded before you push again.

## Hosting ownership, transfer, and self-hosted deployment

The sync service is an Express API and a React dashboard, backed by Postgres. One container builds the React app, then runs the API, which serves that dashboard and applies database migrations on startup. It is hosted on Railway today under the project **Fusion Snowflake HubSpot Sync**.

After handoff, Fusion owns the project: the web service, the Postgres database, the variables, and the bill. Hosting is a small monthly Railway cost. There is no separate platform subscription for this middleware.

### Transfer the Railway project to Fusion

1. Invite Fusion's owner into the Railway project, or transfer the project into Fusion's Railway workspace, including the Postgres plugin.
2. Confirm Fusion can open the dashboard and see **Dry run** or **Live** without anyone else in the loop.
3. Leave `DRY_RUN` on until Fusion has reviewed a **Preview**. Turn it off only for the portal you intend to write (production portal 2305717).
4. Remove the previous operator's access after Fusion has the variables and a successful dry-run preview.
5. Keep deploys coming from the application repository's main branch, or switch that connection to Fusion's copy of the repository.

Do not copy variable values into email, chat, or this runbook. Set them in Railway or in the host's secret store.

### Run the same container on AWS or Azure

Use the repository `Dockerfile`. It is a two-stage Node 22 build: the client is compiled, then the server image copies that build, generates the Prisma client, and starts with `prisma migrate deploy` followed by the API. Put Postgres next to it (RDS, Azure Database for PostgreSQL, or a container). Point the app at that database. Put the container behind HTTPS. The dashboard and the API share one origin.

Set the variables below, then open the dashboard, confirm **Dry run**, run **Load from Snowflake** and **Build HubSpot payloads**, and read **Records** before any push.

### Environment variable names

Names only. Values stay in the host's secret store.

**Required for a live sync**

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection for staging. |
| `SNOWFLAKE_ACCOUNT` | Snowflake account identifier. |
| `SNOWFLAKE_USERNAME` | Read-only Snowflake user. |
| `SNOWFLAKE_PRIVATE_KEY` | Private key for that user. Newlines may be escaped. Use `SNOWFLAKE_PRIVATE_KEY_PATH` instead when the key is a file. |
| `HUBSPOT_ACCESS_TOKEN` | HubSpot private app token for portal 2305717. |
| `APP_PASSWORD` | Shared password for the dashboard. |

**Required to match Fusion's warehouse**

| Name | Purpose |
| --- | --- |
| `SNOWFLAKE_ROLE` | Read-only role. |
| `SNOWFLAKE_WAREHOUSE` | Warehouse the read uses. |
| `SNOWFLAKE_DATABASE` | Defaults to `PROD_FMS_STORE_DB` when unset. |
| `SNOWFLAKE_SCHEMA` | Defaults to `VAULT` when unset. |
| `SNOWFLAKE_PRIVATE_KEY_PASSPHRASE` | Only if the private key has a passphrase. |

**Behavior**

| Name | Purpose |
| --- | --- |
| `DRY_RUN` | Defaults on. Set false only when pushes should reach HubSpot. |
| `SCHEDULE_ENABLED` | Turns on the hourly job. |
| `SYNC_CRON` | Defaults to `20 * * * *` (minute 20 of every hour, UTC). |
| `INGEST_SINCE` | First date in scope, `YYYY-MM-DD`. |
| `PUSH_LIMIT_PER_OBJECT` | Max records written per object per push. `0` means no limit. |
| `SAMPLE_SIZE` | Size of a push sample. |
| `HUBSPOT_PORTAL_ID` | Portal id the dashboard labels. Production is 2305717. |
| `HUBSPOT_REQUESTS_PER_SECOND` | HubSpot write rate. |
| `DATABASE_SSL` | Turn on when the Postgres host requires TLS. |

**Process**

| Name | Purpose |
| --- | --- |
| `PORT` | HTTP port. Defaults to 3000. |
| `HOST` | Bind address. Defaults to `0.0.0.0`. |
| `NODE_ENV` | `production` in the container. |
| `LOG_LEVEL` | Log verbosity. |
| `FRONTEND_URL` | Allowed browser origins, comma-separated, when the dashboard is not on the same host. |
| `CLIENT_DIST_DIR` | Override for the built dashboard files. The container default is the path the image copies. |
| `HUBSPOT_API_BASE_URL` | Defaults to the public HubSpot API host. |
| `HUBSPOT_JOB_OBJECT` | Defaults to `jobs`. |
| `HUBSPOT_SUBMISSION_OBJECT` | Defaults to `submission`. |
| `HUBSPOT_PLACEMENT_OBJECT` | Defaults to `placements`. |
| `HUBSPOT_APPLICATION_OBJECT` | Defaults to `job_applications`. |

`HUBSPOT_SETUP` **Apply** creates a missing custom object or property. It does not edit a definition that already exists. Production dropdown options and association limits that were added for the sandbox have to be confirmed on portal 2305717 before the first live push of those records.
