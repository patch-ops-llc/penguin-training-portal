import { NextResponse } from "next/server";
import { runHubSpotReadOnlySync } from "@/lib/mcp/hubspot-sync";
import { adminApiScope, isScopeError, recordContextAdminAudit } from "../context/admin-scope";

export async function POST(request: Request) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const { user, tenant } = scope;

  let apiBaseUrl: string | null = null;
  try {
    const body = await request.json().catch(() => ({}));
    const allowOverride =
      process.env.NODE_ENV !== "production" || process.env.HUBSPOT_ALLOW_LOOPBACK_SYNC === "true";
    if (body.apiBaseUrl && allowOverride) {
      apiBaseUrl = String(body.apiBaseUrl);
    }
  } catch {
    /* empty */
  }

  const result = await runHubSpotReadOnlySync({ tenantId: tenant.id, apiBaseUrl });
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }

  await recordContextAdminAudit(user, tenant.id, "hubspot_schema_sync", tenant.id, undefined, result.summary);
  return NextResponse.json({ ok: true, summary: result.summary });
}