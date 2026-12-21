import { protectedResourceMetadata } from "@/lib/mcp/oauth-metadata";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(protectedResourceMetadata());
}