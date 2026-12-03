/**
 * Drag race physics, shared by the browser game, the server check and the
 * sample rivals. Pure functions, no randomness inside.
 *
 * The pilot holds the gas, launches when the light turns green and shifts up
 * through 5 gears. Shifting in the green zone of the rev counter is fastest;
 * shifting early loses pull, and hitting the limiter stops acceleration.
 * Better cars (higher car class, unlocked by onboarding progress) pull harder.
 */

export const TRACK_M = 402;
export const IDLE_RPM = 1000;
export const MAX_RPM = 8000;
export const LAUNCH_ZONE: [number, number] = [4000, 5600];
export const SHIFT_ZONE: [number, number] = [6600, 7600];
export const GEARS = 5;
const TOP_SPEED = [15, 25, 35, 45, 56]; // m/s at MAX_RPM in each gear

export type Stats = { power: number };
export type ShiftQuality = "perfect" | "early" | "late";
export type LaunchQuality = "perfect" | "bog" | "spin";

export type DragState = {
  t: number;
  rpm: number;
  gear: number;
  dist: number;
  speed: number;
  shiftLock: number;
  spin: number;
  limiter: boolean;
  finishMs: number | null;
  lastShift: ShiftQuality | null;
  launch: LaunchQuality | null;
  perfectShifts: number;
};

export function statsFor(carClass: number): Stats {
  return { power: 1 + 0.05 * (Math.max(1, Math.min(7, carClass)) - 1) };
}

export function topSpeed(gear: number, s: Stats): number {
  return TOP_SPEED[gear] * s.power;
}

function rpmRate(gear: number, s: Stats): number {
  return (6000 * s.power) / (1 + 1.1 * gear);
}

/** Free revving before the start: gas raises the revs, releasing lets them fall. */
export function revInNeutral(rpm: number, gas: boolean, dt: number): number {
  return Math.min(MAX_RPM, Math.max(IDLE_RPM, rpm + (gas ? 7000 : -4500) * dt));
}

export function launchQuality(rpm: number): LaunchQuality {
  if (rpm < LAUNCH_ZONE[0]) return "bog";
  if (rpm > LAUNCH_ZONE[1]) return "spin";
  return "perfect";
}

/** State right after the green light, from the revs held at the start. */
export function launch(rpm: number): DragState {
  const q = launchQuality(rpm);
  return {
    t: 0,
    rpm: q === "perfect" ? 1800 : IDLE_RPM,
    gear: 0,
    dist: 0,
    speed: 0,
    shiftLock: 0,
    spin: q === "spin" ? 0.9 : 0,
    limiter: false,
    finishMs: null,
    lastShift: null,
    launch: q,
    perfectShifts: 0,
  };
}

export function shiftQuality(rpm: number): ShiftQuality {
  if (rpm < SHIFT_ZONE[0]) return "early";
  if (rpm > SHIFT_ZONE[1]) return "late";
  return "perfect";
}

/** Advances the race by dt seconds. */
export function step(prev: DragState, input: { gas: boolean; shift: boolean }, dt: number, s: Stats): DragState {
  if (prev.finishMs != null) return prev;
  const st = { ...prev, t: prev.t + dt };
  if (input.shift && st.gear < GEARS - 1 && st.shiftLock <= 0) {
    const q = shiftQuality(st.rpm);
    const ratio = topSpeed(st.gear, s) / topSpeed(st.gear + 1, s);
    st.rpm = Math.max(IDLE_RPM, st.rpm * ratio * (q === "perfect" ? 1.04 : 1));
    st.gear += 1;
    st.shiftLock = q === "perfect" ? 0.08 : 0.3;
    st.lastShift = q;
    if (q === "perfect") st.perfectShifts += 1;
  }
  if (st.shiftLock > 0) {
    st.shiftLock -= dt;
  } else if (input.gas) {
    const torque = st.rpm < 3000 ? 0.6 : 1;
    st.rpm += rpmRate(st.gear, s) * torque * (st.spin > 0 ? 0.45 : 1) * dt;
  } else {
    st.rpm -= 2500 * dt;
  }
  st.limiter = st.rpm >= MAX_RPM;
  st.rpm = Math.min(MAX_RPM, Math.max(IDLE_RPM, st.rpm));
  st.spin = Math.max(0, st.spin - dt);
  st.speed = (topSpeed(st.gear, s) * st.rpm) / MAX_RPM;
  const before = st.dist;
  st.dist += st.speed * dt;
  if (st.dist >= TRACK_M) {
    const frac = (TRACK_M - before) / Math.max(1e-6, st.dist - before);
    st.finishMs = Math.round((prev.t + dt * frac) * 1000);
    st.dist = TRACK_M;
  }
  return st;
}

/** Simulates a driver who launches at launchRpm and shifts at shiftRpm. Returns the finish time and a timeline. */
export function simulate(s: Stats, launchRpm: number, shiftRpm: number, dt = 1 / 60): { finishMs: number; timeline: [number, number][]; perfectShifts: number } {
  let st = launch(launchRpm);
  const timeline: [number, number][] = [];
  let next = 0;
  while (st.finishMs == null && st.t < 60) {
    st = step(st, { gas: true, shift: st.rpm >= shiftRpm }, dt, s);
    if (st.t * 1000 >= next) {
      timeline.push([Math.round(st.t * 1000), +(st.dist / TRACK_M).toFixed(4)]);
      next += 100;
    }
  }
  const finishMs = st.finishMs ?? 60000;
  timeline.push([finishMs, 1]);
  return { finishMs, timeline, perfectShifts: st.perfectShifts };
}

/** Fastest realistic time for a car: perfect launch and perfect shifts. Used to reject impossible results. */
export function bestPossibleMs(s: Stats): number {
  return simulate(s, 5000, 7100, 1 / 120).finishMs;
}

/** Ghost position (0..1) at a time, from a recorded timeline. */
export function progressAt(timeline: [number, number][], ms: number): number {
  let prev: [number, number] = [0, 0];
  for (const point of timeline) {
    if (ms < point[0]) return prev[1] + ((point[1] - prev[1]) * (ms - prev[0])) / Math.max(1, point[0] - prev[0]);
    prev = point;
  }
  return Math.min(1, prev[1]);
}
