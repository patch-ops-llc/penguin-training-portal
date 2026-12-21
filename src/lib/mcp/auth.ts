import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { McpAuthMethod, Tenant, User } from "@prisma/client";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { generateToken, hashToken, safeEqual } from "@/lib/tokens";
import { hasScope } from "@/lib/mcp/scopes";

export const MCP_API_KEY_PREFIX = "ptp_ctx_";

export type McpAuthContext = {
  authMethod: McpAuthMethod;
  userId: string;
  tenantId: string;
  scopes: string[];
  divisionScope: string | null;
  clientName: string | null;
  user: Pick<User, "id" | "email" | "role" | "status" | "tenantId" | "division">;
  tenant: Pick<Tenant, "id" | "slug" | "name" | "status">;
};

export function hashMcpSecret(value: string): string {
  return createHash("sha256").update(`${env.sessionSecret}:mcp:${value}`).digest("hex");
}

export function mcpWwwAuthenticateHeader(): string {
  const meta = `${env.appUrl}/.well-known/oauth-protected-resource`;
  return `Bearer realm="Penguin Context Layer", resource_metadata="${meta}", scope="context:read telemetry:write sop:draft"`;
}

function bearerFromRequest(req: Request): string | null {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  return auth.slice(7).trim();
}

async function loadActiveTenantUser(
  userId: string,
  tenantId: string,
): Promise<{ user: User; tenant: Tenant } | null> {
  const user = await db.user.findUnique({ where: { id: userId }, include: { tenant: true } });
  if (!user || user.status !== "ACTIVE") return null;
  const tenant = await db.tenant.findUnique({ where: { id: tenantId } });
  if (!tenant || tenant.status !== "ACTIVE") return null;
  if (user.role !== "PENGUIN_ADMIN" && user.tenantId !== tenantId) return null;
  return { user, tenant };
}

export async function authenticateMcpRequest(req: Request): Promise<McpAuthContext | null> {
  const token = bearerFromRequest(req);
  if (!token) return null;

  if (token.startsWith(MCP_API_KEY_PREFIX)) {
    const keyHash = hashMcpSecret(token);
    const row = await db.mcpApiKey.findUnique({
      where: { keyHash },
      include: { user: true, tenant: true },
    });
    if (!row || row.revokedAt) return null;
    if (row.expiresAt && row.expiresAt < new Date()) return null;
    const pair = await loadActiveTenantUser(row.userId, row.tenantId);
    if (!pair) return null;
    await db.mcpApiKey.update({ where: { id: row.id }, data: { lastUsedAt: new Date() } });
    return {
      authMethod: "API_KEY",
      userId: row.userId,
      tenantId: row.tenantId,
      scopes: row.scopes,
      divisionScope: row.divisionScope,
      clientName: row.name,
      user: pair.user,
      tenant: pair.tenant,
    };
  }

  const accessHash = hashMcpSecret(token);
  const oauth = await db.mcpOAuthToken.findUnique({ where: { accessTokenHash: accessHash } });
  if (!oauth || oauth.revokedAt || oauth.accessExpiresAt < new Date()) return null;
  const pair = await loadActiveTenantUser(oauth.userId, oauth.tenantId);
  if (!pair) return null;
  await db.mcpOAuthToken.update({ where: { id: oauth.id }, data: { lastUsedAt: new Date() } });
  const client = await db.mcpOAuthClient.findUnique({ where: { id: oauth.clientId } });
  return {
    authMethod: "OAUTH",
    userId: oauth.userId,
    tenantId: oauth.tenantId,
    scopes: oauth.scopes,
    divisionScope: oauth.divisionScope,
    clientName: client?.clientName ?? oauth.clientId,
    user: pair.user,
    tenant: pair.tenant,
  };
}

export function assertMcpScope(ctx: McpAuthContext, scope: string): void {
  if (!hasScope(ctx.scopes, scope)) {
    throw new McpScopeError(scope);
  }
}

export class McpScopeError extends Error {
  constructor(scope: string) {
    super(`Missing required scope: ${scope}`);
    this.name = "McpScopeError";
  }
}

export type CreatedMcpApiKey = { id: string; plaintext: string; prefix: string };

export async function createMcpApiKey(input: {
  tenantId: string;
  userId: string;
  name: string;
  scopes: string[];
  divisionScope?: string | null;
  expiresAt?: Date | null;
}): Promise<CreatedMcpApiKey> {
  const suffix = randomBytes(24).toString("base64url");
  const plaintext = `${MCP_API_KEY_PREFIX}${suffix}`;
  const keyHash = hashMcpSecret(plaintext);
  const keyPrefix = plaintext.slice(0, 16);
  const row = await db.mcpApiKey.create({
    data: {
      tenantId: input.tenantId,
      userId: input.userId,
      name: input.name,
      keyPrefix,
      keyHash,
      scopes: input.scopes,
      divisionScope: input.divisionScope ?? null,
      expiresAt: input.expiresAt ?? null,
    },
  });
  return { id: row.id, plaintext, prefix: keyPrefix };
}

export function verifyPkceS256(codeVerifier: string, codeChallenge: string): boolean {
  const digest = createHash("sha256").update(codeVerifier).digest("base64url");
  return safeEqual(digest, codeChallenge);
}

export function newOAuthClientId(): string {
  return randomBytes(16).toString("base64url");
}

export function newOAuthClientSecret(): string {
  return randomBytes(32).toString("base64url");
}

export { generateToken, hashToken };