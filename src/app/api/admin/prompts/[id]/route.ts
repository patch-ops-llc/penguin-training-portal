import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { adminApiScope, isScopeError, recordContextAdminAudit } from "../../context/admin-scope";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: Ctx) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const { user, tenant } = scope;
  const { id } = await ctx.params;
  const existing = await db.mcpPromptTemplate.findFirst({ where: { id, tenantId: tenant.id } });
  if (!existing) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });

  const body = await request.json();
  const data: Prisma.McpPromptTemplateUpdateInput = {
    adminEdited: true,
    updatedBy: { connect: { id: user.id } },
  };
  if (body.title != null) data.title = String(body.title);
  if (body.description != null) data.description = String(body.description);
  if (body.templateBody != null) data.templateBody = String(body.templateBody);
  if (body.division !== undefined) data.division = body.division ? String(body.division) : null;
  if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
  if (body.argumentsSchema != null) {
    data.argumentsSchema =
      typeof body.argumentsSchema === "string" ? JSON.parse(body.argumentsSchema) : body.argumentsSchema;
  }

  const row = await db.mcpPromptTemplate.update({ where: { id }, data });
  await recordContextAdminAudit(user, tenant.id, "mcp_prompt_updated", id, undefined, { slug: row.slug });
  return NextResponse.json({ ok: true, prompt: row });
}

export async function DELETE(request: Request, ctx: Ctx) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const { user, tenant } = scope;
  const { id } = await ctx.params;
  const existing = await db.mcpPromptTemplate.findFirst({ where: { id, tenantId: tenant.id } });
  if (!existing) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  await db.mcpPromptTemplate.delete({ where: { id } });
  await recordContextAdminAudit(user, tenant.id, "mcp_prompt_deleted", id, { slug: existing.slug }, undefined);
  return NextResponse.json({ ok: true });
}