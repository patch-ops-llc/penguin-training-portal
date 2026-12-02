import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parseFusionUat } from "./fusion-uat";

const markdown = readFileSync(new URL("../content/fusion-custom-events-uat.md", import.meta.url), "utf8");

const BANNED = [
  "Dec 1 call",
  "Ezra",
  "Zach",
  "It was not read from HubSpot",
  "Proposal behavior",
  "Portal label was not read",
  "Portal property names were not read",
  "The proposal does not name the control",
  "not confirmed by the API",
  "Target discussed",
  "Name ________",
  "correlationId",
  "behavioral_events",
  "403",
];

test("fusion checklist is eight clean scenarios", () => {
  const doc = parseFusionUat(markdown);
  assert.equal(doc.scenarios.length, 8);
  assert.deepEqual(
    doc.scenarios.map((scenario) => scenario.key),
    [
      "snowflake-sync-limitation-confirmation",
      "application-start-open-application-form",
      "application-start-job-specific-application-modal",
      "application-submitted-open-form",
      "application-submitted-job-modal",
      "key-conversion-click-open-form",
      "key-conversion-click-job-modal",
      "reconcile-existing-application-start-and-application-submitted",
    ],
  );
  assert.equal(doc.scenarios[0].signoff, "confirm");
  assert.equal(doc.scenarios[1].signoff, "pass");
  assert.ok(doc.scenarios[0].steps.length >= 2);
  assert.match(doc.scenarios[0].expected, /hourly/i);
  assert.ok(doc.sharedSetup.length >= 4);
  for (const phrase of BANNED) {
    assert.equal(markdown.includes(phrase), false, phrase);
  }
});
