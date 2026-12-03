/** Levels and car-building progress. Pure functions, shared by server and UI. */

export const XP_PER_LEVEL = 150;
export const PARTS_CURRENCY_PER_MISSION = 10;

export const CAR_PARTS = ["CHASSIS", "ENGINE", "SUSPENSION", "BODY", "INTERIOR", "ELECTRONICS", "FINISH"] as const;
export type CarPartKey = (typeof CAR_PARTS)[number];

export function levelForXp(xp: number): number {
  return Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1;
}

export function xpIntoLevel(xp: number): { current: number; needed: number } {
  return { current: Math.max(0, xp) % XP_PER_LEVEL, needed: XP_PER_LEVEL };
}

/**
 * Each completed main mission adds a component to the car. The main missions
 * are split evenly over the 7 parts, so the car is complete when all main
 * missions are done.
 */
export function carProgress(done: number, total: number) {
  const ratio = total > 0 ? Math.min(1, done / total) : 0;
  const scaled = ratio * CAR_PARTS.length;
  const fill = CAR_PARTS.map((_, i) => Math.max(0, Math.min(1, scaled - i)));
  const current = Math.min(CAR_PARTS.length - 1, Math.floor(scaled));
  return { pct: Math.round(ratio * 100), fill, current, complete: total > 0 && done >= total };
}

/** The car part that the n-th completed main mission (0-based) works on. */
export function partForMission(index: number, total: number): CarPartKey {
  if (total <= 0) return "CHASSIS";
  return CAR_PARTS[Math.min(CAR_PARTS.length - 1, Math.floor((index * CAR_PARTS.length) / total))];
}

/** Highest model whose minimum level the pilot has reached. */
export function modelForLevel<T extends { minLevel: number }>(models: T[], level: number): T | undefined {
  return [...models].sort((a, b) => b.minLevel - a.minLevel).find((m) => m.minLevel <= level);
}
