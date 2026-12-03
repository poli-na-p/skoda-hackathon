import type { PrismaClient } from "@prisma/client";
import { getPilotCatalog } from "../pilot/catalog";
import { planMissions, weekStartOf } from "./plan";

export const MIN_REMAINING_DAYS = 28;
const DAY = 86_400_000;

/** Onboarding length for a pilot: journey default, or the per-role override. */
export function onboardingDays(journey: { durationDays: number; roleOverrides: unknown } | null, roleTag: string | null): number {
  if (!journey) return 180;
  const overrides = (journey.roleOverrides ?? {}) as Record<string, number>;
  return (roleTag && overrides[roleTag]) || journey.durationDays;
}

/**
 * Recalculates one pilot's schedule from this week on. Completed missions
 * keep their place in history; the rest are re-planned over the remaining
 * onboarding days with the pilot's current weekly budget.
 */
export async function replanPilot(db: PrismaClient, profileId: string, now = new Date()) {
  const profile = await db.pilotProfile.findUniqueOrThrow({ where: { id: profileId }, include: { journey: true, user: { select: { locale: true } } } });
  const catalog = await getPilotCatalog(db, profile, profile.user.locale ?? "en");
  const total = onboardingDays(profile.journey, profile.roleTag);
  const elapsed = Math.floor((now.getTime() - profile.startDate.getTime()) / DAY);
  const remaining = Math.max(MIN_REMAINING_DAYS, total - Math.max(0, elapsed));
  const from = new Date(Math.max(now.getTime(), profile.startDate.getTime()));
  // Experienced leaders (first-run answer) get only the mandatory topics on their route; the rest become optional extras.
  const experienced = profile.interests.includes("experience:experienced");
  const unfinished = catalog.main.filter((s) => !s.completed);
  const open = experienced ? unfinished.filter((s) => s.mandatory) : unfinished;
  const extras = experienced ? unfinished.filter((s) => !s.mandatory).map((s) => s.slotKey) : [];
  const plan = planMissions(
    open.map((s) => ({ slotKey: s.slotKey, minutes: s.minutes, mandatory: s.mandatory, priority: s.priority, roleMatch: s.roleMatch, order: s.order })),
    profile.weeklyBudgetMin,
    from,
    remaining,
  );
  const currentWeek = weekStartOf(from);
  const offset = Math.round((currentWeek.getTime() - weekStartOf(profile.startDate).getTime()) / (7 * DAY));
  await db.$transaction([
    db.scheduleEntry.deleteMany({ where: { profileId, slotKey: { notIn: [...catalog.completed] } } }),
    db.scheduleEntry.createMany({
      data: [
        ...plan.entries.map((e) => ({ profileId, slotKey: e.slotKey, weekIndex: e.weekIndex + Math.max(0, offset), weekStart: e.weekStart, kind: "MAIN" as const })),
        ...[...plan.overflow, ...extras].map((slotKey) => ({ profileId, slotKey, weekIndex: -1, weekStart: currentWeek, kind: "SIDE" as const })),
      ],
      skipDuplicates: true,
    }),
  ]);
  return plan;
}

export async function replanAll(db: PrismaClient) {
  const profiles = await db.pilotProfile.findMany({ select: { id: true } });
  for (const p of profiles) await replanPilot(db, p.id);
  return profiles.length;
}
