import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const token = await db.mcpOAuthToken.findUnique({ where: { id } });
  if (!token) return Response.json({ error: "not_found" }, { status: 404 });
  if (token.userId !== user.id && user.role !== "PENGUIN_ADMIN") {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  await db.mcpOAuthToken.update({
    where: { id },
    data: { revokedAt: new Date(), refreshTokenHash: token.refreshTokenHash ? null : undefined },
  });
  return Response.json({ ok: true });
}