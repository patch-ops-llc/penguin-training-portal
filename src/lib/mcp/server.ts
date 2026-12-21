import type { ContextCategory } from "@prisma/client";
import { assertMcpScope, type McpAuthContext, McpScopeError } from "@/lib/mcp/auth";
import { hasScope } from "@/lib/mcp/scopes";
import {
  createSopDraft,
  getMcpPrompt,
  getObjectSchema,
  getPipelineStageRules,
  getQuotingPlaybook,
  getWorkspaceOverview,
  listContextResources,
  listMcpPrompts,
  logMcpQuery,
  readContextBySlug,
  readKnowledgeDocument,
  searchContext,
} from "@/lib/mcp/context-tools";

export const MCP_PROTOCOL_VERSION = "2024-11-05";
export const MCP_SERVER_INFO = {
  name: "penguin-context-layer",
  version: "0.1.0",
};

type JsonRpcRequest = {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
};

type JsonRpcResponse = {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
};

const TOOLS = [
  {
    name: "get_workspace_overview",
    description: "Tenant workspace overview, HubSpot + Penguin MCP pairing, and onboarding guardrails.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "search_context",
    description: "Search Context Graph entries, Knowledge Library documents, and curriculum references.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search text" },
        division: { type: "string", description: "Optional division filter" },
        limit: { type: "number" },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "get_pipeline_and_stage_rules",
    description: "Pipeline stages, gate prompts, and stale-deal rules for a division or pipeline name.",
    inputSchema: {
      type: "object",
      properties: { pipelineOrDivision: { type: "string" } },
      additionalProperties: false,
    },
  },
  {
    name: "get_quoting_playbook",
    description: "Division quoting playbook (tool flow, approvals, checklists).",
    inputSchema: {
      type: "object",
      properties: { division: { type: "string" } },
      required: ["division"],
      additionalProperties: false,
    },
  },
  {
    name: "get_object_schema",
    description: "HubSpot object schema and key property definitions synced/seeded for the tenant.",
    inputSchema: {
      type: "object",
      properties: { objectType: { type: "string" } },
      required: ["objectType"],
      additionalProperties: false,
    },
  },
  {
    name: "read_knowledge_document",
    description: "Fetch a Knowledge Library document by slug (markdown body).",
    inputSchema: {
      type: "object",
      properties: { slug: { type: "string" } },
      required: ["slug"],
      additionalProperties: false,
    },
  },
  {
    name: "propose_sop_draft",
    description: "Propose a new SOP/context entry for admin review (requires sop:draft scope).",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        targetCategory: { type: "string" },
        proposedMarkdown: { type: "string" },
        division: { type: "string" },
        hubspotObjectType: { type: "string" },
        proposedSummary: { type: "string" },
        rationale: { type: "string" },
        sourceQueryLogId: { type: "string" },
        slug: { type: "string" },
      },
      required: ["title", "targetCategory", "proposedMarkdown"],
      additionalProperties: false,
    },
  },
  {
    name: "log_context_gap",
    description: "Record a zero-hit context gap and optionally open a SOP draft stub (telemetry + sop:draft).",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        division: { type: "string" },
        hubspotObjectType: { type: "string" },
        notes: { type: "string" },
        proposeDraft: { type: "boolean" },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
] as const;

const RESOURCE_TEMPLATES = [
  {
    uriTemplate: "context://{tenantSlug}/{slug}",
    name: "Context entry",
    description: "Structured CRM context entry by slug",
    mimeType: "text/markdown",
  },
  {
    uriTemplate: "knowledge://{tenantSlug}/{slug}",
    name: "Knowledge document",
    description: "Knowledge Library document by slug",
    mimeType: "text/markdown",
  },
];

function textContent(data: unknown) {
  return {
    content: [{ type: "text" as const, text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }],
  };
}

