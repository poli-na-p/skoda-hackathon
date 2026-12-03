import { rrulestr } from "rrule";

/** RRULE presets HR can pick when marking content as recurring. */
export const RRULE_PRESETS = {
  yearly: "FREQ=YEARLY",
  quarterly: "FREQ=MONTHLY;INTERVAL=3",
  monthly: "FREQ=MONTHLY",
} as const;

/**
 * Next occurrence of an RRULE strictly after `after`. A rule without DTSTART
 * is anchored at `anchor` (e.g. the reminder's creation date).
 */
export function nextOccurrence(rule: string, after: Date, anchor: Date = after): Date | null {
  try {
    const hasStart = /DTSTART/i.test(rule);
    const r = rrulestr(hasStart ? rule : `DTSTART:${toIcs(anchor)}\nRRULE:${rule.replace(/^RRULE:/i, "")}`);
    return r.after(after, false);
  } catch {
    return null;
  }
}

function toIcs(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** True when a reminder should fire now: within `leadDays` of the occurrence and not snoozed. */
export function isDue(occurrence: Date, leadDays: number, now: Date, snoozedUntil?: Date | null): boolean {
  if (snoozedUntil && snoozedUntil > now) return false;
  const start = occurrence.getTime() - leadDays * 86_400_000;
  return now.getTime() >= start && now.getTime() <= occurrence.getTime();
}
