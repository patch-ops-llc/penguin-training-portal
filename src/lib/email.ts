import "server-only";
import { env } from "@/lib/env";
import { deliverViaResend, type ResendEmailMessage } from "@/lib/resend-delivery";

export type EmailMessage = ResendEmailMessage;

/**
 * Sends transactional email through Resend's HTTP API. Without RESEND_API_KEY nothing is sent
 * and the admin copies the one-time link from the admin screen instead.
 * Returns true only when the message was handed to Resend.
 */
export async function sendEmail(message: EmailMessage): Promise<boolean> {
  const apiKey = env.resendApiKey;
  if (!apiKey) {
    // The body holds a one-time link, so it stays out of the log. The admin screen shows the link to copy.
    console.log(`[email] RESEND_API_KEY is not set. Not sent to ${message.to}: ${message.subject}`);
    return false;
  }

  return deliverViaResend(apiKey, process.env.EMAIL_FROM, message);
}