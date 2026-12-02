import { readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { forbidden, redirect } from "next/navigation";
import { requireUser, resolveActiveTenant } from "@/lib/auth";
import { db } from "@/lib/db";
import { markdownWithoutOpen, openLinesFromMarkdown } from "@/lib/go-live-uat";
import { ChecklistView } from "./checklist-view";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Custom events UAT" };

function loadChecklist(): string {
  return readFileSync(path.join(process.cwd(), "src/content/fusion-custom-events-uat.md"), "utf8");
}

function chicagoLabel(value: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export default async function CustomEventsUatPage() {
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
  const markdown = loadChecklist();
  const stored = await db.uatChecklistSignoff.findMany({
    where: { tenantSlug: "fusion" },
    select: { itemKey: true, result: true, notes: true, actorName: true, signedAt: true },
  });

  return (
    <ChecklistView
      user={{ email: user.email, name: user.name, role: user.role }}
      tenant={{ slug: tenant.slug, name: tenant.name, accentColor }}
      markdown={markdown}
      body={markdownWithoutOpen(markdown)}
      openLines={openLinesFromMarkdown(markdown)}
      signoffs={stored.map((row) => ({
        itemKey: row.itemKey,
        result: row.result,
        notes: row.notes,
        actorName: row.actorName,
        signedAtLabel: `${chicagoLabel(row.signedAt)} CT`,
      }))}
    />
  );
}
