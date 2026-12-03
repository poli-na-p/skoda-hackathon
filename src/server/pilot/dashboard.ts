import { db } from "../db";
import { levelForXp, xpIntoLevel, carProgress, modelForLevel, partForMission } from "@/lib/progress";
import { weekStartOf } from "../scheduler/plan";
import { getPilotCatalog, type SlotView } from "./catalog";

export type ScheduledSlot = SlotView & { weekIndex: number; weekStart: Date };

/** Everything the pilot pages need, for the signed-in pilot only. */
export async function getPitData(profileId: string, locale: string) {
  const profile = await db.pilotProfile.findUniqueOrThrow({ where: { id: profileId }, include: { publicPilot: { select: { modelKey: true } } } });
  const [catalog, entries, model] = await Promise.all([
    getPilotCatalog(db, profile, locale),
    db.scheduleEntry.findMany({ where: { profileId }, orderBy: [{ weekIndex: "asc" }] }),
    db.skodaModel.findUnique({ where: { key: profile.publicPilot.modelKey } }),
  ]);
  const bySlot = new Map(catalog.main.map((s) => [s.slotKey, s]));
  const scheduled: ScheduledSlot[] = entries
    .filter((e) => e.kind === "MAIN" && bySlot.has(e.slotKey))
    .map((e) => ({ ...bySlot.get(e.slotKey)!, weekIndex: e.weekIndex, weekStart: e.weekStart }));
  const thisWeek = weekStartOf(new Date()).getTime();
  const done = catalog.main.filter((s) => s.completed).length;
  const total = catalog.main.length;
  const next = scheduled.find((s) => !s.completed) ?? catalog.main.find((s) => !s.completed) ?? null;
  const level = levelForXp(profile.xp);
  const models = model ? [] : await db.skodaModel.findMany();
  return {
    profile,
    level,
    xp: xpIntoLevel(profile.xp),
    car: carProgress(done, total),
    done,
    total,
    model: model ?? modelForLevel(models, level) ?? null,
    scheduled,
    thisWeek: scheduled.filter((s) => s.weekStart.getTime() === thisWeek || (s.weekStart.getTime() < thisWeek && !s.completed)),
    currentWeekStart: thisWeek,
    next,
    nextPart: next ? partForMission(done, total) : null,
  };
}
