import type { PrismaClient } from "@prisma/client";
import { mulberry32, randomCallsign } from "@/lib/callsign";
import { bestPossibleMs, simulate, statsFor } from "@/lib/drag";
import { KM_PER_XP } from "@/lib/progress";

/**
 * Drag races between pilots (game physics in src/lib/drag.ts). Each finished
 * race is stored as a GhostRun on the pilot's anonymous PublicPilot, and the
 * next pilot races against that recording. Only callsigns and cars are shown,
 * never names.
 */

/** Races per day that still give XP (stops grinding). */
export const DAILY_REWARDED_RACES = 3;
export const WIN_XP = 20;
export const LOSS_XP = 5;
const DRAG = { path: ["kind"], equals: "drag" } as const;

export type Ghost = { id: string; callsign: string; modelKey: string; finishMs: number; timeline: [number, number][] };
export type LeaderRow = { id: string; callsign: string; level: number; km: number; modelKey: string; wins: number; best: number | null; me: boolean };

const RIVAL_MODELS = ["popular", "octavia-1959", "1000mb", "110r", "favorit", "felicia", "fabia", "octavia", "superb", "kodiaq", "enyaq", "elroq"];

/**
 * Sample rivals so a new install has a field to race against. They are marked
 * isSynthetic and have no user account. Their runs are simulated drivers of
 * different skill. Created once, on first use.
 */
export async function ensureRivals(db: PrismaClient): Promise<void> {
  if (await db.ghostRun.count({ where: { publicPilot: { isSynthetic: true }, statSnapshot: DRAG } })) return;
  const rand = mulberry32(42);
  const existing = await db.publicPilot.findMany({ where: { isSynthetic: true }, orderBy: { level: "asc" } });
  await db.ghostRun.deleteMany({ where: { publicPilot: { isSynthetic: true } } });
  for (let i = 0; i < RIVAL_MODELS.length; i++) {
    let pp = existing[i];
    if (!pp) {
      let callsign = randomCallsign(rand);
      while (await db.publicPilot.findUnique({ where: { callsign } })) callsign = randomCallsign(rand);
      const level = 1 + Math.floor(i * 1.1);
      pp = await db.publicPilot.create({
        data: { callsign, level, xp: 60 * level + Math.floor(rand() * 50), modelKey: RIVAL_MODELS[i], carClass: 1 + Math.floor(i / 2), isSynthetic: true },
      });
    }
    // Simulated drivers: launch revs and shift points of different skill.
    const run = simulate(statsFor(pp.carClass), 3200 + rand() * 2800, 5800 + rand() * 2100);
    await db.ghostRun.create({
      data: { publicPilotId: pp.id, carClass: pp.carClass, statSnapshot: { kind: "drag" }, correct: run.perfectShifts, total: 4, totalMs: run.finishMs, timeline: run.timeline, finishMs: run.finishMs },
    });
  }
}

/** Anonymous leaderboard by km driven. Only the pilot's own row is marked. */
export async function leaderboard(db: PrismaClient, myPublicId: string, limit = 15): Promise<LeaderRow[]> {
  await ensureRivals(db);
  const include = { ghostRuns: { where: { statSnapshot: DRAG }, select: { finishMs: true } } };
  const pilots = await db.publicPilot.findMany({ orderBy: [{ xp: "desc" }, { callsign: "asc" }], take: limit, include });
  const me = pilots.some((p) => p.id === myPublicId) ? [] : await db.publicPilot.findMany({ where: { id: myPublicId }, include });
  const wins = await db.raceResult.groupBy({ by: ["profileId"], where: { won: true }, _count: true });
  const profiles = await db.pilotProfile.findMany({ where: { id: { in: wins.map((w) => w.profileId) } }, select: { id: true, publicPilotId: true } });
  const winsByPublic = new Map(profiles.map((p) => [p.publicPilotId, wins.find((w) => w.profileId === p.id)?._count ?? 0]));
  return [...pilots, ...me].map((p) => ({
    id: p.id,
    callsign: p.callsign,
    level: p.level,
    km: p.xp * KM_PER_XP,
    modelKey: p.modelKey,
    wins: winsByPublic.get(p.id) ?? 0,
    best: p.ghostRuns.length ? Math.min(...p.ghostRuns.map((g) => g.finishMs)) : null,
    me: p.id === myPublicId,
  }));
}

