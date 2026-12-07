import { readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { forbidden, redirect } from "next/navigation";
import { requireUser, resolveActiveTenant } from "@/lib/auth";
import { RunbookView } from "./runbook-view";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Solution documentation & integration runbook" };

function loadRunbook(): string {
  return readFileSync(path.join(process.cwd(), "src/content/fusion-solution-runbook.md"), "utf8");
}

export default async function RunbookPage() {
  const user = await requireUser();
  const tenant = await resolveActiveTenant(user);
  if (!tenant || tenant.slug !== "fusion") {
    if (tenant?.slug === "amico") redirect("/go-live-readiness");
    forbidden();
  }

  const brandMeta =
    tenant.brandMeta && typeof tenant.brandMeta === "object" && !Array.isArray(tenant.brandMeta)
      ? (tenant.brandMeta as Record<string, unknown>)
      : {};
  const accentColor = typeof brandMeta.accentColor === "string" ? brandMeta.accentColor : "#0b6e6e";

  return (
    <RunbookView
      user={{ email: user.email, name: user.name, role: user.role }}
      tenant={{ slug: tenant.slug, name: tenant.name, accentColor }}
      markdown={loadRunbook()}
    />
  );
}
