"use server";

import { redirect } from "next/navigation";
import { loginWithPassword, requestMagicLink, setSessionCookie } from "@/lib/auth";
import { safeNextPath } from "@/lib/safe-redirect";

export async function passwordLoginAction(formData: FormData): Promise<void> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? ""));
  const result = await loginWithPassword(email, password);
  if (!result.ok) {
    redirect(`/login?error=${result.reason}&email=${encodeURIComponent(email.trim())}&next=${encodeURIComponent(next)}`);
  }
  await setSessionCookie(result);
  redirect(next);
}

export async function sendMagicLinkAction(formData: FormData): Promise<void> {
  await requestMagicLink(String(formData.get("email") ?? ""));
  redirect("/login?sent=1");
}
