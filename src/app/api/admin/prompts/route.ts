import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { adminApiScope, isScopeError, recordContextAdminAudit } from "../context/admin-scope";

function slugify(raw: string) {
  return raw.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `prompt-${Date.now().toString(36)}`;
}

export async function GET(request: Request) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const rows = await db.mcpPromptTemplate.findMany({
    where: { tenantId: scope.tenant.id },
    orderBy: { title: "asc" },
  });
  return NextResponse.json({ ok: true, prompts: rows });
}

export async function POST(request: Request) {
  const scope = await adminApiScope(request);
  if (isScopeError(scope)) return scope;
  const { user, tenant } = scope;
  const body = await request.json();
  const title = String(body.title ?? "").trim();
  const slug = slugify(String(body.slug ?? title));
  if (!title) return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });

  let argumentsSchema: Prisma.InputJsonValue = {};
  if (body.argumentsSchema != null) {
    argumentsSchema =
      typeof body.argumentsSchema === "string" ? JSON.parse(body.argumentsSchema) : body.argumentsSchema;
  }

  const row = await db.mcpPromptTemplate.create({
    data: {
      tenantId: tenant.id,
      slug,
      title,
      description: String(body.description ?? ""),
      division: body.division ? String(body.division) : null,
      argumentsSchema,
      templateBody: String(body.templateBody ?? ""),
      isActive: body.isActive !== false,
      adminEdited: true,
      updatedById: user.id,
    },
  });
  await recordContextAdminAudit(user, tenant.id, "mcp_prompt_created", row.id, undefined, { slug });
  return NextResponse.json({ ok: true, prompt: row }, { status: 201 });
}