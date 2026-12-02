"use server";

import { readFileSync } from "node:fs";
import path from "node:path";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireUser, resolveActiveTenant } from "@/lib/auth";
import { db } from "@/lib/db";
import { openLinesFromMarkdown } from "@/lib/go-live-uat";

const RESULTS = ["pass", "fail", "confirmed", "not-confirmed"] as const;

function loadChecklist(): string {
  return readFileSync(path.join(process.cwd(), "src/content/fusion-custom-events-uat.md"), "utf8");
}

export async function signFusionUatLine(formData: FormData): Promise<void> {
  const user = await requireUser();
  const tenant = await resolveActiveTenant(user);
  if (!tenant || tenant.slug !== "fusion") return;

  const itemKey = String(formData.get("itemKey") ?? "");
  const result = String(formData.get("result") ?? "");
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 500);
  if (!RESULTS.includes(result as (typeof RESULTS)[number])) return;

  const snowflake = itemKey === "snowflake-sync-limitation-confirmation";
  const allowedResult = snowflake ? result === "confirmed" || result === "not-confirmed" : result === "pass" || result === "fail";
  if (!allowedResult) return;

  const allowed = new Set(openLinesFromMarkdown(loadChecklist()).map((line) => line.key));
  if (!allowed.has(itemKey)) return;

  try {
    await db.uatChecklistSignoff.create({
      data: {
        tenantSlug: tenant.slug,
        itemKey,
        result,
        notes,
        actorUserId: user.id,
        actorName: user.name?.trim() || user.email,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return;
    throw error;
  }

  revalidatePath("/custom-events-uat");
}
