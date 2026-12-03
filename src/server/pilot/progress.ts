import type { PrismaClient } from "@prisma/client";
import { buildStages, levelOf, modelForLevel, PARTS_CURRENCY_PER_MISSION, type CarPartKey } from "@/lib/progress";
import { getGarage } from "./garage";

export type CompletionInput = { answers: number[]; checklist: boolean[]; reflection?: string; durationSec: number; rating?: number };

export type CompletionResult = {
  already: boolean;
  xpGained: number;
  partsGained: number;
  score: number;
  total: number;
  level: number;
  leveledUp: boolean;
  /** The car part this mission works on (null for side quests). */
  part: CarPartKey | null;
  /** True when this mission finished its topic and installed the part. */
  partInstalled: boolean;
  stageDone: number;
  stageTotal: number;
};

/**
 * Saves a completed mission, adds XP and parts currency, and refreshes the
 * pilot's anonymous public projection. Completing a mission twice gives no
 * extra reward.
 */
export async function completeMission(db: PrismaClient, profileId: string, missionId: string, input: CompletionInput, locale: string): Promise<CompletionResult> {
  const mission = await db.mission.findFirstOrThrow({ where: { id: missionId, status: "PUBLISHED" }, include: { questions: { orderBy: { order: "asc" } }, version: { select: { version: true } } } });
  const before = await getGarage(db, profileId, locale);
  const profile = before.profile;
  const existing = await db.missionProgress.findUnique({ where: { profileId_slotKey: { profileId, slotKey: mission.slotKey } } });
  const empty = { partsGained: 0, part: null, partInstalled: false, stageDone: 0, stageTotal: 0 };
  if (existing) return { ...empty, already: true, xpGained: 0, score: existing.score, total: mission.questions.length, level: before.level, leveledUp: false };

  const score = mission.questions.filter((q, i) => input.answers[i] === q.correctIndex).length;
  const after = buildStages(before.stages.flatMap((s) => s.slots.map((x) => (x.slotKey === mission.slotKey ? { ...x, completed: true } : x))));
  const stage = after.find((s) => s.slots.some((x) => x.slotKey === mission.slotKey));
  const level = levelOf(after);
  const newXp = profile.xp + mission.xp;
  const model = modelForLevel(before.models, level);
  const mainDone = after.reduce((n, s) => n + s.done, 0);
  const mainTotal = after.reduce((n, s) => n + s.total, 0);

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
      data: { xp: newXp, level, progressPct: mainTotal ? Math.round((mainDone / mainTotal) * 100) : 0, ...(model ? { modelKey: model.key, carClass: model.carClass } : {}) },
    }),
    db.notification.create({
      data: { profileId, kind: stage?.complete ? "part_installed" : "mission_done", payload: { xp: mission.xp, part: stage?.part ?? null, title: mission.title } },
    }),
  ]);

  return {
    already: false,
    xpGained: mission.xp,
    partsGained: PARTS_CURRENCY_PER_MISSION,
    score,
    total: mission.questions.length,
    level,
    leveledUp: level > before.level,
    part: stage?.part ?? (mission.isChangeQuest ? null : "SPOILER"),
    partInstalled: !!stage?.complete,
    stageDone: stage?.done ?? 0,
    stageTotal: stage?.total ?? 0,
  };
}
