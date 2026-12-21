import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adminApiScope, isScopeError } from "../context/admin-scope";

export async function GET(request: Request) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const tenantId = scope.tenant.id;

  const [keys, tokens, clients] = await Promise.all([
    db.mcpApiKey.findMany({
      where: { tenantId },
      include: { user: { select: { email: true, name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    db.mcpOAuthToken.findMany({
      where: { tenantId, revokedAt: null, accessExpiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    db.mcpOAuthClient.findMany(),
  ]);

  const clientMap = new Map(clients.map((c) => [c.id, c.clientName]));

  return NextResponse.json({
    ok: true,
    apiKeys: keys.map((k) => ({
      id: k.id,
      userEmail: k.user.email,
      name: k.name,
      keyPrefix: k.keyPrefix,
      scopes: k.scopes,
      divisionScope: k.divisionScope,
      lastUsedAt: k.lastUsedAt,
      revokedAt: k.revokedAt,
      expiresAt: k.expiresAt,
      status: k.revokedAt ? "revoked" : "active",
    })),
    oauthTokens: await Promise.all(
      tokens.map(async (t) => {
        const user = await db.user.findUnique({ where: { id: t.userId }, select: { email: true } });
        return {
          id: t.id,
          userEmail: user?.email ?? t.userId,
          clientName: clientMap.get(t.clientId) ?? t.clientId,
          scopes: t.scopes,
          lastUsedAt: t.lastUsedAt,
          accessExpiresAt: t.accessExpiresAt,
          status: "active",
        };
      }),
    ),
  });
}