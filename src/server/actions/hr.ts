"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "../db";
import { requireAction } from "../auth/session";
import { ingestDocument, publishDocument } from "../content/service";
import { topicOrder } from "../content/topic-order";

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

/** Pilots' routes depend on topic order and mission texts, so replan everyone after a change. */
async function replanAll() {
  const { replanPilot } = await import("../scheduler/service");
  const pilots = await db.pilotProfile.findMany({ select: { id: true } });
  for (const p of pilots) await replanPilot(db, p.id);
  revalidatePath("/pit", "layout");
}

/** HR edits a mission's title and texts (the "replace" part of add, replace, move). */
export async function updateMissionAction(missionId: string, formData: FormData) {
  await requireAction("content:write");
  const text = (k: string, max: number) => String(formData.get(k) ?? "").trim().slice(0, max);
  const title = text("title", 200);
  if (!title) return;
  const mission = await db.mission.update({ where: { id: missionId }, data: { title, goal: text("goal", 1000), body: text("body", 8000) } });
  revalidatePath(`/hr/documents/${mission.documentId}`);
  revalidatePath("/pit", "layout");
}

/**
 * Moves a topic one place up or down on the route (the "move" part).
 * Topic order is stored as Document.priority; all language versions of a topic move together.
 * Mandatory topics always come before optional ones, so a topic moves only within its group.
 */
export async function moveTopicAction(groupKey: string, direction: "up" | "down") {
  await requireAction("content:write");
  const order = await topicOrder();
  const i = order.findIndex((g) => g.groupKey === groupKey);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= order.length || order[i].mandatory !== order[j].mandatory) return;
  [order[i], order[j]] = [order[j], order[i]];
  await db.$transaction(order.map((g, n) => db.document.updateMany({ where: { groupKey: g.groupKey }, data: { priority: order.length - n } })));
  await replanAll();
  revalidatePath("/hr/journeys");
}
