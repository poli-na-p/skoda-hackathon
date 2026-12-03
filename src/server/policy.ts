/**
 * Authorization rules. Every route handler and server action calls `can` or
 * `assertCan` before touching data. The UI hides things too, but this is the
 * real gate.
 *
 * Key privacy rule: no action lets anyone read another person's progress.
 * HR gets content actions only, plus `content:stats`, which returns
 * aggregates with a minimum group size (see K_ANONYMITY_MIN).
 */
export type Role = "PILOT" | "HR";

export const PILOT_ACTIONS = [
  "pilot:self", // own profile, settings, data deletion
  "progress:self", // own missions, schedule, car
  "leaderboard:read", // anonymous projection only
  "race:play",
  "garage:self",
  "lootbox:self",
  "reminder:self",
  "notification:self",
  "challenge:self",
] as const;

export const HR_ACTIONS = [
  "content:read",
  "content:write", // upload, tag, edit missions, versions
  "content:publish",
  "content:archive",
  "content:stats", // aggregated, k-anonymous per-mission stats only
  "journey:manage",
  "challenge:manage",
  "audit:read",
] as const;

export type Action = (typeof PILOT_ACTIONS)[number] | (typeof HR_ACTIONS)[number];

const POLICY: Record<Role, ReadonlySet<Action>> = {
  PILOT: new Set<Action>(PILOT_ACTIONS),
  HR: new Set<Action>(HR_ACTIONS),
};

/** Minimum group size before any aggregate is shown (k-anonymity). */
export const K_ANONYMITY_MIN = 5;

/**
 * The role used for permission checks. A PILOT account is always a pilot.
 * An HR account (admin) works in the HR view by default and can switch to its
 * own pilot view; it never has both sets of permissions at once.
 */
export function effectiveRole(accountRole: Role, mode: string | undefined | null): Role {
  return accountRole === "HR" && mode === "pilot" ? "PILOT" : accountRole;
}

export function can(role: Role | null | undefined, action: Action): boolean {
  if (!role) return false;
  return POLICY[role]?.has(action) ?? false;
}

export class ForbiddenError extends Error {
  status = 403;
  constructor(public action: Action) {
    super(`Forbidden: ${action}`);
  }
}

export class UnauthenticatedError extends Error {
  status = 401;
  constructor() {
    super("Not signed in");
  }
}

export function assertCan(role: Role | null | undefined, action: Action): void {
  if (!role) throw new UnauthenticatedError();
  if (!can(role, action)) throw new ForbiddenError(action);
}

/**
 * Route prefixes and the action each requires. Used by `apiRoute` and by the
 * tests that check HR cannot reach any progress endpoint.
 */
export const API_ROUTE_ACTIONS: { prefix: string; action: Action }[] = [
  { prefix: "/api/pilot", action: "pilot:self" },
  { prefix: "/api/progress", action: "progress:self" },
  { prefix: "/api/missions", action: "progress:self" },
  { prefix: "/api/media", action: "progress:self" },
  { prefix: "/api/leaderboard", action: "leaderboard:read" },
  { prefix: "/api/races", action: "race:play" },
  { prefix: "/api/garage", action: "garage:self" },
  { prefix: "/api/lootboxes", action: "lootbox:self" },
  { prefix: "/api/reminders", action: "reminder:self" },
  { prefix: "/api/notifications", action: "notification:self" },
  { prefix: "/api/hr/content", action: "content:write" },
  { prefix: "/api/hr/stats", action: "content:stats" },
  { prefix: "/api/hr/journeys", action: "journey:manage" },
  { prefix: "/api/hr/challenges", action: "challenge:manage" },
  { prefix: "/api/hr/audit", action: "audit:read" },
];

export function actionForPath(pathname: string): Action | null {
  const match = API_ROUTE_ACTIONS.filter((r) => pathname === r.prefix || pathname.startsWith(r.prefix + "/")).sort(
    (a, b) => b.prefix.length - a.prefix.length,
  )[0];
  return match?.action ?? null;
}
