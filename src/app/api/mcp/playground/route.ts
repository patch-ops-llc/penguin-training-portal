import { performance } from "node:perf_hooks";
import type { User } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import type { McpAuthContext } from "@/lib/mcp/auth";
import { handleMcpJsonRpc } from "@/lib/mcp/server";
import { resolveConnectTenant } from "@/app/connect/resolve-tenant";

export const dynamic = "force-dynamic";

const PLAYGROUND_SCOPES = ["context:read", "telemetry:write", "sop:draft"];

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  let body: {
    tenantId?: string;
    tenant?: string;
    kind?: "tool" | "prompt";
    name?: string;
    arguments?: Record<string, unknown>;
  };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const resolved = await resolveConnectTenant(user, { tenantId: body.tenantId, tenantSlug: body.tenant });
  if ("error" in resolved) return Response.json({ error: resolved.error }, { status: resolved.status });

  const dbUser = await db.user.findUnique({ where: { id: user.id } });
  const tenantRow = await db.tenant.findUnique({ where: { id: resolved.tenant.id } });
  if (!dbUser || !tenantRow) return Response.json({ error: "invalid_tenant" }, { status: 400 });

  const ctx: McpAuthContext = {
    authMethod: "SESSION",
    userId: user.id,
    tenantId: resolved.tenant.id,
    scopes: PLAYGROUND_SCOPES,
    divisionScope: user.division,
    clientName: "penguin-connect-playground",
    user: dbUser as Pick<User, "id" | "email" | "role" | "status" | "tenantId" | "division">,
    tenant: tenantRow,
  };

  const kind = body.kind ?? "tool";
  const name = body.name ?? "";
  const args = body.arguments ?? {};

  const started = performance.now();
  const method = kind === "prompt" ? "prompts/get" : "tools/call";
  const params =
    kind === "prompt"
      ? { name, arguments: args }
      : { name, arguments: args };

  const rpc = await handleMcpJsonRpc(ctx, { jsonrpc: "2.0", id: 1, method, params });
  const latencyMs = Math.round(performance.now() - started);

  return Response.json({ ...rpc, latencyMs });
}