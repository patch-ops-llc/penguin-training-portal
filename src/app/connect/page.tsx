import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { resolveConnectTenant } from "./resolve-tenant";
import { ConnectHub } from "./connect-hub";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Connect Your LLM" };

type Search = { tenant?: string };

export default async function ConnectPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/connect");

  const sp = await searchParams;
  const resolved = await resolveConnectTenant(user, { tenantSlug: sp.tenant ?? null });
  if ("error" in resolved) redirect("/launchpad");

  const tenant = resolved.tenant;
  const brandMeta = tenant.brandMeta ?? {};
  const accentColor = typeof brandMeta.accentColor === "string" ? brandMeta.accentColor : "#0b6e6e";
  const hubId = typeof brandMeta.hubId === "string" ? brandMeta.hubId : null;

  const [contextCount, knowledgeCount, promptCount, allTenants] = await Promise.all([
    db.contextEntry.count({ where: { tenantId: tenant.id, isActive: true } }),
    db.knowledgeDocument.count({ where: { tenantId: tenant.id } }),
    db.mcpPromptTemplate.count({ where: { tenantId: tenant.id, isActive: true } }),
    user.role === "PENGUIN_ADMIN"
      ? db.tenant.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" }, select: { id: true, slug: true, name: true } })
      : Promise.resolve([]),
  ]);

  return (
    <ConnectHub
      appUrl={env.appUrl}
      user={{ email: user.email, name: user.name, role: user.role }}
      tenant={{ id: tenant.id, slug: tenant.slug, name: tenant.name, accentColor, hubId, divisionOptions: tenant.divisionOptions }}
      counts={{ contextEntries: contextCount, knowledgeDocs: knowledgeCount, prompts: promptCount }}
      allTenants={allTenants}
    />
  );
}