import { describe, expect, it } from "vitest";
import { actionForPath, API_ROUTE_ACTIONS, assertCan, can, ForbiddenError, HR_ACTIONS, PILOT_ACTIONS } from "@/server/policy";

const PROGRESS_ACTIONS = ["pilot:self", "progress:self", "garage:self", "lootbox:self", "reminder:self", "notification:self", "race:play", "challenge:self", "leaderboard:read"] as const;

describe("authorization policy", () => {
  it("HR cannot perform any action that reads or changes pilot progress", () => {
    for (const a of PROGRESS_ACTIONS) expect(can("HR", a)).toBe(false);
  });

  it("HR cannot reach any pilot or progress API route", () => {
    const pilotPaths = ["/api/pilot/me", "/api/progress", "/api/progress/abc", "/api/missions/x/complete", "/api/leaderboard", "/api/races/start", "/api/garage/equip", "/api/lootboxes/1/open", "/api/reminders", "/api/notifications"];
    for (const p of pilotPaths) {
      const action = actionForPath(p);
      expect(action, p).not.toBeNull();
      expect(can("HR", action!), p).toBe(false);
    }
  });

  it("there is no action that grants reading other people's progress", () => {
    const all = [...PILOT_ACTIONS, ...HR_ACTIONS] as string[];
    expect(all.some((a) => /progress:(any|all|other)|users?:read/.test(a))).toBe(false);
  });

  it("pilots cannot use HR content actions", () => {
    for (const a of HR_ACTIONS) expect(can("PILOT", a)).toBe(false);
  });

  it("HR can manage content", () => {
    for (const a of HR_ACTIONS) expect(can("HR", a)).toBe(true);
  });

  it("anonymous users can do nothing", () => {
    expect(can(null, "content:read")).toBe(false);
    expect(() => assertCan(undefined, "progress:self")).toThrow();
  });

  it("assertCan throws ForbiddenError for the wrong role", () => {
    expect(() => assertCan("HR", "progress:self")).toThrow(ForbiddenError);
  });

  it("every policy route maps to exactly one action and longest prefix wins", () => {
    expect(actionForPath("/api/hr/stats/x")).toBe("content:stats");
    expect(actionForPath("/api/hr/content/abc")).toBe("content:write");
    expect(actionForPath("/api/health")).toBeNull();
    expect(new Set(API_ROUTE_ACTIONS.map((r) => r.prefix)).size).toBe(API_ROUTE_ACTIONS.length);
  });
});

import { effectiveRole } from "@/server/policy";

describe("view switching", () => {
  it("an admin in pilot view has pilot permissions only", () => {
    const role = effectiveRole("HR", "pilot");
    expect(can(role, "progress:self")).toBe(true);
    expect(can(role, "content:write")).toBe(false);
  });
  it("an admin in HR view still cannot read progress", () => {
    expect(can(effectiveRole("HR", "hr"), "progress:self")).toBe(false);
    expect(can(effectiveRole("HR", undefined), "progress:self")).toBe(false);
  });
  it("a pilot account can never switch to HR", () => {
    expect(effectiveRole("PILOT", "hr")).toBe("PILOT");
  });
});
