import type { ContextCategory, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { McpAuthContext } from "@/lib/mcp/auth";

export type SearchHit = {
  kind: "context" | "knowledge" | "curriculum";
  id: string;
  slug: string;
  title: string;
  summary: string;
  category?: string;
  division?: string | null;
};

function divisionFilter(ctx: McpAuthContext): Prisma.ContextEntryWhereInput | undefined {
  const d = ctx.divisionScope ?? ctx.user.division;
  if (!d) return undefined;
  return { OR: [{ division: null }, { division: d }] };
}

export async function getWorkspaceOverview(ctx: McpAuthContext) {
  const entry = await db.contextEntry.findFirst({
    where: {
      tenantId: ctx.tenantId,
      category: "WORKSPACE_OVERVIEW",
      isActive: true,
      slug: { contains: "overview" },
    },
    orderBy: { updatedAt: "desc" },
  });
  if (!entry) {
    return db.contextEntry.findFirst({
      where: { tenantId: ctx.tenantId, category: "WORKSPACE_OVERVIEW", isActive: true },
    });
  }
  return entry;
}

export async function searchContext(
  ctx: McpAuthContext,
  query: string,
  opts?: { division?: string; limit?: number },
): Promise<SearchHit[]> {
  const q = query.trim();
  const limit = Math.min(opts?.limit ?? 20, 50);
  if (!q) return [];

  const div = opts?.division ?? ctx.divisionScope ?? undefined;
  const hits: SearchHit[] = [];

  const textOr: Prisma.ContextEntryWhereInput[] = [
    { title: { contains: q, mode: "insensitive" } },
    { summary: { contains: q, mode: "insensitive" } },
    { contentMarkdown: { contains: q, mode: "insensitive" } },
    { tags: { has: q.toLowerCase() } },
  ];
  const ctxWhere: Prisma.ContextEntryWhereInput = {
    tenantId: ctx.tenantId,
    isActive: true,
    AND: [
      { OR: textOr },
      ...(div ? [{ OR: [{ division: null }, { division: div }] }] : []),
    ],
  };

  const contextRows = await db.contextEntry.findMany({
    where: ctxWhere,
    take: limit,
    orderBy: { updatedAt: "desc" },
    select: { id: true, slug: true, title: true, summary: true, category: true, division: true },
  });
  for (const r of contextRows) {
    hits.push({
      kind: "context",
      id: r.id,
      slug: r.slug,
      title: r.title,
      summary: r.summary,
      category: r.category,
      division: r.division,
    });
  }

  const knowTextOr: Prisma.KnowledgeDocumentWhereInput[] = [
    { title: { contains: q, mode: "insensitive" } },
    { summary: { contains: q, mode: "insensitive" } },
    { contentMarkdown: { contains: q, mode: "insensitive" } },
  ];
  const knowWhere: Prisma.KnowledgeDocumentWhereInput = {
    tenantId: ctx.tenantId,
    AND: [{ OR: knowTextOr }, ...(div ? [{ OR: [{ division: null }, { division: div }] }] : [])],
  };
  const docs = await db.knowledgeDocument.findMany({
    where: knowWhere,
    take: Math.max(0, limit - hits.length),
    orderBy: { sortOrder: "asc" },
    select: { id: true, slug: true, title: true, summary: true, category: true, division: true },
  });
  for (const d of docs) {
    hits.push({
      kind: "knowledge",
      id: d.id,
      slug: d.slug,
      title: d.title,
      summary: d.summary,
      category: d.category,
      division: d.division,
    });
  }

  return hits.slice(0, limit);
}

export async function getPipelineStageRules(ctx: McpAuthContext, pipelineOrDivision?: string) {
  const where: Prisma.ContextEntryWhereInput = {
    tenantId: ctx.tenantId,
    category: "PIPELINE_STAGE_RULE",
    isActive: true,
    ...divisionFilter(ctx),
  };
  if (pipelineOrDivision) {
    where.OR = [
      { title: { contains: pipelineOrDivision, mode: "insensitive" } },
      { division: { equals: pipelineOrDivision, mode: "insensitive" } },
      { slug: { contains: pipelineOrDivision.toLowerCase().replace(/\s+/g, "-") } },
    ];
  }
  return db.contextEntry.findMany({ where, orderBy: [{ division: "asc" }, { title: "asc" }] });
}

export async function getQuotingPlaybook(ctx: McpAuthContext, division: string) {
  return db.contextEntry.findFirst({
    where: {
      tenantId: ctx.tenantId,
      category: "QUOTING_PLAYBOOK",
      isActive: true,
      division: { equals: division, mode: "insensitive" },
    },
  });
}

export async function getObjectSchema(ctx: McpAuthContext, objectType: string) {
  const normalized = objectType.trim();
  return db.contextEntry.findMany({
    where: {
      tenantId: ctx.tenantId,
      isActive: true,
      category: { in: ["CUSTOM_OBJECT_SCHEMA", "PROPERTY_DEFINITION"] },
      OR: [
        { hubspotObjectType: { equals: normalized, mode: "insensitive" } },
        { title: { contains: normalized, mode: "insensitive" } },
        { slug: { contains: normalized.toLowerCase().replace(/\s+/g, "-") } },
      ],
    },
    orderBy: { title: "asc" },
  });
}

export async function readKnowledgeDocument(ctx: McpAuthContext, slug: string) {
  return db.knowledgeDocument.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenantId, slug } },
  });
}

