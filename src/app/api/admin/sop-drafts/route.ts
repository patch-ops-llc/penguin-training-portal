import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adminApiScope, isScopeError } from "../context/admin-scope";

export async function GET(request: Request) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const where: { tenantId: string; status?: "PENDING_REVIEW" | "APPROVED" | "REJECTED" } = { tenantId: scope.tenant.id };
  if (status === "PENDING_REVIEW" || status === "APPROVED" || status === "REJECTED") where.status = status;

  const drafts = await db.sopDraft.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { proposedBy: { select: { email: true, name: true } } },
  });
  return NextResponse.json({ ok: true, drafts });
}