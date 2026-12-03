import { createHash } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import { chunkSegments, estimateMinutes, wordCount } from "@pipelines/lib/chunk";
import { detectLanguage, extractBuffer, type Segment } from "@pipelines/lib/extract";
import { generateMissions } from "@pipelines/lib/generate";
import { findChunkForQuote, type MissionDraft } from "@pipelines/lib/schema";

/** Metadata HR sets when uploading (or that a content source provides). */
export type DocumentMeta = {
  groupKey?: string;
  title: string;
  language?: "en" | "cs";
  topic: string;
  departments?: string[];
  roles?: string[];
  mandatory?: boolean;
  recurring?: boolean;
  rrule?: string | null;
  reminderLeadDays?: number;
  priority?: number;
  sourceType?: string;
  sourceRef?: string;
};

export type IngestFile = { name: string; data: Buffer };

export type IngestResult = {
  documentId: string;
  version: number;
  skipped: boolean;
  generator?: string;
  missions: number;
  issues?: number;
};

export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

export function hashText(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

/** XP for a mission: effort and difficulty both count. */
export function missionXp(estMinutes: number, difficulty: number): number {
  return 20 + estMinutes * 4 + (difficulty - 1) * 15;
}

/** Line-level diff summary between two versions of a document. */
export function changeSummary(oldText: string, newText: string): { added: string[]; removed: string[] } {
  const lines = (t: string) => new Set(t.split(/\n|(?<=[.!?])\s+/).map((l) => l.trim()).filter((l) => l.length > 20));
  const a = lines(oldText);
  const b = lines(newText);
  return { added: [...b].filter((l) => !a.has(l)).slice(0, 8), removed: [...a].filter((l) => !b.has(l)).slice(0, 8) };
}

/**
 * Processes uploaded files into a new document version with generated missions.
 * Idempotent: if the extracted text is unchanged, nothing is created.
 * New missions are DRAFT unless `autoPublish` is set (used by the seed pipeline).
 */
export async function ingestDocument(
  db: PrismaClient,
  meta: DocumentMeta,
  files: IngestFile[],
  opts: { actorId?: string | null; autoPublish?: boolean; documentId?: string } = {},
): Promise<IngestResult> {
  const segments: Segment[] = [];
  for (const f of files) segments.push(...(await extractBuffer(f.data, f.name)));
  const text = segments.map((s) => s.text).join("\n\n");
  if (text.trim().length < 50) throw new Error("No readable text found in the uploaded files");
  const language = meta.language ?? detectLanguage(text);
  const contentHash = hashText(text);

  const existing = opts.documentId
    ? await db.document.findUnique({ where: { id: opts.documentId } })
    : meta.groupKey
      ? await db.document.findUnique({ where: { groupKey_language: { groupKey: meta.groupKey, language } } })
      : null;
  const groupKey = existing?.groupKey ?? meta.groupKey ?? slugify(meta.title);

  const docData = {
    title: meta.title,
    topic: meta.topic,
    departments: meta.departments ?? [],
    roles: meta.roles ?? [],
    mandatory: meta.mandatory ?? false,
    recurring: meta.recurring ?? false,
    rrule: meta.recurring ? meta.rrule ?? "FREQ=YEARLY" : null,
    reminderLeadDays: meta.reminderLeadDays ?? 14,
    priority: meta.priority ?? 0,
    sourceType: meta.sourceType ?? "manual",
    sourceRef: meta.sourceRef,
  };

  const doc = existing
    ? await db.document.update({ where: { id: existing.id }, data: { ...docData, status: "PROCESSING", error: null } })
    : await db.document.create({ data: { ...docData, groupKey, language, status: "PROCESSING" } });

  const prev = await db.documentVersion.findFirst({ where: { documentId: doc.id }, orderBy: { version: "desc" } });
  if (prev && prev.contentHash === contentHash) {
    await db.document.update({ where: { id: doc.id }, data: { status: doc.archivedAt ? "ARCHIVED" : "READY" } });
    return { documentId: doc.id, version: prev.version, skipped: true, missions: 0 };
  }

  try {
    const chunks = chunkSegments(segments);
    const counterpart = await db.mission.findMany({
      where: { document: { groupKey, language: { not: language } }, status: "PUBLISHED", isChangeQuest: false },
      orderBy: { order: "asc" },
      select: { title: true },
    });
    const outcome = await generateMissions({
      groupKey,
      language,
      title: meta.title,
      topic: meta.topic,
      mandatory: docData.mandatory,
      contentHash,
      chunks,
      counterpartTitles: counterpart.map((m) => m.title),
    });

    const versionNo = (prev?.version ?? 0) + 1;
    const diff = prev ? changeSummary(prev.text, text) : null;

    const result = await db.$transaction(async (tx) => {
      const version = await tx.documentVersion.create({
        data: {
          documentId: doc.id,
          version: versionNo,
          contentHash,
          files: files.map((f) => f.name),
          text,
          changeSummary: diff ? JSON.stringify(diff) : null,
        },
      });
      const storedChunks = [];
      for (const c of chunks) {
        storedChunks.push(await tx.chunk.create({ data: { versionId: version.id, index: c.index, text: c.text, sourceFile: c.sourceFile, locator: c.locator } }));
      }
      const status = opts.autoPublish ? "PUBLISHED" : "DRAFT";
      let order = 0;
      for (const draft of outcome.drafts) {
        await createMission(tx, { doc: { ...doc, groupKey, language }, versionId: version.id, slotKey: `${groupKey}:${order}`, order, draft, status, generator: outcome.generator, chunks, storedChunks });
        order++;
      }
      if (prev && diff && (diff.added.length || diff.removed.length)) {
        await createChangeQuest(tx, { doc: { ...doc, groupKey, language }, versionId: version.id, versionNo, diff, status });
      }
      await tx.document.update({ where: { id: doc.id }, data: { currentVersion: versionNo, status: "READY" } });
      if (opts.autoPublish) await archiveOlderVersions(tx, doc.id, version.id);
      await tx.auditLog.create({
        data: {
          actorId: opts.actorId ?? null,
          action: prev ? "document.version_created" : "document.created",
          entityType: "Document",
          entityId: doc.id,
          meta: { version: versionNo, generator: outcome.generator, missions: outcome.drafts.length, files: files.map((f) => f.name) },
        },
      });
      return { version: versionNo, missions: outcome.drafts.length };
    });
    if (opts.autoPublish) await afterPublish(db, doc.id);
    return { documentId: doc.id, version: result.version, skipped: false, generator: outcome.generator, missions: result.missions, issues: outcome.issues.length };
  } catch (err) {
    await db.document.update({ where: { id: doc.id }, data: { status: "FAILED", error: (err as Error).message.slice(0, 500) } });
    throw err;
  }
}

type Tx = Prisma.TransactionClient;
type DocRef = { id: string; groupKey: string; language: string; mandatory: boolean };

async function createMission(
  tx: Tx,
  a: {
    doc: DocRef;
    versionId: string;
    slotKey: string;
    order: number;
    draft: MissionDraft;
    status: "DRAFT" | "PUBLISHED";
    generator: string;
    chunks: { index: number; text: string; sourceFile: string; locator: string }[];
    storedChunks: { id: string; index: number }[];
  },
) {
  const d = a.draft;
  const est = d.estMinutes || estimateMinutes({ words: wordCount(d.body), questions: d.questions.length, checklist: d.checklist.length, reflection: d.type === "REFLECTION", difficulty: d.difficulty });
  return tx.mission.create({
    data: {
      documentId: a.doc.id,
      versionId: a.versionId,
      slotKey: a.slotKey,
      order: a.order,
      kind: a.doc.mandatory ? (d.kind === "SIDE" && d.type === "REFLECTION" ? "SIDE" : "MAIN") : d.kind,
      type: d.type,
      language: a.doc.language,
      title: d.title,
      goal: d.goal,
      summary: d.summary,
      body: d.body,
      checklist: d.checklist,
      estMinutes: est,
      difficulty: d.difficulty,
      tags: d.tags,
      xp: missionXp(est, d.difficulty),
      status: a.status,
      generator: a.generator,
      questions: {
        create: d.questions.map((q, i) => {
          const chunk = findChunkForQuote(q.sourceQuote, a.chunks);
          return {
            order: i,
            prompt: q.prompt,
            options: q.options,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
            sourceQuote: q.sourceQuote,
            chunkId: chunk ? a.storedChunks.find((s) => s.index === chunk.index)?.id : undefined,
          };
        }),
      },
    },
  });
}

/** Optional side quest for pilots who completed an older version. */
async function createChangeQuest(
  tx: Tx,
  a: { doc: DocRef & { title: string }; versionId: string; versionNo: number; diff: { added: string[]; removed: string[] }; status: "DRAFT" | "PUBLISHED" },
) {
  const cs = a.doc.language === "cs";
  const items = [...a.diff.added.map((l) => (cs ? `Nové: ${l}` : `New: ${l}`)), ...a.diff.removed.map((l) => (cs ? `Odstraněno: ${l}` : `Removed: ${l}`))].slice(0, 8);
  return tx.mission.create({
    data: {
      documentId: a.doc.id,
      versionId: a.versionId,
      slotKey: `${a.doc.groupKey}:changes:v${a.versionNo}`,
      order: 999,
      kind: "SIDE",
      type: "CHECKLIST",
      language: a.doc.language,
      title: cs ? `Pit stop: co je nového v „${a.doc.title}“ (v${a.versionNo})` : `Pit stop: what changed in “${a.doc.title}” (v${a.versionNo})`,
      goal: cs ? "Projděte si změny v dokumentu, který už znáte." : "Catch up on what changed in a document you already know.",
      summary: cs ? "Tento dokument byl aktualizován. Váš postup zůstává, tohle je jen rychlé shrnutí změn." : "This document was updated. Your progress stays; this is a quick look at what changed.",
      body: "",
      checklist: items.length >= 2 ? items : [...items, cs ? "Přečetl(a) jsem si aktualizovanou verzi." : "I have read the updated version."],
      estMinutes: 3,
      difficulty: 1,
      tags: ["changes"],
      xp: 20,
      status: a.status,
      isChangeQuest: true,
      generator: "diff",
    },
  });
}

/** Archives published missions of older versions once a new version is published. */
async function archiveOlderVersions(tx: Tx, documentId: string, keepVersionId: string) {
  await tx.mission.updateMany({ where: { documentId, versionId: { not: keepVersionId }, status: { in: ["PUBLISHED", "DRAFT"] }, isChangeQuest: false }, data: { status: "ARCHIVED" } });
}

/** Publishes the draft missions of a document's current version (all or selected). */
export async function publishDocument(db: PrismaClient, documentId: string, actorId: string, missionIds?: string[]) {
  const doc = await db.document.findUniqueOrThrow({ where: { id: documentId }, include: { versions: { orderBy: { version: "desc" }, take: 1 } } });
  const current = doc.versions[0];
  if (!current) throw new Error("Document has no version");
  await db.$transaction(async (tx) => {
    await tx.mission.updateMany({
      where: { versionId: current.id, status: "DRAFT", ...(missionIds ? { id: { in: missionIds } } : {}) },
      data: { status: "PUBLISHED" },
    });
    await archiveOlderVersions(tx, documentId, current.id);
    await tx.auditLog.create({ data: { actorId, action: "document.published", entityType: "Document", entityId: documentId, meta: { version: current.version, missionIds: missionIds ?? "all" } } });
  });
  await afterPublish(db, documentId);
}

export async function archiveDocument(db: PrismaClient, documentId: string, actorId: string) {
  await db.$transaction([
    db.document.update({ where: { id: documentId }, data: { status: "ARCHIVED", archivedAt: new Date() } }),
    db.mission.updateMany({ where: { documentId, status: "PUBLISHED" }, data: { status: "ARCHIVED" } }),
    db.reminder.updateMany({ where: { documentId }, data: { active: false } }),
    db.auditLog.create({ data: { actorId, action: "document.archived", entityType: "Document", entityId: documentId } }),
  ]);
  await afterContentChange(db);
}

export async function restoreDocument(db: PrismaClient, documentId: string, actorId: string) {
  const doc = await db.document.findUniqueOrThrow({ where: { id: documentId }, include: { versions: { orderBy: { version: "desc" }, take: 1 } } });
  await db.$transaction([
    db.document.update({ where: { id: documentId }, data: { status: "READY", archivedAt: null } }),
    db.mission.updateMany({ where: { versionId: doc.versions[0]?.id, status: "ARCHIVED" }, data: { status: "PUBLISHED" } }),
    db.reminder.updateMany({ where: { documentId }, data: { active: true } }),
    db.auditLog.create({ data: { actorId, action: "document.restored", entityType: "Document", entityId: documentId } }),
  ]);
  await afterPublish(db, documentId);
}

/** Adds new main mission slots to the default journey and refreshes schedules. */
async function afterPublish(db: PrismaClient, documentId: string) {
  const missions = await db.mission.findMany({ where: { documentId, status: "PUBLISHED", kind: "MAIN" }, orderBy: { order: "asc" }, select: { slotKey: true } });
  const journeys = await db.journey.findMany({ where: { isDefault: true } });
  for (const j of journeys) {
    const max = await db.journeyItem.aggregate({ where: { journeyId: j.id }, _max: { order: true } });
    let order = (max._max.order ?? -1) + 1;
    for (const m of missions) {
      await db.journeyItem.upsert({ where: { journeyId_slotKey: { journeyId: j.id, slotKey: m.slotKey } }, update: {}, create: { journeyId: j.id, slotKey: m.slotKey, order: order++ } });
    }
  }
  const { syncDocumentReminders } = await import("../reminders/service");
  await syncDocumentReminders(db, documentId);
  await afterContentChange(db);
}

/** Content changed: recalculate every pilot's schedule (in the background if possible). */
export async function afterContentChange(db: PrismaClient) {
  if (process.env.SKIP_REPLAN === "1") return;
  if (process.env.INLINE_JOBS === "1") {
    const { replanAll } = await import("../scheduler/service");
    await replanAll(db);
    return;
  }
  try {
    const { enqueue, JOBS } = await import("../jobs/queue");
    await enqueue(JOBS.replanAll, {}, { singletonKey: "replan-all" });
  } catch {
    const { replanAll } = await import("../scheduler/service");
    await replanAll(db);
  }
}
