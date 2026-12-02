"use server";

import { readFileSync } from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { requireUser, resolveActiveTenant } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseFusionUat } from "@/lib/fusion-uat";

const RESULTS = ["pass", "fail", "confirmed", "not-confirmed"] as const;

function scenarios() {
  const markdown = readFileSync(path.join(process.cwd(), "src/content/fusion-custom-events-uat.md"), "utf8");
  return parseFusionUat(markdown).scenarios;
}

export async function signFusionUatLine(formData: FormData): Promise<void> {
  const user = await requireUser();
  const tenant = await resolveActiveTenant(user);
  if (!tenant || tenant.slug !== "fusion") return;

  const itemKey = String(formData.get("itemKey") ?? "");
  const result = String(formData.get("result") ?? "");
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 500);
  const scenario = scenarios().find((item) => item.key === itemKey);
  if (!scenario) return;
  if (!RESULTS.includes(result as (typeof RESULTS)[number])) return;
  const allowed = scenario.signoff === "confirm" ? result === "confirmed" || result === "not-confirmed" : result === "pass" || result === "fail";
  if (!allowed) return;

  await db.uatChecklistSignoff.upsert({
    where: { tenantSlug_itemKey: { tenantSlug: tenant.slug, itemKey } },
    create: {
      tenantSlug: tenant.slug,
      itemKey,
      result,
      notes,
      actorUserId: user.id,
      actorName: user.name?.trim() || user.email,
    },
    update: {
      result,
      notes,
      actorUserId: user.id,
      actorName: user.name?.trim() || user.email,
      signedAt: new Date(),
    },
  });

  revalidatePath("/custom-events-uat");
}

export async function clearFusionUatLine(formData: FormData): Promise<void> {
  const user = await requireUser();
  const tenant = await resolveActiveTenant(user);
  if (!tenant || tenant.slug !== "fusion") return;
  const itemKey = String(formData.get("itemKey") ?? "");
  if (!scenarios().some((item) => item.key === itemKey)) return;
  await db.uatChecklistSignoff.deleteMany({ where: { tenantSlug: tenant.slug, itemKey } });
  revalidatePath("/custom-events-uat");
}
