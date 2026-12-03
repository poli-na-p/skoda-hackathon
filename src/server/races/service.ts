import type { PrismaClient } from "@prisma/client";
import { mulberry32, randomCallsign } from "@/lib/callsign";
import { KM_PER_XP } from "@/lib/progress";

/**
 * Ghost races between pilots. A race is five quiz questions from the published
 * missions, against the clock. Each finished race is stored as a GhostRun on the
 * pilot's anonymous PublicPilot, and the next pilot races against that ghost.
 * Only callsigns and cars are shown, never names.
 */

export const RACE_QUESTIONS = 5;
/** Seconds added to the finish time for each wrong answer. */
export const PENALTY_MS = 8000;
/** Races per day that still give XP (stops grinding). */
export const DAILY_REWARDED_RACES = 3;
export const WIN_XP = 20;
export const LOSS_XP = 5;

export type RaceQuestion = { id: string; prompt: string; options: string[] };
export type Ghost = { id: string; callsign: string; modelKey: string; finishMs: number; correct: number; timeline: [number, number][] };
export type LeaderRow = { id: string; callsign: string; level: number; km: number; modelKey: string; wins: number; best: number | null; me: boolean };

/** Finish time: answer time plus a penalty for every wrong answer. Lower is better. */
export function finishTime(totalMs: number, correct: number, total: number): number {
  return Math.round(totalMs + (total - correct) * PENALTY_MS);
}

const RIVAL_MODELS = ["popular", "octavia-1959", "1000mb", "110r", "favorit", "felicia", "fabia", "octavia", "superb", "kodiaq", "enyaq", "elroq"];

/**
 * Sample rivals so a new install has a field to race against. They are marked
 * isSynthetic and have no user account. Created once, on first use.
 */
export async function ensureRivals(db: PrismaClient): Promise<void> {
  if (await db.publicPilot.count({ where: { isSynthetic: true } })) return;
  const rand = mulberry32(42);
  for (let i = 0; i < RIVAL_MODELS.length; i++) {
    let callsign = randomCallsign(rand);
    while (await db.publicPilot.findUnique({ where: { callsign } })) callsign = randomCallsign(rand);
    const level = 1 + Math.floor(i * 1.1);
    const pp = await db.publicPilot.create({
      data: { callsign, level, xp: 60 * level + Math.floor(rand() * 50), modelKey: RIVAL_MODELS[i], carClass: 1 + Math.floor(i / 2), isSynthetic: true },
    });
    const correct = 2 + Math.floor(rand() * 4);
    const totalMs = 25000 + Math.floor(rand() * 35000);
    const timeline: [number, number][] = Array.from({ length: RACE_QUESTIONS }, (_, q) => [Math.round(((q + 1) / RACE_QUESTIONS) * totalMs), (q + 1) / RACE_QUESTIONS]);
    await db.ghostRun.create({
      data: { publicPilotId: pp.id, carClass: pp.carClass, statSnapshot: {}, correct, total: RACE_QUESTIONS, totalMs, timeline, finishMs: finishTime(totalMs, correct, RACE_QUESTIONS) },
    });
  }
}

