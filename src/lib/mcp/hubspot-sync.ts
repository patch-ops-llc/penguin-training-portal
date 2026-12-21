import "server-only";
import type { ContextCategory, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { decryptSecret } from "@/lib/mcp/crypto";

export type HubSpotSyncSummary = {
  pipelinesSynced: number;
  objectsSynced: number;
  propertiesSynced: number;
  skippedAdminEdited: number;
};

export function hubSpotApiBase(override?: string | null): string {
  const allowOverride =
    process.env.NODE_ENV !== "production" || process.env.HUBSPOT_ALLOW_LOOPBACK_SYNC === "true";
  if (override && allowOverride) {
    return override.replace(/\/$/, "");
  }
  if (process.env.HUBSPOT_API_BASE_URL) {
    return process.env.HUBSPOT_API_BASE_URL.replace(/\/$/, "");
  }
  return "https://api.hubapi.com";
}

async function hsFetch(baseUrl: string, path: string, token: string): Promise<unknown> {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HubSpot ${path} failed (${res.status}): ${text.slice(0, 300)}`);
  }
  return res.json();
}

function slugify(part: string) {
  return part.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

type SyncEntryInput = {
  category: ContextCategory;
  title: string;
  summary: string;
  contentMarkdown: string;
  structuredData?: Prisma.InputJsonValue;
  hubspotObjectType?: string;
  hubspotInternalId?: string;
  tags: string[];
};

async function upsertSyncEntry(tenantId: string, slug: string, data: SyncEntryInput, summary: HubSpotSyncSummary) {
  const existing = await db.contextEntry.findUnique({ where: { tenantId_slug: { tenantId, slug } } });
  if (existing?.adminEdited) {
    summary.skippedAdminEdited += 1;
    return;
  }
  await db.contextEntry.upsert({
    where: { tenantId_slug: { tenantId, slug } },
    create: {
      tenantId,
      slug,
      source: "HUBSPOT_SYNC",
      adminEdited: false,
      isActive: true,
      category: data.category,
      title: data.title,
      summary: data.summary,
      contentMarkdown: data.contentMarkdown,
      structuredData: data.structuredData,
      hubspotObjectType: data.hubspotObjectType ?? null,
      hubspotInternalId: data.hubspotInternalId ?? null,
      tags: data.tags,
    },
    update: {
      title: data.title,
      summary: data.summary,
      contentMarkdown: data.contentMarkdown,
      structuredData: data.structuredData,
      category: data.category,
      hubspotObjectType: data.hubspotObjectType ?? null,
      hubspotInternalId: data.hubspotInternalId ?? null,
      source: "HUBSPOT_SYNC",
    },
  });
}

export async function runHubSpotReadOnlySync(input: {
  tenantId: string;
  apiBaseUrl?: string | null;
}): Promise<{ ok: true; summary: HubSpotSyncSummary } | { ok: false; error: string }> {
  const conn = await db.hubSpotConnection.findUnique({ where: { tenantId: input.tenantId } });
  if (!conn || !conn.syncEnabled) return { ok: false, error: "no_connection" };

  const token = decryptSecret(conn.encryptedAccessToken);
  const base = hubSpotApiBase(input.apiBaseUrl ?? null);
  const summary: HubSpotSyncSummary = {
    pipelinesSynced: 0,
    objectsSynced: 0,
    propertiesSynced: 0,
    skippedAdminEdited: 0,
  };

  try {
    const dealPipelines = (await hsFetch(base, "/crm/v3/pipelines/deals", token)) as {
      results?: { id: string; label: string; stages?: { id: string; label: string; metadata?: Record<string, string> }[] }[];
    };
    for (const p of dealPipelines.results ?? []) {
      const stages = (p.stages ?? []).map((s, i) => `${i + 1}. ${s.label} (${s.id})`).join("\n");
      await upsertSyncEntry(
        input.tenantId,
        `hubspot-sync-pipeline-deals-${slugify(p.id)}`,
        {
          category: "PIPELINE_STAGE_RULE",
          title: `HubSpot Deal Pipeline: ${p.label}`,
          summary: `Synced from HubSpot (${p.id})`,
          contentMarkdown: `# ${p.label}\n\n**Object:** deals\n**Pipeline ID:** ${p.id}\n\n## Stages\n${stages || "_No stages returned_"}`,
          hubspotObjectType: "deals",
          hubspotInternalId: p.id,
          structuredData: JSON.parse(JSON.stringify({ pipeline: p })),
          tags: ["hubspot-sync", "pipeline", "deals"],
        },
        summary,
      );
      summary.pipelinesSynced += 1;
    }

    const ticketPipelines = (await hsFetch(base, "/crm/v3/pipelines/tickets", token)) as {
      results?: { id: string; label: string; stages?: { label: string }[] }[];
    };
    for (const p of ticketPipelines.results ?? []) {
      await upsertSyncEntry(
        input.tenantId,
        `hubspot-sync-pipeline-tickets-${slugify(p.id)}`,
        {
          category: "PIPELINE_STAGE_RULE",
          title: `HubSpot Ticket Pipeline: ${p.label}`,
          summary: `Synced from HubSpot (${p.id})`,
          contentMarkdown: `# ${p.label}\n\n**Object:** tickets\n**Pipeline ID:** ${p.id}`,
          hubspotObjectType: "tickets",
          hubspotInternalId: p.id,
          structuredData: JSON.parse(JSON.stringify({ pipeline: p })),
          tags: ["hubspot-sync", "pipeline", "tickets"],
        },
        summary,
      );
      summary.pipelinesSynced += 1;
    }

    const schemas = (await hsFetch(base, "/crm/v3/schemas", token)) as {
      results?: { name: string; labels?: { singular?: string; plural?: string }; objectTypeId?: string; properties?: unknown[] }[];
    };
    for (const s of schemas.results ?? []) {
      const name = s.name;
      await upsertSyncEntry(
        input.tenantId,
        `hubspot-sync-schema-${slugify(name)}`,
        {
          category: "CUSTOM_OBJECT_SCHEMA",
          title: `HubSpot Custom Object: ${s.labels?.plural ?? name}`,
          summary: `Schema ${name}`,
          contentMarkdown: `# ${s.labels?.plural ?? name}\n\n**Internal name:** ${name}\n**Object type ID:** ${s.objectTypeId ?? "n/a"}`,
          hubspotObjectType: name,
          hubspotInternalId: s.objectTypeId ?? name,
          structuredData: JSON.parse(JSON.stringify({ schema: s })),
          tags: ["hubspot-sync", "schema"],
        },
        summary,
      );
      summary.objectsSynced += 1;
    }

    for (const objectType of ["deals", "companies", "contacts"] as const) {
      const props = (await hsFetch(base, `/crm/v3/properties/${objectType}`, token)) as {
        results?: { name: string; label: string; description?: string; type?: string; hubspotDefined?: boolean }[];
      };
      for (const prop of props.results ?? []) {
        if (prop.hubspotDefined === true && !prop.name.startsWith("division")) continue;
        if (prop.hubspotDefined === true && prop.name.startsWith("hs_")) continue;
        await upsertSyncEntry(
          input.tenantId,
          `hubspot-sync-prop-${objectType}-${slugify(prop.name)}`,
          {
            category: "PROPERTY_DEFINITION",
            title: `${objectType} · ${prop.label}`,
            summary: prop.description ?? prop.name,
            contentMarkdown: `**Property:** \`${prop.name}\`\n\n**Label:** ${prop.label}\n\n**Type:** ${prop.type ?? "unknown"}\n\n${prop.description ?? ""}`,
            hubspotObjectType: objectType,
            hubspotInternalId: prop.name,
            structuredData: JSON.parse(JSON.stringify({ property: prop })),
            tags: ["hubspot-sync", "property", objectType],
          },
          summary,
        );
        summary.propertiesSynced += 1;
      }
    }

    await db.hubSpotConnection.update({
      where: { tenantId: input.tenantId },
      data: {
        lastSyncedAt: new Date(),
        lastSyncStatus: "SUCCESS",
        lastSyncError: null,
        lastSyncSummary: summary,
      },
    });

    return { ok: true, summary };
  } catch (err) {
    const message = err instanceof Error ? err.message : "sync_failed";
    await db.hubSpotConnection.update({
      where: { tenantId: input.tenantId },
      data: { lastSyncStatus: "ERROR", lastSyncError: message, lastSyncedAt: new Date() },
    });
    return { ok: false, error: message };
  }
}