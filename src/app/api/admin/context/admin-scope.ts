import "server-only";
import { NextResponse } from "next/server";
import type { SessionUser } from "@/lib/auth";
import { getCurrentUser, resolveActiveTenant } from "@/lib/auth";
import type { Prisma, Tenant } from "@prisma/client";
import { auditAdmin } from "@/lib/log";

export type AdminApiOk = { user: SessionUser; tenant: Tenant };

export async function adminApiScope(request: Request): Promise<AdminApiOk | NextResponse> {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  if (user.role !== "PENGUIN_ADMIN" && user.role !== "CLIENT_ADMIN") {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }
  const url = new URL(request.url);
  const tenantSlugParam = url.searchParams.get("tenant");
  if (user.role === "CLIENT_ADMIN" && tenantSlugParam && tenantSlugParam !== user.tenantSlug) {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }
  const tenant = await resolveActiveTenant(user, tenantSlugParam);
  if (!tenant) return NextResponse.json({ ok: false, error: "no_tenant" }, { status: 400 });
  if (user.role === "CLIENT_ADMIN" && user.tenantId !== tenant.id) {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }
  return { user, tenant };
}

export function isScopeError(v: AdminApiOk | NextResponse): v is NextResponse {
  return v instanceof NextResponse;
}

export async function recordContextAdminAudit(
  actor: SessionUser,
  tenantId: string,
  action: string,
  targetId?: string,
  before?: unknown,
  after?: unknown,
) {
  await auditAdmin({
    actor: { id: actor.id, email: actor.email },
    tenantId,
    action,
    target: targetId ? { id: targetId } : undefined,
    before: before as Prisma.InputJsonValue | undefined,
    after: after as Prisma.InputJsonValue | undefined,
  });
}