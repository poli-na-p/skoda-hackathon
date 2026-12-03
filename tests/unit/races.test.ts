import { describe, expect, it } from "vitest";
import { bestPossibleMs, launch, launchQuality, progressAt, shiftQuality, simulate, statsFor, step, TRACK_M } from "../../src/lib/drag";
import { plausible } from "../../src/server/races/service";

describe("drag race physics", () => {
  it("rates the launch and the shifts by the rev counter zones", () => {
    expect(launchQuality(3000)).toBe("bog");
    expect(launchQuality(4800)).toBe("perfect");
    expect(launchQuality(7500)).toBe("spin");
    expect(shiftQuality(5000)).toBe("early");
    expect(shiftQuality(7000)).toBe("perfect");
    expect(shiftQuality(7900)).toBe("late");
  });

  it("good driving beats sloppy driving, and a better car is faster", () => {
    const s = statsFor(1);
    expect(simulate(s, 5000, 7100).finishMs).toBeLessThan(simulate(s, 3000, 5500).finishMs);
    expect(bestPossibleMs(statsFor(5))).toBeLessThan(bestPossibleMs(statsFor(1)));
  });

  it("does not move without gas and finishes at the track length", () => {
    let st = launch(5000);
    for (let i = 0; i < 60; i++) st = step(st, { gas: false, shift: false }, 1 / 60, statsFor(1));
    expect(st.dist).toBeLessThan(3); // only idle creep
    const run = simulate(statsFor(1), 5000, 7100);
    expect(run.timeline.at(-1)).toEqual([run.finishMs, 1]);
    expect(progressAt(run.timeline, run.finishMs / 2)).toBeLessThan(0.5);
    expect(TRACK_M).toBe(402);
  });

  it("rejects impossible times", () => {
    const run = simulate(statsFor(1), 5000, 7100);
    const input = { ghostRunId: "g", finishMs: run.finishMs, timeline: run.timeline, perfectShifts: 4, launch: "perfect" };
    expect(plausible(input, 1)).toBe(true);
    expect(plausible({ ...input, finishMs: 3000 }, 1)).toBe(false);
  });
});
