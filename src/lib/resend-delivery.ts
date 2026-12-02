import { resolveOutboundEmailFrom } from "./email-from";

export type ResendEmailMessage = { to: string; subject: string; text: string };

/**
 * Posts one transactional message to Resend. {@link fetchImpl} is injectable for tests.
 */
export async function deliverViaResend(
  apiKey: string,
  envEmailFrom: string | undefined,
  message: ResendEmailMessage,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const from = resolveOutboundEmailFrom(envEmailFrom);
  try {
    const response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to: [message.to], subject: message.subject, text: message.text }),
    });
    if (!response.ok) {
      console.error(`[email] Resend returned ${response.status}: ${await response.text()}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[email] Failed to send:", error);
    return false;
  }
}