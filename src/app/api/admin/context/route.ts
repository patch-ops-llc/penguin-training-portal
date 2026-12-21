import { NextResponse } from "next/server";
import type { ContextCategory, ContextSource, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { adminApiScope, isScopeError, recordContextAdminAudit } from "./admin-scope";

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

function slugify(raw: string) {
  const s = raw.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return s || `entry-${Date.now().toString(36)}`;
}

export async function GET(request: Request) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const { tenant } = scope;
  const url = new URL(request.url);
  const category = url.searchParams.get("category");
  const division = url.searchParams.get("division");
  const source = url.searchParams.get("source");
  const active = url.searchParams.get("active");
  const q = url.searchParams.get("q")?.trim();

  const where: Prisma.ContextEntryWhereInput = { tenantId: tenant.id };
  if (category && CATEGORIES.has(category)) where.category = category as ContextCategory;
  if (division) where.division = division;
  if (source) where.source = source as ContextSource;
  if (active === "true") where.isActive = true;
  if (active === "false") where.isActive = false;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
      { summary: { contains: q, mode: "insensitive" } },
    ];
  }

  const rows = await db.contextEntry.findMany({
    where,
    orderBy: [{ category: "asc" }, { title: "asc" }],
    take: 500,
  });
  return NextResponse.json({ ok: true, entries: rows, tenantSlug: tenant.slug });
}

export async function POST(request: Request) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const { user, tenant } = scope;
  const body = await request.json();

  const category = String(body.category ?? "");
  const title = String(body.title ?? "").trim();
  const slug = slugify(String(body.slug ?? title));
  if (!CATEGORIES.has(category) || !title) {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  let structuredData: Prisma.InputJsonValue | undefined;
  if (body.structuredData != null) {
    structuredData = typeof body.structuredData === "string" ? JSON.parse(body.structuredData) : body.structuredData;
  }

  const row = await db.contextEntry.create({
    data: {
      tenantId: tenant.id,
      slug,
      category: category as ContextCategory,
      title,
      summary: String(body.summary ?? ""),
      contentMarkdown: String(body.contentMarkdown ?? ""),
      structuredData,
      division: body.division ? String(body.division) : null,
      hubspotObjectType: body.hubspotObjectType ? String(body.hubspotObjectType) : null,
      hubspotInternalId: body.hubspotInternalId ? String(body.hubspotInternalId) : null,
      tags: Array.isArray(body.tags) ? body.tags.map(String) : [],
      source: "MANUAL",
      adminEdited: true,
      isActive: body.isActive !== false,
      updatedById: user.id,
    },
  });

  await recordContextAdminAudit(user, tenant.id, "context_entry_created", row.id, undefined, { slug: row.slug, title: row.title });
  return NextResponse.json({ ok: true, entry: row }, { status: 201 });
}