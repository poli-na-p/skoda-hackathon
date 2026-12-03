"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "../db";
import { requireAction } from "../auth/session";
import { ingestDocument, publishDocument } from "../content/service";

/** Publishes all draft missions of a document's current version. */
export async function publishDocumentAction(documentId: string) {
  const user = await requireAction("content:publish");
  await publishDocument(db, documentId, user.id);
  revalidatePath(`/hr/documents/${documentId}`);
  revalidatePath("/hr");
}

const TOPICS = ["leadership", "strategy", "transition", "finance", "culture", "team-development", "hr-processes", "digital-tools", "communication", "legal-safety"];
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

/**
 * Uploads a document (or a new version of one) and generates draft missions.
 * HR then reviews them on the document page and publishes.
 * Choosing an existing topic in "pairWith" makes this a language version or an update:
 * same topic + same language = new version, and pilots who did the old one get a "what changed" pit stop.
 */
export async function uploadDocumentAction(formData: FormData) {
  const user = await requireAction("content:write");
  const files = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const title = String(formData.get("title") ?? "").trim();
  const lang = String(formData.get("language") ?? "");
  const topic = String(formData.get("topic") ?? "");
  const pairWith = String(formData.get("pairWith") ?? "");
  const fail = (code: string) => redirect(`/hr/upload?error=${code}${pairWith ? `&group=${encodeURIComponent(pairWith)}` : ""}`);
  if (!files.length) fail("noFiles");
  if (!title) fail("noTitle");
  if (!TOPICS.includes(topic)) fail("noTopic");
  if (files.reduce((n, f) => n + f.size, 0) > MAX_UPLOAD_BYTES) fail("tooBig");

  let documentId: string | null = null;
  try {
    const res = await ingestDocument(
      db,
      {
        groupKey: pairWith || undefined,
        title,
        language: lang === "en" || lang === "cs" ? lang : undefined,
        topic,
        mandatory: formData.get("mandatory") === "on",
        priority: Number(formData.get("priority") ?? 0) || 0,
        sourceType: "upload",
        sourceRef: files.map((f) => f.name).join(" + "),
      },
      await Promise.all(files.map(async (f) => ({ name: f.name, data: Buffer.from(await f.arrayBuffer()) }))),
      { actorId: user.id, autoPublish: false },
    );
    documentId = res.documentId;
  } catch (e) {
    console.error("upload failed", e);
  }
  if (!documentId) fail("failed");
  revalidatePath("/hr");
  redirect(`/hr/documents/${documentId}`);
}
