import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adminApiScope, isScopeError } from "../admin-scope";

export async function GET(request: Request) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const { tenant } = scope;

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const logs = await db.mcpQueryLog.findMany({
    where: { tenantId: tenant.id, createdAt: { gte: since } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const total = logs.length;
  const zeroHits = logs.filter((l) => l.zeroHit);
  const avgLatency = total ? Math.round(logs.reduce((s, l) => s + l.latencyMs, 0) / total) : 0;

  const byTool: Record<string, number> = {};
  const byClient: Record<string, number> = {};
  const byDivision: Record<string, number> = {};
  for (const l of logs) {
    byTool[l.toolName] = (byTool[l.toolName] ?? 0) + 1;
    const c = l.clientName ?? "unknown";
    byClient[c] = (byClient[c] ?? 0) + 1;
    if (l.division) byDivision[l.division] = (byDivision[l.division] ?? 0) + 1;
  }

  return NextResponse.json({
    ok: true,
    summary: {
      total,
      zeroHitCount: zeroHits.length,
      zeroHitRate: total ? zeroHits.length / total : 0,
      avgLatencyMs: avgLatency,
      byTool,
      byClient,
      byDivision,
    },
    recent: logs.slice(0, 50),
  });
}