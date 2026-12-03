import { describe, expect, it } from "vitest";
import { MAX_DENSITY, MAX_EXTENSION, planMissions, type PlannableMission } from "@/server/scheduler/plan";

const start = new Date("2026-01-07T10:00:00Z"); // a Wednesday
const mk = (n: number, minutes: number, extra: Partial<PlannableMission> = {}): PlannableMission[] =>
  Array.from({ length: n }, (_, i) => ({ minutes, mandatory: false, order: i, ...extra, slotKey: `${extra.slotKey ?? "m"}${i}` }));

describe("planMissions", () => {
  it("returns an empty schedule for no missions", () => {
    const s = planMissions([], 120, start, 180);
    expect(s.entries).toEqual([]);
    expect(s.weeks).toBe(26);
  });

  it("uses the configured duration, not a fixed 90 days", () => {
    expect(planMissions(mk(1, 10), 60, start, 180).weeks).toBe(26);
    expect(planMissions(mk(1, 10), 60, start, 90).weeks).toBe(13);
    expect(planMissions(mk(1, 10), 60, start, 240).weeks).toBe(35);
  });

  it("weeks start on Monday", () => {
    const s = planMissions(mk(1, 10), 60, start, 14);
    expect(s.entries[0].weekStart.toISOString()).toBe("2026-01-05T00:00:00.000Z");
  });

  it("keeps every week within the budget when content fits", () => {
    const s = planMissions(mk(40, 25), 120, start, 180);
    expect(s.overflow).toEqual([]);
    expect(Math.max(...s.weeklyMinutes)).toBeLessThanOrEqual(120);
    expect(s.entries).toHaveLength(40);
  });

  it("spreads little content evenly instead of front-loading it", () => {
    const s = planMissions(mk(13, 10), 240, start, 182); // 26 weeks, 13 missions
    const used = s.weeklyMinutes.filter((m) => m > 0).length;
    expect(used).toBe(13);
    expect(Math.max(...s.weeklyMinutes)).toBe(10);
    // Last mission lands in the second half of the onboarding, not week 1.
    expect(s.entries.at(-1)!.weekIndex).toBeGreaterThan(20);
  });

  it("fills weeks close to the budget when there is a lot of content", () => {
    const s = planMissions(mk(52, 60), 120, start, 182); // exactly 2 per week
    expect(s.weeklyMinutes.every((m) => m === 120)).toBe(true);
  });

  it("gets denser (up to MAX_DENSITY) before extending the period", () => {
    const s = planMissions(mk(70, 50), 120, start, 182); // 3500 min vs 3120 capacity
    expect(s.extended).toBe(false);
    expect(Math.max(...s.weeklyMinutes)).toBeLessThanOrEqual(120 * MAX_DENSITY);
    expect(s.overflow).toEqual([]);
  });

  it("extends the period (up to MAX_EXTENSION) when density is not enough", () => {
    const s = planMissions(mk(80, 60), 120, start, 182);
    expect(s.extended).toBe(true);
    expect(s.weeks).toBeLessThanOrEqual(Math.ceil(26 * MAX_EXTENSION));
  });

  it("moves optional content that still does not fit to overflow, but always schedules mandatory content", () => {
    const missions = [...mk(10, 60, { slotKey: "req", mandatory: true }), ...mk(30, 60, { slotKey: "opt" })];
    const s = planMissions(missions, 60, start, 14); // 2 weeks → max 3 weeks
    const scheduled = new Set(s.entries.map((e) => e.slotKey));
    for (let i = 0; i < 10; i++) expect(scheduled.has(`req${i}`)).toBe(true);
    expect(s.overflow.length).toBeGreaterThan(0);
    expect(s.overflow.every((k) => k.startsWith("opt"))).toBe(true);
  });

  it("schedules mandatory and high-priority missions first", () => {
    const missions: PlannableMission[] = [
      { slotKey: "optional-low", minutes: 30, mandatory: false, priority: 0, order: 0 },
      { slotKey: "optional-high", minutes: 30, mandatory: false, priority: 5, order: 1 },
      { slotKey: "mandatory", minutes: 30, mandatory: true, order: 2 },
      { slotKey: "role-match", minutes: 30, mandatory: false, priority: 0, roleMatch: 2, order: 3 },
    ];
    const s = planMissions(missions, 30, start, 28);
    const week = (k: string) => s.entries.find((e) => e.slotKey === k)!.weekIndex;
    expect(week("mandatory")).toBeLessThan(week("optional-high"));
    expect(week("optional-high")).toBeLessThan(week("role-match"));
    expect(week("role-match")).toBeLessThan(week("optional-low"));
  });

  it("never schedules a lower-priority mission before a higher-priority one", () => {
    const missions = mk(30, 17).map((m, i) => ({ ...m, mandatory: i % 3 === 0, priority: i % 4 }));
    const s = planMissions(missions, 60, start, 70);
    const weeks = s.entries.map((e) => e.weekIndex);
    expect([...weeks].sort((a, b) => a - b)).toEqual(weeks);
  });

  it("gives a mission bigger than the budget a week to itself", () => {
    const s = planMissions([{ slotKey: "big", minutes: 200, mandatory: true }, ...mk(3, 20)], 60, start, 28);
    const bigWeek = s.entries.find((e) => e.slotKey === "big")!.weekIndex;
    expect(s.entries.filter((e) => e.weekIndex === bigWeek)).toHaveLength(1);
  });

  it("a bigger budget means a denser schedule and fewer weeks in use", () => {
    const missions = mk(30, 30);
    const slow = planMissions(missions, 60, start, 180);
    const fast = planMissions(missions, 240, start, 180);
    expect(Math.max(...fast.weeklyMinutes)).toBeGreaterThanOrEqual(Math.max(...slow.weeklyMinutes));
    expect(slow.overflow).toEqual([]);
  });

  it("rejects invalid input", () => {
    expect(() => planMissions([], 0, start, 180)).toThrow();
    expect(() => planMissions([], 60, start, 0)).toThrow();
  });
});
