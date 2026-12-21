import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { resolveConnectTenant } from "@/app/connect/resolve-tenant";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const resolved = await resolveConnectTenant(user, {
    tenantId: url.searchParams.get("tenantId"),
    tenantSlug: url.searchParams.get("tenant"),
  });
  if ("error" in resolved) return Response.json({ error: resolved.error }, { status: resolved.status });

  const tokens = await db.mcpOAuthToken.findMany({
    where: {
      userId: user.id,
      tenantId: resolved.tenant.id,
      revokedAt: null,
      accessExpiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  const clientIds = [...new Set(tokens.map((t) => t.clientId))];
  const clients = await db.mcpOAuthClient.findMany({ where: { id: { in: clientIds } } });
  const clientMap = Object.fromEntries(clients.map((c) => [c.id, c.clientName]));

  return Response.json({
    grants: tokens.map((t) => ({
      id: t.id,
      clientId: t.clientId,
      clientName: clientMap[t.clientId] ?? t.clientId,
      scopes: t.scopes,
      createdAt: t.createdAt.toISOString(),
      lastUsedAt: t.lastUsedAt?.toISOString() ?? null,
      accessExpiresAt: t.accessExpiresAt.toISOString(),
      refreshExpiresAt: t.refreshExpiresAt?.toISOString() ?? null,
    })),
    tenantId: resolved.tenant.id,
  });
}