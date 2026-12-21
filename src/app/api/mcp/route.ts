import { authenticateMcpRequest, mcpWwwAuthenticateHeader } from "@/lib/mcp/auth";
import { handleMcpJsonRpc, mcpCorsHeaders, MCP_PROTOCOL_VERSION } from "@/lib/mcp/server";

export const dynamic = "force-dynamic";

function unauthorized(origin: string | null): Response {
  return new Response(JSON.stringify({ error: "unauthorized" }), {
    status: 401,
    headers: {
      "Content-Type": "application/json",
      "WWW-Authenticate": mcpWwwAuthenticateHeader(),
      ...mcpCorsHeaders(origin),
    },
  });
}

export async function OPTIONS(req: Request) {
  const origin = req.headers.get("origin");
  return new Response(null, { status: 204, headers: mcpCorsHeaders(origin) });
}

export async function GET(req: Request) {
  const origin = req.headers.get("origin");
  const ctx = await authenticateMcpRequest(req);
  if (!ctx) return unauthorized(origin);
  return new Response(
    JSON.stringify({
      jsonrpc: "2.0",
      result: { status: "ok", protocolVersion: MCP_PROTOCOL_VERSION, tenant: ctx.tenant.slug },
    }),
    { headers: { "Content-Type": "application/json", ...mcpCorsHeaders(origin) } },
  );
}

export async function DELETE(req: Request) {
  const origin = req.headers.get("origin");
  const ctx = await authenticateMcpRequest(req);
  if (!ctx) return unauthorized(origin);
  return new Response(null, { status: 204, headers: mcpCorsHeaders(origin) });
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const ctx = await authenticateMcpRequest(req);
  if (!ctx) return unauthorized(origin);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: -32700, message: "Parse error" } }), {
      status: 400,
      headers: { "Content-Type": "application/json", ...mcpCorsHeaders(origin) },
    });
  }

  const messages = Array.isArray(body) ? body : [body];
  const responses = [];
  for (const msg of messages) {
    if (!msg || typeof msg !== "object" || (msg as { method?: string }).method === undefined) continue;
    const rpc = msg as { jsonrpc?: string; id?: string | number | null; method: string; params?: Record<string, unknown> };
    if (rpc.method?.startsWith("notifications/")) {
      await handleMcpJsonRpc(ctx, { jsonrpc: "2.0", method: rpc.method, params: rpc.params });
      continue;
    }
    responses.push(
      await handleMcpJsonRpc(ctx, {
        jsonrpc: "2.0",
        id: rpc.id ?? null,
        method: rpc.method,
        params: rpc.params,
      }),
    );
  }

  const payload = Array.isArray(body) ? responses : responses[0] ?? { jsonrpc: "2.0", id: null, result: {} };
  return new Response(JSON.stringify(payload), {
    headers: { "Content-Type": "application/json", ...mcpCorsHeaders(origin) },
  });
}