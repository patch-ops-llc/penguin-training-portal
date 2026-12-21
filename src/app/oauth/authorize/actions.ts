"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser, ACTIVE_TENANT_COOKIE } from "@/lib/auth";
import { generateToken, hashToken } from "@/lib/tokens";
import { parseScopeList } from "@/lib/mcp/scopes";
import { cookies } from "next/headers";

const CODE_TTL_MS = 10 * 60 * 1000;

export async function approveOAuthConsent(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const clientId = String(formData.get("client_id") ?? "");
  const redirectUri = String(formData.get("redirect_uri") ?? "");
  const state = String(formData.get("state") ?? "");
  const codeChallenge = String(formData.get("code_challenge") ?? "");
  const codeChallengeMethod = String(formData.get("code_challenge_method") ?? "S256");
  const scopeRaw = String(formData.get("scope") ?? "");
  const responseType = String(formData.get("response_type") ?? "code");
  const tenantId = String(formData.get("tenant_id") ?? "");

  if (responseType !== "code" || !clientId || !redirectUri || !codeChallenge) {
    throw new Error("Invalid OAuth request");
  }

  const client = await db.mcpOAuthClient.findUnique({ where: { id: clientId } });
  if (!client || !client.redirectUris.includes(redirectUri)) {
    throw new Error("Invalid client or redirect URI");
  }

  let resolvedTenantId = tenantId;
  if (user.role === "PENGUIN_ADMIN") {
    if (!resolvedTenantId) {
      const cookieStore = await cookies();
      const fromCookie = cookieStore.get(ACTIVE_TENANT_COOKIE)?.value;
      if (fromCookie) resolvedTenantId = fromCookie;
    }
    if (!resolvedTenantId) {
      const amico = await db.tenant.findUnique({ where: { slug: "amico" } });
      resolvedTenantId = amico?.id ?? "";
    }
  } else {
    resolvedTenantId = user.tenantId ?? "";
  }

  if (!resolvedTenantId) throw new Error("Tenant required");

  const tenant = await db.tenant.findUnique({ where: { id: resolvedTenantId } });
  if (!tenant || tenant.status !== "ACTIVE") throw new Error("Invalid tenant");

  if (user.role !== "PENGUIN_ADMIN" && user.tenantId !== tenant.id) {
    throw new Error("Forbidden tenant");
  }

  const scopes = parseScopeList(scopeRaw);
  const code = generateToken();
  const expiresAt = new Date(Date.now() + CODE_TTL_MS);

  await db.mcpOAuthCode.create({
    data: {
      codeHash: hashToken(code),
      clientId,
      userId: user.id,
      tenantId: tenant.id,
      redirectUri,
      scopes,
      codeChallenge,
      codeChallengeMethod: codeChallengeMethod === "S256" ? "S256" : "S256",
      expiresAt,
    },
  });

  const url = new URL(redirectUri);
  url.searchParams.set("code", code);
  if (state) url.searchParams.set("state", state);
  redirect(url.toString());
}

export async function denyOAuthConsent(formData: FormData) {
  const redirectUri = String(formData.get("redirect_uri") ?? "");
  const state = String(formData.get("state") ?? "");
  if (!redirectUri) redirect("/launchpad");
  const url = new URL(redirectUri);
  url.searchParams.set("error", "access_denied");
  if (state) url.searchParams.set("state", state);
  redirect(url.toString());
}