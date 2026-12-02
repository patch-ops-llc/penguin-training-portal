import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_INVITE_EMAIL_FROM,
  isMailrouterInviteSender,
  resolveEmailFrom,
  resolveOutboundEmailFrom,
  rewritePatchopsToMailrouter,
} from "./email-from";

test("EMAIL_FROM unset defaults to training-portal@mailrouter.io", () => {
  assert.equal(resolveEmailFrom(undefined), DEFAULT_INVITE_EMAIL_FROM);
  assert.equal(resolveEmailFrom(""), DEFAULT_INVITE_EMAIL_FROM);
  assert.equal(resolveEmailFrom("   "), DEFAULT_INVITE_EMAIL_FROM);
  assert.equal(resolveOutboundEmailFrom(undefined), DEFAULT_INVITE_EMAIL_FROM);
  assert.ok(isMailrouterInviteSender(DEFAULT_INVITE_EMAIL_FROM));
  assert.doesNotMatch(DEFAULT_INVITE_EMAIL_FROM, /@patchops\.io/i);
});

test("patchops.io EMAIL_FROM is rewritten to mailrouter.io with same display name and local-part", () => {
  const patchops = "Penguin Training Portal <training-portal@patchops.io>";
  const expected = "Penguin Training Portal <training-portal@mailrouter.io>";
  assert.equal(rewritePatchopsToMailrouter(patchops), expected);
  assert.equal(resolveEmailFrom(patchops), expected);
  assert.equal(resolveOutboundEmailFrom(patchops), expected);
  assert.doesNotMatch(resolveOutboundEmailFrom(patchops), /@patchops\.io/i);
});

test("subdomain patchops senders rewrite to mailrouter.io", () => {
  const from = "Alerts <noreply@mail.patchops.io>";
  assert.equal(resolveEmailFrom(from), "Alerts <noreply@mailrouter.io>");
});

test("resolveOutboundEmailFrom never yields patchops.io", () => {
  const cases = [
    undefined,
    "Penguin Training Portal <training-portal@patchops.io>",
    DEFAULT_INVITE_EMAIL_FROM,
    "Penguin Training Portal <noreply@mailrouter.io>",
    "Penguin Training Portal <training@example.com>",
  ];
  for (const value of cases) {
    const from = resolveOutboundEmailFrom(value);
    assert.doesNotMatch(from, /@patchops\.io/i);
    assert.ok(isMailrouterInviteSender(from), `expected mailrouter sender for ${JSON.stringify(value)} → ${from}`);
  }
});