"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "../db";
import { requirePilot } from "../auth/session";
import { completeMission, type CompletionResult } from "../pilot/progress";
import { resolveLocale } from "@/i18n/request";

const Input = z.object({
  answers: z.array(z.number().int().min(-1).max(3)).max(10),
  checklist: z.array(z.boolean()).max(20),
  reflection: z.string().max(4000).optional(),
  durationSec: z.number().min(0),
  rating: z.number().int().min(1).max(5).optional(),
});

export async function completeMissionAction(missionId: string, raw: unknown): Promise<CompletionResult> {
  const user = await requirePilot("progress:self");
  const input = Input.parse(raw);
  const result = await completeMission(db, user.profileId, missionId, input, await resolveLocale());
  revalidatePath("/pit", "layout");
  return result;
}
