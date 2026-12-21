import { NextResponse } from "next/server";
import type { ContextCategory } from "@prisma/client";
import { db } from "@/lib/db";
import { adminApiScope, isScopeError, recordContextAdminAudit } from "../../context/admin-scope";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: Ctx) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const { user, tenant } = scope;
  const { id } = await ctx.params;
  const draft = await db.sopDraft.findFirst({ where: { id, tenantId: tenant.id } });
  if (!draft) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });

  const body = await request.json();
  const action = String(body.action ?? "save");

  if (action === "save") {
    const updated = await db.sopDraft.update({
      where: { id },
      data: {
        title: body.title != null ? String(body.title) : undefined,
        slug: body.slug != null ? String(body.slug) : undefined,
        targetCategory: body.targetCategory ? (String(body.targetCategory) as ContextCategory) : undefined,
        division: body.division !== undefined ? (body.division ? String(body.division) : null) : undefined,
        proposedSummary: body.proposedSummary != null ? String(body.proposedSummary) : undefined,
        proposedMarkdown: body.proposedMarkdown != null ? String(body.proposedMarkdown) : undefined,
      },
    });
    return NextResponse.json({ ok: true, draft: updated });
  }

  if (action === "reject") {
    const updated = await db.sopDraft.update({
      where: { id },
      data: {
        status: "REJECTED",
        reviewNotes: String(body.reviewNotes ?? ""),
        reviewedByUserId: user.id,
        reviewedAt: new Date(),
      },
    });
    await recordContextAdminAudit(user, tenant.id, "sop_draft_rejected", id, undefined, undefined);
    return NextResponse.json({ ok: true, draft: updated });
  }

  if (action === "approve") {
    const slugRaw = String(body.slug ?? draft.slug ?? draft.title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    const slug = slugRaw || `sop-${id.slice(0, 8)}`;
    const markdown = String(body.proposedMarkdown ?? draft.proposedMarkdown);
    const title = String(body.title ?? draft.title);
    const category = (body.targetCategory ?? draft.targetCategory) as ContextCategory;

    const entry = await db.$transaction(async (tx) => {
      const published = await tx.contextEntry.upsert({
        where: { tenantId_slug: { tenantId: tenant.id, slug } },
        create: {
          tenantId: tenant.id,
          slug,
          category,
          title,
          summary: String(body.proposedSummary ?? draft.proposedSummary ?? ""),
          contentMarkdown: markdown,
          division: draft.division,
          hubspotObjectType: draft.hubspotObjectType,
          source: "SOP_DRAFT",
          adminEdited: true,
          isActive: true,
          updatedById: user.id,
        },
        update: {
          title,
          summary: String(body.proposedSummary ?? draft.proposedSummary ?? ""),
          contentMarkdown: markdown,
          category,
          source: "SOP_DRAFT",
          adminEdited: true,
          isActive: true,
          updatedById: user.id,
        },
      });
      await tx.sopDraft.update({
        where: { id },
        data: {
          status: "APPROVED",
          publishedContextEntryId: published.id,
          reviewedByUserId: user.id,
          reviewedAt: new Date(),
          reviewNotes: String(body.reviewNotes ?? ""),
        },
      });
      return published;
    });

    await recordContextAdminAudit(user, tenant.id, "sop_draft_approved", id, undefined, { contextEntryId: entry.id });
    return NextResponse.json({ ok: true, entry });
  }

  return NextResponse.json({ ok: false, error: "invalid_action" }, { status: 400 });
}