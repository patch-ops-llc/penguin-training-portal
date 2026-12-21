export const MCP_SCOPES = ["context:read", "telemetry:write", "sop:draft"] as const;
export type McpScope = (typeof MCP_SCOPES)[number];

export const DEFAULT_MCP_SCOPES: McpScope[] = ["context:read", "telemetry:write"];

export function parseScopeList(raw: string | null | undefined): string[] {
  if (!raw?.trim()) return [...DEFAULT_MCP_SCOPES];
  return raw
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function hasScope(scopes: string[], required: string): boolean {
  return scopes.includes(required) || scopes.includes("context:admin");
}