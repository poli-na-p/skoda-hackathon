import { db } from "./db";
import type { SessionUser } from "./auth/session";
import { getGarage } from "./pilot/garage";
import { weekStartOf, addDays } from "./scheduler/plan";

export type Note = {
  /** Colour/icon: mandatory (red), unlocked (amber), info (blue), done (green). */
  tone: "mandatory" | "unlocked" | "info" | "done";
  /** i18n key under "notes" and its values. */
  key: string;
  values: Record<string, string | number>;
  href?: string;
};

/** Small status messages for the header, built from the user's own data only. */
export async function getNotes(user: SessionUser, locale: string): Promise<Note[]> {
  return user.role === "HR" ? hrNotes() : user.profileId ? pilotNotes(user.profileId, locale) : [];
}

async function pilotNotes(profileId: string, locale: string): Promise<Note[]> {
  const g = await getGarage(db, profileId, locale);
  const notes: Note[] = [];
  const now = new Date();
  const thisWeek = weekStartOf(now).getTime();
  const entries = await db.scheduleEntry.findMany({ where: { profileId, kind: "MAIN" } });
  for (const e of entries) {
    const s = g.bySlot.get(e.slotKey);
    if (!s || s.completed || !s.mandatory || e.weekStart.getTime() > thisWeek) continue;
    notes.push({ tone: "mandatory", key: "mandatory", values: { title: s.mission.document.title, date: addDays(e.weekStart, 6).toISOString() }, href: `/pit/missions/${s.mission.id}` });
    if (notes.length >= 2) break;
  }
  for (const s of g.side.filter((x) => x.mission.isChangeQuest && !x.completed)) {
    notes.push({ tone: "info", key: "pitstop", values: { title: s.mission.document.title }, href: `/pit/missions/${s.mission.id}` });
  }
  if (g.next) notes.push({ tone: "unlocked", key: "unlocked", values: { title: g.next.mission.title }, href: `/pit/missions/${g.next.mission.id}` });
  const today = new Date(now.toISOString().slice(0, 10));
  const todays = await db.missionProgress.findMany({ where: { profileId, completedAt: { gte: today } }, include: { mission: { select: { xp: true } } } });
  const xp = todays.reduce((n, p) => n + p.mission.xp, 0);
  if (xp > 0) notes.push({ tone: "done", key: "today", values: { xp } });
  const reminders = await db.reminder.findMany({ where: { profileId, active: true, nextAt: { not: null } }, orderBy: { nextAt: "asc" }, take: 3 });
  for (const r of reminders) {
    const lead = r.nextAt!.getTime() - r.leadDays * 86_400_000;
    if (now.getTime() >= lead) notes.push({ tone: "info", key: "reminder", values: { title: r.title, date: r.nextAt!.toISOString() } });
  }
  return notes;
}

async function hrNotes(): Promise<Note[]> {
  const notes: Note[] = [];
  const drafts = await db.mission.groupBy({ by: ["documentId"], where: { status: "DRAFT" }, _count: true });
  if (drafts.length) {
    const docs = await db.document.findMany({ where: { id: { in: drafts.map((d) => d.documentId) } }, select: { id: true, title: true } });
    for (const d of docs) notes.push({ tone: "unlocked", key: "review", values: { title: d.title, count: drafts.find((x) => x.documentId === d.id)!._count }, href: `/hr?doc=${d.id}` });
  }
  for (const d of await db.document.findMany({ where: { status: { in: ["PROCESSING", "FAILED"] } }, select: { id: true, title: true, status: true } })) {
    notes.push({ tone: d.status === "FAILED" ? "mandatory" : "info", key: d.status === "FAILED" ? "failed" : "processing", values: { title: d.title }, href: `/hr?doc=${d.id}` });
  }
  const published = await db.mission.count({ where: { status: "PUBLISHED" } });
  notes.push({ tone: "done", key: "live", values: { count: published } });
  return notes;
}
