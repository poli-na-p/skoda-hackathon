"use server";

import { revalidatePath } from "next/cache";
import { db } from "../db";
import { requireAction } from "../auth/session";
import { publishDocument } from "../content/service";

/** Publishes all draft missions of a document's current version. */
export async function publishDocumentAction(documentId: string) {
  const user = await requireAction("content:publish");
  await publishDocument(db, documentId, user.id);
  revalidatePath(`/hr/documents/${documentId}`);
  revalidatePath("/hr");
}
