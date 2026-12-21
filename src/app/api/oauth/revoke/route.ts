import { db } from "@/lib/db";
import { hashMcpSecret } from "@/lib/mcp/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const params = Object.fromEntries(new URLSearchParams(await req.text()).entries());
  const token = params.token;
  if (!token) return new Response(null, { status: 200 });

  const hash = hashMcpSecret(token);
  const [access, refresh] = await Promise.all([
    db.mcpOAuthToken.findUnique({ where: { accessTokenHash: hash } }),
    db.mcpOAuthToken.findUnique({ where: { refreshTokenHash: hash } }),
  ]);
  const row = access ?? refresh;
  if (row) {
    await db.mcpOAuthToken.update({
      where: { id: row.id },
      data: { revokedAt: new Date(), refreshTokenHash: row.refreshTokenHash ? null : undefined },
    });
  }
  return new Response(null, { status: 200 });
}