"use server";

import { readFileSync } from "node:fs";
import path from "node:path";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { canSign, isSignerId, openLinesFromMarkdown, signerForUser, storedApprover } from "@/lib/go-live-uat";

function loadTrackerMarkdown(): string {
  return readFileSync(path.join(process.cwd(), "src/content/amico-golive-central-readiness-tracker.md"), "utf8");
}

export async function approveGoLiveLine(formData: FormData): Promise<void> {
  const user = await requireUser();
  const itemKey = String(formData.get("itemKey") ?? "");
  const approverRaw = String(formData.get("approver") ?? "");
  if (!isSignerId(approverRaw)) return;
  if (!canSign(signerForUser(user), approverRaw)) return;

  const allowed = new Set(openLinesFromMarkdown(loadTrackerMarkdown()).map((line) => line.key));
  if (!allowed.has(itemKey)) return;

  try {
    await db.goLiveApproval.create({
      data: { itemKey, approver: storedApprover(approverRaw), actorUserId: user.id },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return;
    throw error;
  }

  revalidatePath("/go-live-readiness");
}
