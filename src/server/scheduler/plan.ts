/**
 * Mission scheduler. Pure function, no database access.
 *
 * planMissions spreads missions over the onboarding period so that each
 * week's effort is close to the pilot's weekly budget.
 *
 * 1. Sort: mandatory first, then priority (high first), then role/department
 *    match, then journey order.
 * 2. Weeks = ceil(durationDays / 7). Capacity = weeks × budget.
 * 3. Too little content (total ≤ capacity): spread evenly, so each week gets
 *    about total / weeks minutes. Fewer documents → lighter weeks.
 * 4. Too much content: first allow denser weeks, up to MAX_DENSITY × budget.
 *    If that is still not enough, add weeks, up to MAX_EXTENSION × weeks.
 * 5. Missions are placed in sorted order and never move to an earlier week
 *    than a higher-priority mission. A week never goes over its cap unless a
 *    single mission is bigger than the cap (then it gets a week to itself).
 * 6. Anything that still does not fit: mandatory missions are added in extra
 *    weeks past the limit (they are always scheduled); optional missions go
 *    to `overflow` and are offered as side quests.
 */

export type PlannableMission = {
  slotKey: string;
  minutes: number;
  mandatory: boolean;
  priority?: number;
  /** 0 = no match, higher = better match with the pilot's role/department. */
  roleMatch?: number;
  order?: number;
};

export type ScheduleEntry = { slotKey: string; weekIndex: number; weekStart: Date };

export type Schedule = {
  entries: ScheduleEntry[];
  overflow: string[];
  weeks: number;
  weeklyMinutes: number[];
  capPerWeek: number;
  extended: boolean;
};

export const MAX_DENSITY = 1.25;
export const MAX_EXTENSION = 1.25;

export function sortForPlanning(missions: PlannableMission[]): PlannableMission[] {
  return [...missions].sort(
    (a, b) =>
      Number(b.mandatory) - Number(a.mandatory) ||
      (b.priority ?? 0) - (a.priority ?? 0) ||
      (b.roleMatch ?? 0) - (a.roleMatch ?? 0) ||
      (a.order ?? 0) - (b.order ?? 0) ||
      a.slotKey.localeCompare(b.slotKey),
  );
}

/** Monday 00:00 (UTC) of the week containing `d`. */
export function weekStartOf(d: Date): Date {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = (x.getUTCDay() + 6) % 7;
  x.setUTCDate(x.getUTCDate() - day);
  return x;
}

export function addDays(d: Date, days: number): Date {
  const x = new Date(d);
  x.setUTCDate(x.getUTCDate() + days);
  return x;
}

function place(sorted: PlannableMission[], weeks: number, cap: number, first: Date) {
  const total = sorted.reduce((n, m) => n + m.minutes, 0);
  // Even spread: each week aims for total / weeks (never more than the cap).
  const target = Math.max(1, Math.min(cap, total / weeks));
  const load: number[] = Array(weeks).fill(0);
  const entries: ScheduleEntry[] = [];
  const overflow: string[] = [];
  let cum = 0;
  let minWeek = 0;
  let pastLimit = false;
  for (const m of sorted) {
    let w = Math.max(minWeek, Math.min(weeks - 1, Math.floor(cum / target)));
    while (w < load.length && load[w] > 0 && load[w] + m.minutes > cap) w++;
    if (w >= weeks) {
      if (!m.mandatory) {
        overflow.push(m.slotKey);
        continue;
      }
      // Mandatory content is always scheduled, in extra weeks if needed.
      while (load.length <= w) load.push(0);
      pastLimit = true;
    }
    load[w] += m.minutes;
    cum += m.minutes;
    minWeek = w;
    entries.push({ slotKey: m.slotKey, weekIndex: w, weekStart: addDays(first, w * 7) });
  }
  return { entries, overflow, load, pastLimit };
}

export function planMissions(missions: PlannableMission[], weeklyBudgetMinutes: number, startDate: Date, durationDays: number): Schedule {
  if (weeklyBudgetMinutes <= 0) throw new Error("weekly budget must be positive");
  if (durationDays <= 0) throw new Error("duration must be positive");
  const sorted = sortForPlanning(missions).map((m) => ({ ...m, minutes: Math.max(1, Math.round(m.minutes)) }));
  const baseWeeks = Math.max(1, Math.ceil(durationDays / 7));
  const first = weekStartOf(startDate);
  const dense = Math.round(weeklyBudgetMinutes * MAX_DENSITY);
  const longWeeks = Math.ceil(baseWeeks * MAX_EXTENSION);

  // Try the budget first, then denser weeks, then a longer period.
  const attempts = [
    { weeks: baseWeeks, cap: weeklyBudgetMinutes },
    { weeks: baseWeeks, cap: dense },
    { weeks: longWeeks, cap: dense },
  ];
  let result = place(sorted, attempts[0].weeks, attempts[0].cap, first);
  let used = attempts[0];
  for (const a of attempts.slice(1)) {
    if (!result.overflow.length && !result.pastLimit) break;
    result = place(sorted, a.weeks, a.cap, first);
    used = a;
  }
  return {
    entries: result.entries,
    overflow: result.overflow,
    weeks: result.load.length,
    weeklyMinutes: result.load,
    capPerWeek: used.cap,
    extended: result.load.length > baseWeeks,
  };
}
