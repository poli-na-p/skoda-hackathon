import type { PrismaClient } from "@prisma/client";
import { levelForXp, modelForLevel, partForMission, PARTS_CURRENCY_PER_MISSION } from "@/lib/progress";
import { getPilotCatalog } from "./catalog";

export type CompletionInput = { answers: number[]; checklist: boolean[]; reflection?: string; durationSec: number; rating?: number };

export type CompletionResult = {
  already: boolean;
  xpGained: number;
  partsGained: number;
  score: number;
  total: number;
  level: number;
  leveledUp: boolean;
  part: string | null;
};

/**
 * Saves a completed mission, adds XP and parts currency, and refreshes the
 * pilot's anonymous public projection. Completing a mission twice gives no
 * extra reward.
 */
export async function completeMission(db: PrismaClient, profileId: string, missionId: string, input: CompletionInput, locale: string): Promise<CompletionResult> {
  const mission = await db.mission.findFirstOrThrow({ where: { id: missionId, status: "PUBLISHED" }, include: { questions: { orderBy: { order: "asc" } }, version: { select: { version: true } } } });
  const profile = await db.pilotProfile.findUniqueOrThrow({ where: { id: profileId } });
  const existing = await db.missionProgress.findUnique({ where: { profileId_slotKey: { profileId, slotKey: mission.slotKey } } });
  const level = levelForXp(profile.xp);
  if (existing) return { already: true, xpGained: 0, partsGained: 0, score: existing.score, total: mission.questions.length, level, leveledUp: false, part: null };

  const score = mission.questions.filter((q, i) => input.answers[i] === q.correctIndex).length;
  const catalogBefore = await getPilotCatalog(db, profile, locale);
  const isMain = catalogBefore.main.some((s) => s.slotKey === mission.slotKey);
  const doneMainBefore = catalogBefore.main.filter((s) => s.completed).length;
  const totalMain = catalogBefore.main.length;

  const xpGained = mission.xp;
  const newXp = profile.xp + xpGained;
  const newLevel = levelForXp(newXp);
  const models = await db.skodaModel.findMany();
  const model = modelForLevel(models, newLevel);
  const doneMainAfter = doneMainBefore + (isMain ? 1 : 0);

  await db.$transaction([
    db.missionProgress.create({
      data: {
        profileId,
        missionId,
        slotKey: mission.slotKey,
        versionNo: mission.version.version,
        score,
        answers: input.answers,
        reflection: input.reflection?.slice(0, 4000) || null,
        rating: input.rating ?? null,
        durationSec: Math.min(Math.max(0, Math.round(input.durationSec)), 4 * 3600),
      },
    }),
    db.pilotProfile.update({ where: { id: profileId }, data: { xp: newXp, parts: { increment: PARTS_CURRENCY_PER_MISSION } } }),
    db.publicPilot.update({
      where: { id: profile.publicPilotId },
      data: { xp: newXp, level: newLevel, progressPct: totalMain ? Math.round((doneMainAfter / totalMain) * 100) : 0, ...(model ? { modelKey: model.key, carClass: model.carClass } : {}) },
    }),
  ]);

  return {
    already: false,
    xpGained,
    partsGained: PARTS_CURRENCY_PER_MISSION,
    score,
    total: mission.questions.length,
    level: newLevel,
    leveledUp: newLevel > level,
    part: isMain ? partForMission(doneMainBefore, totalMain) : null,
  };
}
