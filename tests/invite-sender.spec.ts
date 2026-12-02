import { expect, test } from "@playwright/test";
import {
  DEFAULT_INVITE_EMAIL_FROM,
  resolveEmailFrom,
  resolveOutboundEmailFrom,
} from "../src/lib/email-from";

const EXPECTED_REWRITTEN = "Penguin Training Portal <training-portal@mailrouter.io>";
import { credentials, signIn } from "./helpers";

test("invite email From resolution uses @mailrouter.io not @patchops.io", () => {
  expect(resolveEmailFrom(undefined)).toBe(DEFAULT_INVITE_EMAIL_FROM);
  expect(DEFAULT_INVITE_EMAIL_FROM).toBe(EXPECTED_REWRITTEN);
  const patchops = "Penguin Training Portal <training-portal@patchops.io>";
  expect(resolveEmailFrom(patchops)).toBe(EXPECTED_REWRITTEN);
  expect(resolveOutboundEmailFrom(patchops)).toBe(EXPECTED_REWRITTEN);
  expect(resolveOutboundEmailFrom(undefined)).toBe(EXPECTED_REWRITTEN);
  expect(resolveOutboundEmailFrom(patchops)).not.toMatch(/@patchops\.io/i);
});

test("admin invite UI documents mailrouter.io sender", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin");
  const hint = page.getByTestId("invite-email-sender-hint");
  await expect(hint).toBeVisible();
  await expect(hint).toContainText("mailrouter.io");
  await expect(hint).not.toContainText("patchops.io");
});

test("sendEmail posts mailrouter.io From to Resend", async () => {
  const originalFetch = globalThis.fetch;
  const originalResend = process.env.RESEND_API_KEY;
  let postedFrom: string | undefined;

  process.env.RESEND_API_KEY = "re_test_invite_sender";
  process.env.EMAIL_FROM = "Penguin Training Portal <training-portal@patchops.io>";

  globalThis.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url === "https://api.resend.com/emails" && init?.method === "POST") {
      const body = JSON.parse(String(init.body)) as { from: string };
      postedFrom = body.from;
      return new Response("{}", { status: 200 });
    }
    return originalFetch(input, init);
  };

  try {
    const { deliverViaResend } = await import("../src/lib/resend-delivery");
    const ok = await deliverViaResend(
      process.env.RESEND_API_KEY!,
      process.env.EMAIL_FROM,
      { to: "trainee@example.com", subject: "Test invite", text: "link" },
      globalThis.fetch,
    );
    expect(ok).toBe(true);
    expect(postedFrom).toBe(EXPECTED_REWRITTEN);
    expect(postedFrom).not.toMatch(/@patchops\.io/i);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalResend === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalResend;
    delete process.env.EMAIL_FROM;
  }
});