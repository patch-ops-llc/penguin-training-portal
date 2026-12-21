import { requireAdmin, resolveActiveTenant } from "@/lib/auth";
import { ContextStudio } from "./context-studio";

export const dynamic = "force-dynamic";

export default async function AdminContextPage({ searchParams }: { searchParams: Promise<{ tenant?: string }> }) {
  const user = await requireAdmin();
  const sp = await searchParams;
  const tenant = await resolveActiveTenant(user, sp.tenant ?? null);
  if (!tenant) {
    return <p className="text-[14px] text-[#5f5b73]">No active tenant.</p>;
  }

  return <ContextStudio tenantSlug={tenant.slug} divisions={tenant.divisionOptions} />;
}