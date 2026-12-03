import { describe, expect, it } from "vitest";
import { buildStages, CAR_PARTS, currentStage, installedParts, levelOf, modelForLevel, type StageSlot } from "@/lib/progress";

const slot = (g: string, i: number, completed = false): StageSlot => ({ slotKey: `${g}:${i}`, groupKey: g, topicTitle: g.toUpperCase(), xp: 50, completed });

describe("stages and car parts", () => {
  it("makes one stage per topic, in route order, with one part each", () => {
    const stages = buildStages([slot("a", 0), slot("a", 1), slot("b", 0), slot("c", 0)]);
    expect(stages.map((s) => s.groupKey)).toEqual(["a", "b", "c"]);
    expect(stages.map((s) => s.part)).toEqual(["CHASSIS", "WHEELS", "HEADLIGHTS"]);
  });

  it("installs a part only when every mission of its topic is done", () => {
    const stages = buildStages([slot("a", 0, true), slot("a", 1, true), slot("b", 0, true), slot("b", 1)]);
    expect([...installedParts(stages)]).toEqual(["CHASSIS"]);
    expect(currentStage(stages)?.groupKey).toBe("b");
    expect(levelOf(stages)).toBe(2);
  });

  it("counts fuel (XP) per stage", () => {
    const [a] = buildStages([slot("a", 0, true), slot("a", 1)]);
    expect(a.xpDone).toBe(50);
    expect(a.xpTotal).toBe(100);
  });

  it("maps topics beyond ten to the last part", () => {
    const stages = buildStages(Array.from({ length: 12 }, (_, i) => slot(`g${i}`, 0, true)));
    expect(stages[11].part).toBe(CAR_PARTS[9]);
    expect(installedParts(stages).size).toBe(10);
    expect(levelOf(stages)).toBe(13);
  });

  it("picks the highest unlocked Škoda model", () => {
    const models = [{ key: "a", minLevel: 1 }, { key: "b", minLevel: 3 }];
    expect(modelForLevel(models, 4)?.key).toBe("b");
  });
});
