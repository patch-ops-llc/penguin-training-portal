import { readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser, resolveActiveTenant } from "@/lib/auth";
import { db } from "@/lib/db";
import { markdownWithoutOpen, openLinesFromMarkdown, signerForUser, signerIdFromStored } from "@/lib/go-live-uat";
import { ReadinessView } from "./readiness-view";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Go-live readiness" };

function loadTrackerMarkdown(): string {
  const file = path.join(process.cwd(), "src/content/amico-golive-central-readiness-tracker.md");
  return readFileSync(file, "utf8");
}

export default async function GoLiveReadinessPage() {
  const user = await requireUser();
  const tenant = await resolveActiveTenant(user);
  if (tenant?.slug === "fusion") redirect("/custom-events-uat");
  const brandMeta =
    tenant?.brandMeta && typeof tenant.brandMeta === "object" && !Array.isArray(tenant.brandMeta)
      ? (tenant.brandMeta as Record<string, unknown>)
      : {};
  const accentColor = typeof brandMeta.accentColor === "string" ? brandMeta.accentColor : "#5C6672";
  const markdown = loadTrackerMarkdown();
  const stored = await db.goLiveApproval.findMany({ select: { itemKey: true, approver: true } });
  const approvals = stored.flatMap((row) => {
    const approver = signerIdFromStored(row.approver);
    return approver ? [{ itemKey: row.itemKey, approver }] : [];
  });

  return (
    <ReadinessView
      user={{ email: user.email, name: user.name, role: user.role }}
      tenant={{
        slug: tenant?.slug ?? "amico",
        name: tenant?.name ?? user.tenantName ?? "AMICO",
        accentColor,
      }}
      markdown={markdown}
      body={markdownWithoutOpen(markdown)}
      openLines={openLinesFromMarkdown(markdown)}
      approvals={approvals}
      actor={signerForUser(user)}
    />
  );
}
