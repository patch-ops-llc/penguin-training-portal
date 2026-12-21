import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adminApiScope, isScopeError, recordContextAdminAudit } from "../../context/admin-scope";

export async function POST(request: Request) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const { user, tenant } = scope;
  const body = await request.json();
  const kind = String(body.kind ?? "");
  const id = String(body.id ?? "");

  if (kind === "api_key") {
    const row = await db.mcpApiKey.findFirst({ where: { id, tenantId: tenant.id } });
    if (!row) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
    await db.mcpApiKey.update({ where: { id }, data: { revokedAt: new Date() } });
    await recordContextAdminAudit(user, tenant.id, "mcp_api_key_revoked", id, undefined, undefined);
    return NextResponse.json({ ok: true });
  }

  if (kind === "oauth_token") {
    const row = await db.mcpOAuthToken.findFirst({ where: { id, tenantId: tenant.id } });
    if (!row) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
    await db.mcpOAuthToken.update({
      where: { id },
      data: { revokedAt: new Date(), refreshTokenHash: null },
    });
    await recordContextAdminAudit(user, tenant.id, "mcp_oauth_token_revoked", id, undefined, undefined);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: false, error: "invalid_kind" }, { status: 400 });
}