async function invokeTool(ctx: McpAuthContext, name: string, args: Record<string, unknown>) {
  const started = Date.now();
  let resultCount = 0;
  let zeroHit = false;
  let queryText: string | undefined;
  let skipAutoTelemetry = false;

  try {
    assertMcpScope(ctx, "context:read");
    switch (name) {
      case "get_workspace_overview": {
        const row = await getWorkspaceOverview(ctx);
        resultCount = row ? 1 : 0;
        zeroHit = !row;
        return textContent(row ?? { error: "No workspace overview seeded for tenant." });
      }
      case "search_context": {
        queryText = String(args.query ?? "");
        const hits = await searchContext(ctx, queryText, {
          division: args.division as string | undefined,
          limit: typeof args.limit === "number" ? args.limit : undefined,
        });
        resultCount = hits.length;
        zeroHit = hits.length === 0;
        return textContent({ hits });
      }
      case "get_pipeline_and_stage_rules": {
        const rows = await getPipelineStageRules(ctx, args.pipelineOrDivision as string | undefined);
        resultCount = rows.length;
        zeroHit = rows.length === 0;
        return textContent({ pipelines: rows });
      }
      case "get_quoting_playbook": {
        const division = String(args.division ?? "");
        const row = await getQuotingPlaybook(ctx, division);
        resultCount = row ? 1 : 0;
        zeroHit = !row;
        queryText = division;
        return textContent(row ?? { error: `No quoting playbook for division: ${division}` });
      }
      case "get_object_schema": {
        const objectType = String(args.objectType ?? "");
        const rows = await getObjectSchema(ctx, objectType);
        resultCount = rows.length;
        zeroHit = rows.length === 0;
        return textContent({ schemas: rows });
      }
      case "read_knowledge_document": {
        const slug = String(args.slug ?? "");
        const doc = await readKnowledgeDocument(ctx, slug);
        resultCount = doc ? 1 : 0;
        zeroHit = !doc;
        return textContent(doc ?? { error: `Knowledge document not found: ${slug}` });
      }
      case "propose_sop_draft": {
        skipAutoTelemetry = true;
        assertMcpScope(ctx, "sop:draft");
        const draft = await createSopDraft(ctx, {
          title: String(args.title),
          targetCategory: args.targetCategory as ContextCategory,
          proposedMarkdown: String(args.proposedMarkdown),
          division: args.division as string | undefined,
          hubspotObjectType: args.hubspotObjectType as string | undefined,
          proposedSummary: args.proposedSummary as string | undefined,
          rationale: args.rationale as string | undefined,
          sourceQueryLogId: args.sourceQueryLogId as string | undefined,
          slug: args.slug as string | undefined,
        });
        if (hasScope(ctx.scopes, "telemetry:write")) {
          await logMcpQuery(ctx, {
            toolName: name,
            queryText: draft.title,
            resultCount: 1,
            zeroHit: false,
            latencyMs: Date.now() - started,
            metadata: { sopDraftId: draft.id },
          });
        }
        return textContent({ sopDraftId: draft.id, status: draft.status });
      }
      case "log_context_gap": {
        skipAutoTelemetry = true;
        assertMcpScope(ctx, "telemetry:write");
        queryText = String(args.query ?? "");
        let sopDraftId: string | undefined;
        if (args.proposeDraft === true) {
          assertMcpScope(ctx, "sop:draft");
          const draft = await createSopDraft(ctx, {
            title: `Context gap: ${queryText.slice(0, 80)}`,
            targetCategory: "GUARDRAIL_RULE",
            proposedMarkdown: `## Gap reported\n\nQuery: ${queryText}\n\n${args.notes ?? ""}`,
            division: args.division as string | undefined,
            hubspotObjectType: args.hubspotObjectType as string | undefined,
            rationale: "Auto-created from log_context_gap",
          });
          sopDraftId = draft.id;
        }
        const log = await logMcpQuery(ctx, {
          toolName: name,
          queryText,
          division: args.division as string | undefined,
          hubspotObjectType: args.hubspotObjectType as string | undefined,
          resultCount: 0,
          zeroHit: true,
          latencyMs: Date.now() - started,
          metadata: {
            notes: typeof args.notes === "string" ? args.notes : undefined,
            sopDraftId,
          },
        });
        return textContent({ queryLogId: log.id, sopDraftId });
      }
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } finally {
    if (!skipAutoTelemetry && hasScope(ctx.scopes, "telemetry:write")) {
      await logMcpQuery(ctx, {
        toolName: name,
        queryText,
        resultCount,
        zeroHit,
        latencyMs: Date.now() - started,
      });
    }
  }
}

export async function handleMcpJsonRpc(ctx: McpAuthContext, req: JsonRpcRequest): Promise<JsonRpcResponse> {
  const id = req.id ?? null;
  try {
    switch (req.method) {
      case "initialize":
        return {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: MCP_PROTOCOL_VERSION,
            capabilities: {
              tools: { listChanged: false },
              resources: { subscribe: false, listChanged: false },
              prompts: { listChanged: false },
            },
            serverInfo: MCP_SERVER_INFO,
          },
        };
      case "ping":
        return { jsonrpc: "2.0", id, result: {} };
      case "notifications/initialized":
        return { jsonrpc: "2.0", id, result: {} };
      case "tools/list":
        return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
      case "tools/call": {
        const params = req.params ?? {};
        const toolName = String(params.name ?? "");
        const toolArgs = (params.arguments ?? {}) as Record<string, unknown>;
        const result = await invokeTool(ctx, toolName, toolArgs);
        return { jsonrpc: "2.0", id, result };
      }
      case "resources/list": {
        const rows = await listContextResources(ctx);
        const resources = rows.map((r) => ({
          uri: `context://${ctx.tenant.slug}/${r.slug}`,
          name: r.title,
          description: `${r.category}${r.division ? ` · ${r.division}` : ""}`,
          mimeType: "text/markdown",
        }));
        return { jsonrpc: "2.0", id, result: { resources } };
      }
      case "resources/templates/list":
        return { jsonrpc: "2.0", id, result: { resourceTemplates: RESOURCE_TEMPLATES } };
      case "resources/read": {
        const uri = String(req.params?.uri ?? "");
        const match = uri.match(/^(context|knowledge):\/\/[^/]+\/(.+)$/);
        if (!match) throw new Error(`Invalid resource URI: ${uri}`);
        const [, kind, slug] = match;
        if (kind === "context") {
          const row = await readContextBySlug(ctx, slug);
          if (!row) throw new Error(`Context entry not found: ${slug}`);
          return {
            jsonrpc: "2.0",
            id,
            result: {
              contents: [{ uri, mimeType: "text/markdown", text: row.contentMarkdown }],
            },
          };
        }
        const doc = await readKnowledgeDocument(ctx, slug);
        if (!doc) throw new Error(`Knowledge document not found: ${slug}`);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            contents: [{ uri, mimeType: "text/markdown", text: doc.contentMarkdown }],
          },
        };
      }
      case "prompts/list": {
        const prompts = await listMcpPrompts(ctx);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            prompts: prompts.map((p) => ({
              name: p.slug,
              description: p.description,
              arguments: p.argumentsSchema,
            })),
          },
        };
      }
      case "prompts/get": {
        const promptName = String(req.params?.name ?? "");
        const promptArgs = (req.params?.arguments ?? {}) as Record<string, string>;
        const rendered = await getMcpPrompt(ctx, promptName, promptArgs);
        if (!rendered) throw new Error(`Prompt not found: ${promptName}`);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            description: rendered.template.description,
            messages: [{ role: "user", content: { type: "text", text: rendered.rendered } }],
          },
        };
      }
      default:
        return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${req.method}` } };
    }
  } catch (err) {
    const message = err instanceof McpScopeError ? err.message : err instanceof Error ? err.message : "Unknown error";
    const code = err instanceof McpScopeError ? -32001 : -32603;
    return { jsonrpc: "2.0", id, error: { code, message } };
  }
}

export function mcpCorsHeaders(origin: string | null): HeadersInit {
  const h: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, MCP-Protocol-Version, Mcp-Session-Id",
    "Access-Control-Expose-Headers": "MCP-Protocol-Version",
    "MCP-Protocol-Version": MCP_PROTOCOL_VERSION,
  };
  if (origin) {
    h["Access-Control-Allow-Origin"] = origin;
    h["Vary"] = "Origin";
  }
  return h;
}