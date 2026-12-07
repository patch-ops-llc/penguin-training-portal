import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const markdown = readFileSync(new URL("../content/fusion-solution-runbook.md", import.meta.url), "utf8");

test("runbook covers the workstream 4 sections", () => {
  for (const heading of [
    "## Data model and associations",
    "## Sources of truth and sync cadence",
    "## Marketing attribution and custom behavioral events",
    "## Middleware operations and troubleshooting",
    "## Hosting ownership, transfer, and self-hosted deployment",
  ]) {
    assert.ok(markdown.includes(heading), heading);
  }
  assert.match(markdown, /job_applications/);
  assert.match(markdown, /fms_client_submitted_at/);
  assert.match(markdown, /total_revenue/);
  assert.match(markdown, /pe2305717_candidate_application_submitted/);
  assert.match(markdown, /addEventListener/);
  assert.match(markdown, /APP_PASSWORD/);
  assert.match(markdown, /SNOWFLAKE_PRIVATE_KEY/);
});

test("runbook does not include secrets or internal call notes", () => {
  assert.doesNotMatch(markdown, /pat-na1-|BEGIN PRIVATE KEY|sk_live|ghp_/);
  assert.doesNotMatch(markdown, /\b(Zach|Katherine|Ezra|Billy)\b/);
  assert.doesNotMatch(markdown, /web-production-5a1d2/);
});
