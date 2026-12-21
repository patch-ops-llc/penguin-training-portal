import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { encryptSecret } from "@/lib/mcp/crypto";
import { adminApiScope, isScopeError, recordContextAdminAudit } from "../context/admin-scope";

function serializeConnection(row: NonNullable<Awaited<ReturnType<typeof db.hubSpotConnection.findUnique>>>) {
  return {
    id: row.id,
    hubId: row.hubId,
    portalName: row.portalName,
    authType: row.authType,
    hasAccessToken: Boolean(row.encryptedAccessToken),
    tokenMasked: row.encryptedAccessToken ? "••••••••" : null,
    syncEnabled: row.syncEnabled,
    scopes: row.scopes,
    lastSyncedAt: row.lastSyncedAt,
    lastSyncStatus: row.lastSyncStatus,
    lastSyncError: row.lastSyncError,
    lastSyncSummary: row.lastSyncSummary,
    updatedAt: row.updatedAt,
  };
}

export async function GET(request: Request) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const row = await db.hubSpotConnection.findUnique({ where: { tenantId: scope.tenant.id } });
  return NextResponse.json({ ok: true, connection: row ? serializeConnection(row) : null });
}

export async function PUT(request: Request) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const { user, tenant } = scope;
  const body = await request.json();

  const hubId = body.hubId != null ? String(body.hubId) : undefined;
  const portalName = body.portalName != null ? String(body.portalName) : undefined;
  const syncEnabled = body.syncEnabled !== undefined ? Boolean(body.syncEnabled) : undefined;
  const accessToken = body.accessToken ? String(body.accessToken).trim() : "";

  const existing = await db.hubSpotConnection.findUnique({ where: { tenantId: tenant.id } });
  const encryptedAccessToken = accessToken ? encryptSecret(accessToken) : existing?.encryptedAccessToken;
  if (!encryptedAccessToken) {
    return NextResponse.json({ ok: false, error: "access_token_required" }, { status: 400 });
  }

  const row = await db.hubSpotConnection.upsert({
    where: { tenantId: tenant.id },
    create: {
      tenantId: tenant.id,
      hubId: hubId ?? null,
      portalName: portalName ?? null,
      authType: "PRIVATE_APP",
      encryptedAccessToken,
      syncEnabled: syncEnabled ?? true,
      scopes: [],
      connectedByUserId: user.id,
    },
    update: {
      ...(hubId !== undefined ? { hubId } : {}),
      ...(portalName !== undefined ? { portalName } : {}),
      ...(syncEnabled !== undefined ? { syncEnabled } : {}),
      ...(accessToken ? { encryptedAccessToken } : {}),
      connectedByUserId: user.id,
    },
  });

  await recordContextAdminAudit(user, tenant.id, "hubspot_connection_saved", row.id, undefined, { hubId: row.hubId });
  return NextResponse.json({ ok: true, connection: serializeConnection(row) });
}

export async function DELETE(request: Request) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const { user, tenant } = scope;
  const existing = await db.hubSpotConnection.findUnique({ where: { tenantId: tenant.id } });
  if (existing) {
    await db.hubSpotConnection.delete({ where: { tenantId: tenant.id } });
    await recordContextAdminAudit(user, tenant.id, "hubspot_connection_removed", existing.id, undefined, undefined);
  }
  return NextResponse.json({ ok: true });
}