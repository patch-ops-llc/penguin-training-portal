import "server-only";
import type { SessionUser } from "@/lib/auth";
import { db } from "@/lib/db";

export type ConnectTenant = {
  id: string;
  slug: string;
  name: string;
  divisionOptions: string[];
  brandMeta: Record<string, unknown> | null;
};

export async function resolveConnectTenant(
  user: SessionUser,
  opts: { tenantId?: string | null; tenantSlug?: string | null },
): Promise<{ tenant: ConnectTenant } | { error: string; status: number }> {
  let tenant = null;

  if (user.role === "PENGUIN_ADMIN") {
    if (opts.tenantSlug) {
      tenant = await db.tenant.findUnique({ where: { slug: opts.tenantSlug } });
    } else if (opts.tenantId) {
      tenant = await db.tenant.findUnique({ where: { id: opts.tenantId } });
    } else {
      tenant = await db.tenant.findUnique({ where: { slug: user.tenantSlug ?? "amico" } });
      if (!tenant) tenant = await db.tenant.findFirst({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } });
    }
  } else {
    if (!user.tenantId) return { error: "tenant_required", status: 400 };
    tenant = await db.tenant.findUnique({ where: { id: user.tenantId } });
    if (opts.tenantSlug && tenant && opts.tenantSlug !== tenant.slug) {
      return { error: "forbidden", status: 403 };
    }
  }

  if (!tenant || tenant.status !== "ACTIVE") return { error: "invalid_tenant", status: 400 };

  const brandMeta =
    tenant.brandMeta && typeof tenant.brandMeta === "object" && !Array.isArray(tenant.brandMeta)
      ? (tenant.brandMeta as Record<string, unknown>)
      : null;

  return {
    tenant: {
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      divisionOptions: tenant.divisionOptions,
      brandMeta,
    },
  };
}

export function canManageKey(
  user: SessionUser,
  key: { userId: string; tenantId: string },
): boolean {
  if (key.userId === user.id) return true;
  if (user.role === "PENGUIN_ADMIN") return true;
  if (user.role === "CLIENT_ADMIN" && user.tenantId === key.tenantId) return true;
  return false;
}