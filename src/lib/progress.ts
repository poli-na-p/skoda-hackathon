/**
 * Leader's Drive progress model. Pure functions, shared by server and UI.
 *
 * Each topic (document group) in the pilot's route is a level. Finishing all
 * main missions of a topic installs one car part. Ten parts make the car.
 * XP from missions is the "fuel" that fills the current level.
 */

export const CAR_PARTS = ["CHASSIS", "WHEELS", "HEADLIGHTS", "STEERING", "ENGINE", "SEATS", "BODY", "BRAKES", "ELECTRONICS", "PAINT"] as const;
export type CarPartKey = (typeof CAR_PARTS)[number] | "SPOILER";
export const PARTS_CURRENCY_PER_MISSION = 10;
export const KM_PER_XP = 2;

export type StageSlot = { slotKey: string; groupKey: string; topicTitle: string; xp: number; completed: boolean };

export type Stage = {
  index: number;
  groupKey: string;
  title: string;
  part: CarPartKey;
  slots: StageSlot[];
  done: number;
  total: number;
  xpDone: number;
  xpTotal: number;
  complete: boolean;
};

/** Groups ordered slots into stages (one per topic) and assigns car parts. */
export function buildStages(slots: StageSlot[]): Stage[] {
  const order: string[] = [];
  const byGroup = new Map<string, StageSlot[]>();
  for (const s of slots) {
    if (!byGroup.has(s.groupKey)) {
      order.push(s.groupKey);
      byGroup.set(s.groupKey, []);
    }
    byGroup.get(s.groupKey)!.push(s);
  }
  return order.map((g, i) => {
    const list = byGroup.get(g)!;
    const done = list.filter((s) => s.completed).length;
    return {
      index: i,
      groupKey: g,
      title: list[0].topicTitle,
      part: CAR_PARTS[Math.min(i, CAR_PARTS.length - 1)],
      slots: list,
      done,
      total: list.length,
      xpDone: list.filter((s) => s.completed).reduce((n, s) => n + s.xp, 0),
      xpTotal: list.reduce((n, s) => n + s.xp, 0),
      complete: done === list.length,
    };
  });
}

/** A part is installed when every stage mapped to it is complete. */
export function installedParts(stages: Stage[]): Set<CarPartKey> {
  const out = new Set<CarPartKey>();
  for (const p of CAR_PARTS) {
    const mine = stages.filter((s) => s.part === p);
    if (mine.length && mine.every((s) => s.complete)) out.add(p);
  }
  return out;
}

/** Current level: the first unfinished stage (1-based). */
export function currentStage(stages: Stage[]): Stage | null {
  return stages.find((s) => !s.complete) ?? null;
}

export function levelOf(stages: Stage[]): number {
  const cur = currentStage(stages);
  return cur ? cur.index + 1 : stages.length + 1;
}

/** Highest model whose minimum level the pilot has reached. */
export function modelForLevel<T extends { minLevel: number }>(models: T[], level: number): T | undefined {
  return [...models].sort((a, b) => b.minLevel - a.minLevel).find((m) => m.minLevel <= level);
}