/** Anonymous leaderboard by km driven. Only the pilot's own row is marked. */
export async function leaderboard(db: PrismaClient, myPublicId: string, limit = 15): Promise<LeaderRow[]> {
  await ensureRivals(db);
  const pilots = await db.publicPilot.findMany({ orderBy: [{ xp: "desc" }, { callsign: "asc" }], take: limit, include: { ghostRuns: { select: { finishMs: true } } } });
  const me = pilots.some((p) => p.id === myPublicId) ? [] : await db.publicPilot.findMany({ where: { id: myPublicId }, include: { ghostRuns: { select: { finishMs: true } } } });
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

/** Random quiz questions from published missions, preferring the pilot's language. Answers stay on the server. */
export async function raceQuestions(db: PrismaClient, locale: string, rand: () => number = Math.random): Promise<RaceQuestion[]> {
  const all = await db.question.findMany({
    where: { mission: { status: "PUBLISHED", document: { archivedAt: null } } },
    select: { id: true, prompt: true, options: true, mission: { select: { document: { select: { language: true } } } } },
  });
  const mine = all.filter((q) => q.mission.document.language === locale);
  const pool = (mine.length >= RACE_QUESTIONS ? mine : all).filter((q) => q.options.length >= 2);
  const picked: typeof pool = [];
  const left = [...pool];
  while (picked.length < RACE_QUESTIONS && left.length) picked.push(left.splice(Math.floor(rand() * left.length), 1)[0]);
  return picked.map((q) => ({ id: q.id, prompt: q.prompt, options: q.options }));
}

/** Picks a rival ghost: another pilot's run, closest in car class, preferring real pilots. */
export async function pickGhost(db: PrismaClient, myPublicId: string, rand: () => number = Math.random): Promise<Ghost | null> {
  await ensureRivals(db);
  const me = await db.publicPilot.findUnique({ where: { id: myPublicId } });
  const runs = await db.ghostRun.findMany({
    where: { publicPilotId: { not: myPublicId } },
    orderBy: { createdAt: "desc" },
    take: 60,
    include: { publicPilot: { select: { callsign: true, modelKey: true, isSynthetic: true } } },
  });
  if (!runs.length) return null;
  const score = (r: (typeof runs)[number]) => Math.abs(r.carClass - (me?.carClass ?? 1)) + (r.publicPilot.isSynthetic ? 1 : 0) + rand();
  const run = [...runs].sort((a, b) => score(a) - score(b))[0];
  return { id: run.id, callsign: run.publicPilot.callsign, modelKey: run.publicPilot.modelKey, finishMs: run.finishMs, correct: run.correct, timeline: run.timeline as [number, number][] };
}

export type RaceInput = { questionIds: string[]; answers: number[]; timesMs: number[]; ghostRunId: string };
export type RaceOutcome = { won: boolean; correct: number; total: number; finishMs: number; ghostFinishMs: number; xp: number; rewarded: boolean; correctIndexes: number[] };

/** Scores a race on the server, stores the pilot's ghost and gives XP (capped per day). */
export async function finishRace(db: PrismaClient, profileId: string, input: RaceInput, now = new Date()): Promise<RaceOutcome> {
  const profile = await db.pilotProfile.findUniqueOrThrow({ where: { id: profileId }, include: { publicPilot: true } });
  const ghost = await db.ghostRun.findUniqueOrThrow({ where: { id: input.ghostRunId } });
  const ids = input.questionIds.slice(0, RACE_QUESTIONS);
  const questions = await db.question.findMany({ where: { id: { in: ids } }, select: { id: true, correctIndex: true } });
  const byId = new Map(questions.map((q) => [q.id, q.correctIndex]));
  const correctIndexes = ids.map((id) => byId.get(id) ?? -1);
  const correct = ids.filter((id, i) => byId.get(id) === input.answers[i]).length;
  // Each answer counts 1–60 s, so a stalled tab cannot help or break the result.
  const times = ids.map((_, i) => Math.min(Math.max(Number(input.timesMs[i]) || 0, 1000), 60000));
  const totalMs = times.reduce((a, b) => a + b, 0);
  const finishMs = finishTime(totalMs, correct, ids.length);
  const won = finishMs < ghost.finishMs;

  let elapsed = 0;
  const timeline: [number, number][] = times.map((t, i) => [(elapsed += t), (i + 1) / ids.length]);
  const myRun = await db.ghostRun.create({
    data: { publicPilotId: profile.publicPilotId, carClass: profile.publicPilot.carClass, statSnapshot: {}, correct, total: ids.length, totalMs, timeline, finishMs },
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
  return { won, correct, total: ids.length, finishMs, ghostFinishMs: ghost.finishMs, xp, rewarded, correctIndexes };
}
