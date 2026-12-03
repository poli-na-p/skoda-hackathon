import type { PrismaClient } from "@prisma/client";
import { nextOccurrence } from "./rrule";

/**
 * Creates or updates a reminder for every pilot when a document is marked as
 * recurring, and turns them off when it is not (or is archived).
 */
export async function syncDocumentReminders(db: PrismaClient, documentId: string) {
  const doc = await db.document.findUniqueOrThrow({ where: { id: documentId } });
  if (!doc.recurring || !doc.rrule || doc.status === "ARCHIVED") {
    await db.reminder.updateMany({ where: { documentId }, data: { active: false } });
    return 0;
  }
  // One reminder per language group: skip if a sibling language already has one.
  const siblings = await db.document.findMany({ where: { groupKey: doc.groupKey, id: { not: doc.id } }, select: { id: true } });
  const profiles = await db.pilotProfile.findMany({ select: { id: true } });
  const now = new Date();
  const anchor = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  for (const p of profiles) {
    const sibling = siblings.length ? await db.reminder.findFirst({ where: { profileId: p.id, documentId: { in: siblings.map((s) => s.id) } } }) : null;
    if (sibling) continue;
    await db.reminder.upsert({
      where: { profileId_documentId: { profileId: p.id, documentId } },
      update: { rrule: doc.rrule, leadDays: doc.reminderLeadDays, title: doc.title, active: true, nextAt: nextOccurrence(doc.rrule, now, anchor) },
      create: { profileId: p.id, documentId, source: "HR_DOCUMENT", title: doc.title, rrule: doc.rrule, leadDays: doc.reminderLeadDays, nextAt: nextOccurrence(doc.rrule, now, anchor) },
    });
  }
  return profiles.length;
}
