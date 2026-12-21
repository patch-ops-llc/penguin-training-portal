import { NextResponse } from "next/server";
import type { ContextCategory, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { adminApiScope, isScopeError, recordContextAdminAudit } from "../admin-scope";

const CATEGORIES = new Set<string>([
  "WORKSPACE_OVERVIEW",
  "PIPELINE_STAGE_RULE",
  "CUSTOM_OBJECT_SCHEMA",
  "PROPERTY_DEFINITION",
  "QUOTING_PLAYBOOK",
  "GUARDRAIL_RULE",
  "ASSOCIATION_RULE",
  "WORKFLOW_AUTOMATION",
  "GLOSSARY_TERM",
]);

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: Ctx) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const { user, tenant } = scope;
  const { id } = await ctx.params;
  const existing = await db.contextEntry.findFirst({ where: { id, tenantId: tenant.id } });
  if (!existing) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });

  const body = await request.json();
  const data: Prisma.ContextEntryUpdateInput = {
    adminEdited: true,
    updatedBy: { connect: { id: user.id } },
  };
  if (body.title != null) data.title = String(body.title);
  if (body.summary != null) data.summary = String(body.summary);
  if (body.contentMarkdown != null) data.contentMarkdown = String(body.contentMarkdown);
  if (body.category != null && CATEGORIES.has(String(body.category))) data.category = String(body.category) as ContextCategory;
  if (body.division !== undefined) data.division = body.division ? String(body.division) : null;
  if (body.hubspotObjectType !== undefined) data.hubspotObjectType = body.hubspotObjectType ? String(body.hubspotObjectType) : null;
  if (body.hubspotInternalId !== undefined) data.hubspotInternalId = body.hubspotInternalId ? String(body.hubspotInternalId) : null;
  if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
  if (body.tags) data.tags = Array.isArray(body.tags) ? body.tags.map(String) : existing.tags;
  if (body.structuredData != null) {
    data.structuredData =
      typeof body.structuredData === "string" ? JSON.parse(body.structuredData) : body.structuredData;
  }

  const row = await db.contextEntry.update({ where: { id }, data });
  await recordContextAdminAudit(user, tenant.id, "context_entry_updated", id, { title: existing.title }, { title: row.title });
  return NextResponse.json({ ok: true, entry: row });
}

export async function DELETE(request: Request, ctx: Ctx) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const { user, tenant } = scope;
  const { id } = await ctx.params;
  const existing = await db.contextEntry.findFirst({ where: { id, tenantId: tenant.id } });
  if (!existing) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  await db.contextEntry.delete({ where: { id } });
  await recordContextAdminAudit(user, tenant.id, "context_entry_deleted", id, { slug: existing.slug }, undefined);
  return NextResponse.json({ ok: true });
}