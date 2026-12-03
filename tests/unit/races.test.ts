import { describe, expect, it } from "vitest";
import { finishTime, PENALTY_MS } from "../../src/server/races/service";

describe("race finish time", () => {
  it("adds a penalty for each wrong answer", () => {
    expect(finishTime(20000, 5, 5)).toBe(20000);
    expect(finishTime(20000, 3, 5)).toBe(20000 + 2 * PENALTY_MS);
  });
  it("a slower pilot with all answers right can beat a fast guesser", () => {
    expect(finishTime(40000, 5, 5)).toBeLessThan(finishTime(10000, 1, 5));
  });
});
