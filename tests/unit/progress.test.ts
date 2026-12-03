import { describe, expect, it } from "vitest";
import { carProgress, levelForXp, modelForLevel, partForMission, XP_PER_LEVEL } from "@/lib/progress";

describe("levels", () => {
  it("starts at level 1 and goes up every XP_PER_LEVEL", () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(XP_PER_LEVEL - 1)).toBe(1);
    expect(levelForXp(XP_PER_LEVEL)).toBe(2);
  });
  it("picks the highest unlocked model", () => {
    const models = [{ key: "a", minLevel: 1 }, { key: "b", minLevel: 3 }, { key: "c", minLevel: 5 }];
    expect(modelForLevel(models, 4)?.key).toBe("b");
    expect(modelForLevel(models, 9)?.key).toBe("c");
  });
});

describe("car progress", () => {
  it("is empty with nothing done and complete when all main missions are done", () => {
    expect(carProgress(0, 14).fill.every((f) => f === 0)).toBe(true);
    const done = carProgress(14, 14);
    expect(done.complete).toBe(true);
    expect(done.fill.every((f) => f === 1)).toBe(true);
  });
  it("builds parts in order: chassis first, finish last", () => {
    const half = carProgress(7, 14);
    expect(half.fill.slice(0, 3)).toEqual([1, 1, 1]);
    expect(half.fill[6]).toBe(0);
    expect(partForMission(0, 14)).toBe("CHASSIS");
    expect(partForMission(13, 14)).toBe("FINISH");
  });
  it("handles no missions", () => {
    expect(carProgress(0, 0).pct).toBe(0);
  });
});
