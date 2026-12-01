import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { canSign, markdownWithoutOpen, openLinesFromMarkdown, signerForUser } from "./go-live-uat";

const markdown = readFileSync(new URL("../content/amico-golive-central-readiness-tracker.md", import.meta.url), "utf8");

test("open lines are the two executive items", () => {
  const lines = openLinesFromMarkdown(markdown);
  assert.deepEqual(
    lines.map((line) => line.key),
    ["marketing-visibility", "oracle-and-epicor-sftp"],
  );
  assert.match(lines[0].detail, /Kara Dean or Ben Rapaport/);
  assert.match(lines[0].detail, /about 78,500 contacts/i);
  assert.match(lines[1].detail, /stays off until fresh files exist/);
  const rest = markdownWithoutOpen(markdown);
  assert.doesNotMatch(rest, /^## Open/m);
  assert.match(rest, /## Decisions for 3:30 PM CST/);
  assert.match(rest, /26,999 Oct 15 legacy/);
  assert.match(rest, /92 blank-city/);
  assert.match(rest, /## Resolved/);
  assert.match(rest, /16,591 contacts were stamped/);
  assert.match(rest, /Mike Nelson's 78,504/);
  assert.match(rest, /41,850 migrated deal files/);
  assert.doesNotMatch(rest, /## Done/);
});

test("sign-off follows the signed-in person", () => {
  assert.equal(signerForUser({ name: "Zach West", email: "someone@example.com" }), "zach");
  assert.equal(signerForUser({ name: "Zach West (PatchOps)", email: "other@example.com" }), "zach");
  assert.equal(signerForUser({ name: null, email: "Zach.West@PenguinStrategies.com" }), "zach");
  assert.equal(signerForUser({ name: "Zach", email: "zach@patchops.io" }), "zach");
  assert.equal(signerForUser({ name: null, email: "Zach@PatchOps.io" }), "zach");
  assert.equal(signerForUser({ name: "Phil Shevchenko", email: "pshevchenko@amicoglobal.com" }), "phil");
  assert.equal(signerForUser({ name: "Adolfo Guerra", email: "guest@example.com" }), "adolfo");
  assert.equal(signerForUser({ name: "Kara Dean", email: "kara.dean@amicoglobal.com" }), null);
  assert.equal(signerForUser({ name: "Zach Tobe", email: "zach@northyorkiron.com" }), null);
  assert.equal(signerForUser({ name: "Phil Shevchenko", email: "zach.west@penguinstrategies.com" }), "zach");

  assert.equal(canSign("zach", "zach"), true);
  assert.equal(canSign("zach", "phil"), true);
  assert.equal(canSign("zach", "adolfo"), true);
  assert.equal(canSign("phil", "phil"), true);
  assert.equal(canSign("phil", "zach"), false);
  assert.equal(canSign("phil", "adolfo"), false);
  assert.equal(canSign("adolfo", "adolfo"), true);
  assert.equal(canSign("adolfo", "zach"), false);
  assert.equal(canSign("adolfo", "phil"), false);
  assert.equal(canSign(null, "zach"), false);
  assert.equal(canSign(null, "phil"), false);
  assert.equal(canSign(null, "adolfo"), false);
});