export async function readContextBySlug(ctx: McpAuthContext, slug: string) {
  return db.contextEntry.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenantId, slug } },
  });
}

export async function listContextResources(ctx: McpAuthContext) {
  return db.contextEntry.findMany({
    where: { tenantId: ctx.tenantId, isActive: true },
    select: { slug: true, title: true, category: true, division: true },
    orderBy: [{ category: "asc" }, { title: "asc" }],
    take: 500,
  });
}

export async function listMcpPrompts(ctx: McpAuthContext) {
  return db.mcpPromptTemplate.findMany({
    where: { tenantId: ctx.tenantId, isActive: true },
    orderBy: { title: "asc" },
  });
}

export async function getMcpPrompt(ctx: McpAuthContext, slug: string, args: Record<string, string>) {
  const tmpl = await db.mcpPromptTemplate.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenantId, slug } },
  });
  if (!tmpl || !tmpl.isActive) return null;
  let body = tmpl.templateBody;
  for (const [key, value] of Object.entries(args)) {
    body = body.replaceAll(`{{${key}}}`, value);
  }
  return { template: tmpl, rendered: body };
}

export async function logMcpQuery(
  ctx: McpAuthContext,
  input: {
    toolName: string;
    queryText?: string;
    division?: string;
    hubspotObjectType?: string;
    resultCount: number;
    zeroHit: boolean;
    latencyMs: number;
    metadata?: Prisma.InputJsonValue;
  },
) {
  return db.mcpQueryLog.create({
    data: {
      tenantId: ctx.tenantId,
      userId: ctx.userId,
      authMethod: ctx.authMethod,
      clientName: ctx.clientName,
      toolName: input.toolName,
      queryText: input.queryText,
      division: input.division,
      hubspotObjectType: input.hubspotObjectType,
      resultCount: input.resultCount,
      zeroHit: input.zeroHit,
      latencyMs: input.latencyMs,
      metadata: input.metadata,
    },
  });
}

export async function createSopDraft(
  ctx: McpAuthContext,
  input: {
    title: string;
    targetCategory: ContextCategory;
    proposedMarkdown: string;
    division?: string;
    hubspotObjectType?: string;
    proposedSummary?: string;
    rationale?: string;
    sourceQueryLogId?: string;
    slug?: string;
    proposedStructuredData?: Prisma.InputJsonValue;
  },
) {
  return db.sopDraft.create({
    data: {
      tenantId: ctx.tenantId,
      proposedByUserId: ctx.userId,
      sourceQueryLogId: input.sourceQueryLogId,
      title: input.title,
      slug: input.slug,
      targetCategory: input.targetCategory,
      division: input.division,
      hubspotObjectType: input.hubspotObjectType,
      proposedSummary: input.proposedSummary,
      proposedMarkdown: input.proposedMarkdown,
      proposedStructuredData: input.proposedStructuredData,
      rationale: input.rationale,
      status: "PENDING_REVIEW",
    },
  });
}