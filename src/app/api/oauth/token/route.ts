import { db } from "@/lib/db";
import { generateToken, hashMcpSecret, hashToken, verifyPkceS256 } from "@/lib/mcp/auth";
import { DEFAULT_MCP_SCOPES } from "@/lib/mcp/scopes";

export const dynamic = "force-dynamic";

const ACCESS_TTL_MS = 60 * 60 * 1000;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function form(req: Request): Promise<Record<string, string>> {
  return req
    .text()
    .then((t) => Object.fromEntries(new URLSearchParams(t).entries()));
}

export async function POST(req: Request) {
  const params = await form(req);
  const grantType = params.grant_type;

  if (grantType === "authorization_code") {
    const code = params.code;
    const codeVerifier = params.code_verifier;
    const clientId = params.client_id;
    const redirectUri = params.redirect_uri;
    if (!code || !codeVerifier || !clientId || !redirectUri) {
      return Response.json({ error: "invalid_request" }, { status: 400 });
    }

    const codeHash = hashToken(code);
    const row = await db.mcpOAuthCode.findUnique({ where: { codeHash } });
    if (!row || row.usedAt || row.expiresAt < new Date()) {
      return Response.json({ error: "invalid_grant" }, { status: 400 });
    }
    if (row.clientId !== clientId || row.redirectUri !== redirectUri) {
      return Response.json({ error: "invalid_grant" }, { status: 400 });
    }
    if (row.codeChallengeMethod !== "S256" || !verifyPkceS256(codeVerifier, row.codeChallenge)) {
      return Response.json({ error: "invalid_grant" }, { status: 400 });
    }

    const access = generateToken();
    const refresh = generateToken();
    const accessExpiresAt = new Date(Date.now() + ACCESS_TTL_MS);
    const refreshExpiresAt = new Date(Date.now() + REFRESH_TTL_MS);

    await db.$transaction([
      db.mcpOAuthCode.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
      db.mcpOAuthToken.create({
        data: {
          accessTokenHash: hashMcpSecret(access),
          refreshTokenHash: hashMcpSecret(refresh),
          clientId: row.clientId,
          userId: row.userId,
          tenantId: row.tenantId,
          scopes: row.scopes.length ? row.scopes : [...DEFAULT_MCP_SCOPES],
          accessExpiresAt,
          refreshExpiresAt,
        },
      }),
    ]);

    return Response.json({
      access_token: access,
      token_type: "Bearer",
      expires_in: Math.floor(ACCESS_TTL_MS / 1000),
      refresh_token: refresh,
      scope: (row.scopes.length ? row.scopes : DEFAULT_MCP_SCOPES).join(" "),
    });
  }

  if (grantType === "refresh_token") {
    const refresh = params.refresh_token;
    const clientId = params.client_id;
    if (!refresh || !clientId) {
      return Response.json({ error: "invalid_request" }, { status: 400 });
    }

    const refreshHash = hashMcpSecret(refresh);
    const existing = await db.mcpOAuthToken.findUnique({ where: { refreshTokenHash: refreshHash } });
    if (!existing || existing.revokedAt || existing.clientId !== clientId) {
      return Response.json({ error: "invalid_grant" }, { status: 400 });
    }
    if (existing.refreshExpiresAt && existing.refreshExpiresAt < new Date()) {
      return Response.json({ error: "invalid_grant" }, { status: 400 });
    }

    const newAccess = generateToken();
    const newRefresh = generateToken();
    const accessExpiresAt = new Date(Date.now() + ACCESS_TTL_MS);
    const refreshExpiresAt = new Date(Date.now() + REFRESH_TTL_MS);

    await db.$transaction([
      db.mcpOAuthToken.update({
        where: { id: existing.id },
        data: { revokedAt: new Date(), refreshTokenHash: null },
      }),
      db.mcpOAuthToken.create({
        data: {
          accessTokenHash: hashMcpSecret(newAccess),
          refreshTokenHash: hashMcpSecret(newRefresh),
          clientId: existing.clientId,
          userId: existing.userId,
          tenantId: existing.tenantId,
          scopes: existing.scopes,
          divisionScope: existing.divisionScope,
          accessExpiresAt,
          refreshExpiresAt,
        },
      }),
    ]);

    return Response.json({
      access_token: newAccess,
      token_type: "Bearer",
      expires_in: Math.floor(ACCESS_TTL_MS / 1000),
      refresh_token: newRefresh,
      scope: existing.scopes.join(" "),
    });
  }

  return Response.json({ error: "unsupported_grant_type" }, { status: 400 });
}