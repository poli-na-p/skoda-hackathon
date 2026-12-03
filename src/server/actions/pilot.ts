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

/** Experience levels from the first-run question. Stored as a tag in `interests`. */
const EXPERIENCE = { first: { tag: "experience:first", budget: 120 }, experienced: { tag: "experience:experienced", budget: 60 } } as const;

/**
 * First-run personalisation: "first time leading a team, or experienced?".
 * First-time leaders get the full route at 2 h a week. Experienced leaders get
 * 1 h a week and only the mandatory topics on their route; the rest stays
 * available as optional extras.
 */
export async function setExperienceAction(formData: FormData): Promise<void> {
  const user = await requirePilot("pilot:self");
  const level = formData.get("experience") === "experienced" ? "experienced" : "first";
  const profile = await db.pilotProfile.findUniqueOrThrow({ where: { id: user.profileId } });
  const interests = profile.interests.filter((i) => !i.startsWith("experience:")).concat(EXPERIENCE[level].tag);
  await db.pilotProfile.update({ where: { id: user.profileId }, data: { setupDone: true, interests, weeklyBudgetMin: EXPERIENCE[level].budget } });
  const { replanPilot } = await import("../scheduler/service");
  await replanPilot(db, user.profileId);
  revalidatePath("/pit", "layout");
}

/** Finishes a drag race. The server checks the time is possible for the pilot's car before storing it. */
export async function finishRaceAction(raw: unknown) {
  const user = await requirePilot("progress:self");
  const input = z.object({
    ghostRunId: z.string(),
    finishMs: z.number().int().min(1000).max(120000),
    timeline: z.array(z.tuple([z.number().min(0), z.number().min(0).max(1)])).min(2).max(1500),
    perfectShifts: z.number().int().min(0).max(4),
    launch: z.enum(["perfect", "bog", "spin"]),
  }).parse(raw);
  const { finishRace } = await import("../races/service");
  const result = await finishRace(db, user.profileId, input);
  revalidatePath("/pit", "layout");
  return result;
}
