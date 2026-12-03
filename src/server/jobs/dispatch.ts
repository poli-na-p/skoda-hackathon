import { enqueue, JOBS } from "./queue";
import { processDocumentJob, type ProcessDocumentJob } from "./handlers";

/**
 * Queues document processing for the worker. If the queue is not reachable,
 * processes inline so uploads never get lost.
 */
export async function dispatchProcessDocument(job: ProcessDocumentJob) {
  try {
    if (process.env.INLINE_JOBS === "1") throw new Error("inline");
    await enqueue(JOBS.processDocument, job, { singletonKey: `${job.documentId}:${job.files.map((f) => f.path).join("|")}` });
  } catch {
    await processDocumentJob(job).catch((e) => console.error("[process-document]", e));
  }
}
