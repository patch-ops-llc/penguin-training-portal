import { getCurrentUser } from "@/lib/auth";
import { createMcpApiKey } from "@/lib/mcp/auth";
import { DEFAULT_MCP_SCOPES, MCP_SCOPES } from "@/lib/mcp/scopes";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Session-authenticated API key minting (E2E + future /connect UI). */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  let body: { name?: string; tenantId?: string; scopes?: string[]; divisionScope?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  let tenantId = body.tenantId ?? user.tenantId;
  if (user.role === "PENGUIN_ADMIN" && body.tenantId) tenantId = body.tenantId;
  if (!tenantId && user.role === "PENGUIN_ADMIN") {
    const amico = await db.tenant.findUnique({ where: { slug: "amico" } });
    tenantId = amico?.id ?? null;
  }
  if (!tenantId) return Response.json({ error: "tenant_required" }, { status: 400 });

  if (user.role !== "PENGUIN_ADMIN" && user.tenantId !== tenantId) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const tenant = await db.tenant.findUnique({ where: { id: tenantId } });
  if (!tenant || tenant.status !== "ACTIVE") return Response.json({ error: "invalid_tenant" }, { status: 400 });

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