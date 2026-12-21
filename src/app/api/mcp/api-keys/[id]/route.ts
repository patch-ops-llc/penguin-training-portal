import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { canManageKey } from "@/app/connect/resolve-tenant";

export const dynamic = "force-dynamic";

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const key = await db.mcpApiKey.findUnique({ where: { id } });
  if (!key) return Response.json({ error: "not_found" }, { status: 404 });

  if (!canManageKey(user, key)) return Response.json({ error: "forbidden" }, { status: 403 });

  await db.mcpApiKey.update({ where: { id }, data: { revokedAt: new Date() } });
  return Response.json({ ok: true });
}