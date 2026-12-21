import { getCurrentUser } from "@/lib/auth";
import { createMcpApiKey } from "@/lib/mcp/auth";
import { DEFAULT_MCP_SCOPES, MCP_SCOPES } from "@/lib/mcp/scopes";
import { db } from "@/lib/db";
import { resolveConnectTenant } from "@/app/connect/resolve-tenant";

export const dynamic = "force-dynamic";

function serializeKey(row: {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  divisionScope: string | null;
  createdAt: Date;
  lastUsedAt: Date | null;
  revokedAt: Date | null;
}) {
  return {
    id: row.id,
    name: row.name,
    keyPrefix: row.keyPrefix,
    scopes: row.scopes,
    divisionScope: row.divisionScope,
    createdAt: row.createdAt.toISOString(),
    lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
    revokedAt: row.revokedAt?.toISOString() ?? null,
  };
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const resolved = await resolveConnectTenant(user, {
    tenantId: url.searchParams.get("tenantId"),
    tenantSlug: url.searchParams.get("tenant"),
  });
  if ("error" in resolved) return Response.json({ error: resolved.error }, { status: resolved.status });

  const rows = await db.mcpApiKey.findMany({
    where: { userId: user.id, tenantId: resolved.tenant.id },
    orderBy: { createdAt: "desc" },
  });

  return Response.json({ keys: rows.map(serializeKey), tenantId: resolved.tenant.id });
}

/** Session-authenticated API key minting (E2E + /connect UI). */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  let body: { name?: string; tenantId?: string; scopes?: string[]; divisionScope?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const resolved = await resolveConnectTenant(user, { tenantId: body.tenantId });
  if ("error" in resolved) return Response.json({ error: resolved.error }, { status: resolved.status });
  const tenantId = resolved.tenant.id;

  const scopes = (body.scopes?.length ? body.scopes : [...DEFAULT_MCP_SCOPES, "sop:draft"]).filter((s) =>
    (MCP_SCOPES as readonly string[]).includes(s),
  );

  const created = await createMcpApiKey({
    tenantId,
    userId: user.id,
    name: body.name ?? "MCP API key",
    scopes,
    divisionScope: body.divisionScope,
  });

  return Response.json({
    id: created.id,
    prefix: created.prefix,
    apiKey: created.plaintext,
    scopes,
    tenantId,
  });
}