/** Picks a rival: another pilot's recorded run, closest in car class, preferring real pilots. */
export async function pickGhost(db: PrismaClient, myPublicId: string, rand: () => number = Math.random): Promise<Ghost | null> {
  await ensureRivals(db);
  const me = await db.publicPilot.findUnique({ where: { id: myPublicId } });
  const runs = await db.ghostRun.findMany({
    where: { publicPilotId: { not: myPublicId }, statSnapshot: DRAG },
    orderBy: { createdAt: "desc" },
    take: 60,
    include: { publicPilot: { select: { callsign: true, modelKey: true, isSynthetic: true } } },
  });
  if (!runs.length) return null;
  const score = (r: (typeof runs)[number]) => Math.abs(r.carClass - (me?.carClass ?? 1)) + (r.publicPilot.isSynthetic ? 1 : 0) + rand() * 1.5;
  const run = [...runs].sort((a, b) => score(a) - score(b))[0];
  return { id: run.id, callsign: run.publicPilot.callsign, modelKey: run.publicPilot.modelKey, finishMs: run.finishMs, timeline: run.timeline as [number, number][] };
}

export type RaceInput = { ghostRunId: string; finishMs: number; timeline: [number, number][]; perfectShifts: number; launch: string };
export type RaceOutcome = { won: boolean; finishMs: number; ghostFinishMs: number; xp: number; rewarded: boolean };

/** Checks that a time is possible for the car: no faster than perfect driving, and a sane timeline. */
export function plausible(input: RaceInput, carClass: number): boolean {
  if (input.finishMs < bestPossibleMs(statsFor(carClass)) * 0.98 || input.finishMs > 120000) return false;
  const tl = input.timeline;
  return tl.length >= 2 && tl.every((p, i) => i === 0 || (p[0] >= tl[i - 1][0] && p[1] >= tl[i - 1][1])) && tl[tl.length - 1][1] >= 0.99;
}

/** Stores the pilot's run as a ghost, decides the winner and gives XP (capped per day). */
export async function finishRace(db: PrismaClient, profileId: string, input: RaceInput, now = new Date()): Promise<RaceOutcome> {
  const profile = await db.pilotProfile.findUniqueOrThrow({ where: { id: profileId }, include: { publicPilot: true } });
  const ghost = await db.ghostRun.findUniqueOrThrow({ where: { id: input.ghostRunId } });
  if (!plausible(input, profile.publicPilot.carClass)) throw new Error("Race result rejected");
  const won = input.finishMs < ghost.finishMs;
  const myRun = await db.ghostRun.create({
    data: {
      publicPilotId: profile.publicPilotId,
      carClass: profile.publicPilot.carClass,
      statSnapshot: { kind: "drag", launch: input.launch },
      correct: input.perfectShifts,
      total: 4,
      totalMs: input.finishMs,
      timeline: input.timeline,
      finishMs: input.finishMs,
    },
  });

  const day = now.toISOString().slice(0, 10);
  const ledger = await db.dailyRewardLedger.upsert({
    where: { profileId_day_kind: { profileId, day, kind: "race" } },
    create: { profileId, day, kind: "race", count: 1 },
    update: { count: { increment: 1 } },
  });
  const rewarded = ledger.count <= DAILY_REWARDED_RACES;
  const xp = rewarded ? (won ? WIN_XP : LOSS_XP) : 0;
  await db.$transaction([
    db.raceResult.create({ data: { profileId, opponentRun: ghost.id, myRun: myRun.id, won, xp, parts: 0 } }),
    ...(xp
      ? [
          db.pilotProfile.update({ where: { id: profileId }, data: { xp: { increment: xp } } }),
          db.publicPilot.update({ where: { id: profile.publicPilotId }, data: { xp: { increment: xp } } }),
        ]
      : []),
  ]);
  return { won, finishMs: input.finishMs, ghostFinishMs: ghost.finishMs, xp, rewarded };
}
