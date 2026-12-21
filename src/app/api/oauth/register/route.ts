import { hashMcpSecret, newOAuthClientId, newOAuthClientSecret } from "@/lib/mcp/auth";
import { isAllowedRedirectUri } from "@/lib/mcp/oauth-metadata";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: {
    client_name?: string;
    redirect_uris?: string[];
    grant_types?: string[];
    token_endpoint_auth_method?: string;
  };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid_client_metadata" }, { status: 400 });
  }

  const redirectUris = body.redirect_uris ?? [];
  if (!body.client_name || redirectUris.length === 0) {
    return Response.json({ error: "invalid_client_metadata" }, { status: 400 });
  }
  if (!redirectUris.every(isAllowedRedirectUri)) {
    return Response.json({ error: "invalid_redirect_uri" }, { status: 400 });
  }

  const clientId = newOAuthClientId();
  const plaintextSecret = newOAuthClientSecret();
  const tokenEndpointAuthMethod = body.token_endpoint_auth_method === "client_secret_post" ? "client_secret_post" : "none";
  const clientSecretHash = tokenEndpointAuthMethod === "client_secret_post" ? hashMcpSecret(plaintextSecret) : null;

  await db.mcpOAuthClient.create({
    data: {
      id: clientId,
      clientName: body.client_name,
      redirectUris,
      grantTypes: body.grant_types?.length ? body.grant_types : ["authorization_code", "refresh_token"],
      tokenEndpointAuthMethod,
      clientSecretHash,
    },
  });

  return Response.json(
    {
      client_id: clientId,
      client_secret: clientSecretHash ? plaintextSecret : undefined,
      client_name: body.client_name,
      redirect_uris: redirectUris,
      grant_types: body.grant_types ?? ["authorization_code", "refresh_token"],
      token_endpoint_auth_method: tokenEndpointAuthMethod,
    },
    { status: 201 },
  );
}