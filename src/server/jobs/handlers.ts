import { db } from "../db";
import { ingestDocument } from "../content/service";
import { loadUploads, type StoredFile } from "../content/storage";
import { replanAll, replanPilot } from "../scheduler/service";

export type ProcessDocumentJob = { documentId: string; files: StoredFile[]; actorId: string | null };

/** Turns uploaded files into a new document version with draft missions. */
export async function processDocumentJob(job: ProcessDocumentJob) {
  const doc = await db.document.findUniqueOrThrow({ where: { id: job.documentId } });
  return ingestDocument(
    db,
    {
      title: doc.title,
      language: doc.language as "en" | "cs",
      topic: doc.topic,
      departments: doc.departments,
      roles: doc.roles,
      mandatory: doc.mandatory,
      recurring: doc.recurring,
      rrule: doc.rrule,
      reminderLeadDays: doc.reminderLeadDays,
      priority: doc.priority,
      sourceType: doc.sourceType,
      sourceRef: doc.sourceRef ?? undefined,
    },
    await loadUploads(job.files),
    { documentId: doc.id, actorId: job.actorId },
  );
}

export const replanAllJob = () => replanAll(db);
export const replanPilotJob = (job: { profileId: string }) => replanPilot(db, job.profileId);
