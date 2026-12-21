import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adminApiScope, isScopeError, recordContextAdminAudit } from "../../../admin-scope";

type Ctx = { params: Promise<{ logId: string }> };

export async function POST(request: Request, ctx: Ctx) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const { user, tenant } = scope;
  const { logId } = await ctx.params;

  const log = await db.mcpQueryLog.findFirst({ where: { id: logId, tenantId: tenant.id, zeroHit: true } });
  if (!log) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });

  const draft = await db.sopDraft.create({
    data: {
      tenantId: tenant.id,
      proposedByUserId: user.id,
      sourceQueryLogId: log.id,
      title: `Fill gap: ${(log.queryText ?? log.toolName).slice(0, 80)}`,
      targetCategory: "GUARDRAIL_RULE",
      division: log.division,
      hubspotObjectType: log.hubspotObjectType,
      proposedSummary: `Gap from MCP ${log.toolName}`,
      proposedMarkdown: `## Missing context\n\n**Query:** ${log.queryText ?? "(empty)"}\n\n**Tool:** ${log.toolName}\n\n## Draft your SOP here`,
      rationale: "Created from zero-hit telemetry",
      status: "PENDING_REVIEW",
    },
  });

  await recordContextAdminAudit(user, tenant.id, "sop_draft_from_gap", draft.id, undefined, { queryLogId: logId });
  return NextResponse.json({ ok: true, draft }, { status: 201 });
}