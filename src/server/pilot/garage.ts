import type { PrismaClient } from "@prisma/client";
import { buildStages, currentStage, installedParts, KM_PER_XP, levelOf, modelForLevel } from "@/lib/progress";
import { getPilotCatalog, type SlotView } from "./catalog";
import appConfig from "@config/app.json";

/**
 * Everything the garage, route map and profile need for one pilot.
 * Stages follow the pilot's schedule, so the next level is what's planned next.
 */
export async function getGarage(db: PrismaClient, profileId: string, locale: string) {
  const profile = await db.pilotProfile.findUniqueOrThrow({ where: { id: profileId } });
  const [catalog, entries, progress, models] = await Promise.all([
    getPilotCatalog(db, profile, locale),
    db.scheduleEntry.findMany({ where: { profileId, kind: "MAIN" } }),
    db.missionProgress.findMany({ where: { profileId }, select: { completedAt: true, slotKey: true, score: true, missionId: true } }),
    db.skodaModel.findMany({ orderBy: { minLevel: "asc" } }),
  ]);
  const week = new Map(entries.map((e) => [e.slotKey, e.weekIndex]));
  const ordered = [...catalog.main].sort((a, b) => (week.get(a.slotKey) ?? 999) - (week.get(b.slotKey) ?? 999) || a.order - b.order);
  // Keep each topic together, ordered by its earliest scheduled mission.
  const firstWeek = new Map<string, number>();
  ordered.forEach((s, i) => {
    const g = s.mission.document.groupKey;
    if (!firstWeek.has(g)) firstWeek.set(g, i);
  });
  const grouped = [...ordered].sort((a, b) => firstWeek.get(a.mission.document.groupKey)! - firstWeek.get(b.mission.document.groupKey)! || a.order - b.order);
  const bySlot = new Map<string, SlotView>(grouped.map((s) => [s.slotKey, s]));
  const stages = buildStages(
    grouped.map((s) => ({ slotKey: s.slotKey, groupKey: s.mission.document.groupKey, topicTitle: s.mission.document.title, xp: s.mission.xp, completed: s.completed })),
  );
  const current = currentStage(stages);
  const nextSlot = current?.slots.find((s) => !s.completed);
  const level = levelOf(stages);
  const activeDays = new Set(progress.map((p) => p.completedAt.toISOString().slice(0, 10))).size;
  const todayKey = new Date().toISOString().slice(0, 10);
  const sideDone = catalog.side.some((s) => s.completed);
  return {
    profile,
    stages,
    current,
    level,
    installed: installedParts(stages),
    spoiler: sideDone,
    next: nextSlot ? bySlot.get(nextSlot.slotKey)! : null,
    nextIndex: current && nextSlot ? current.slots.indexOf(nextSlot) + 1 : 0,
    side: catalog.side,
    km: profile.xp * KM_PER_XP,
    activeDays,
    missionsDone: progress.length,
    todayXp: progress.filter((p) => p.completedAt.toISOString().slice(0, 10) === todayKey).length,
    // The car every pilot builds part by part (config/app.json buildModel).
    model: models.find((m) => m.key === appConfig.buildModel) ?? modelForLevel(models, level) ?? models[0] ?? null,
    models,
    bySlot,
    week,
  };
}
