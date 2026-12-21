import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adminApiScope, isScopeError } from "../admin-scope";

export async function GET(request: Request) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const { tenant } = scope;

  const gaps = await db.mcpQueryLog.findMany({
    where: { tenantId: tenant.id, zeroHit: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json({ ok: true, gaps });
}