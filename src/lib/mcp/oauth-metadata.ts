import { env } from "@/lib/env";

export function protectedResourceMetadata(resourcePath = "") {
  const resource = `${env.appUrl}/api/mcp${resourcePath}`;
  return {
    resource,
    authorization_servers: [`${env.appUrl}`],
    bearer_methods_supported: ["header"],
    scopes_supported: ["context:read", "telemetry:write", "sop:draft"],
    resource_documentation: `${env.appUrl}/connect`,
  };
}

export function authorizationServerMetadata() {
  const base = env.appUrl;
  return {
    issuer: base,
    authorization_endpoint: `${base}/oauth/authorize`,
    token_endpoint: `${base}/api/oauth/token`,
    revocation_endpoint: `${base}/api/oauth/revoke`,
    registration_endpoint: `${base}/api/oauth/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none", "client_secret_post"],
    scopes_supported: ["context:read", "telemetry:write", "sop:draft"],
  };
}

export function isAllowedRedirectUri(uri: string): boolean {
  try {
    const u = new URL(uri);
    if (u.protocol === "https:") return true;
    if (u.protocol === "http:" && (u.hostname === "127.0.0.1" || u.hostname === "localhost")) return true;
    return false;
  } catch {
    return false;
  }
}