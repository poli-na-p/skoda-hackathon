/** Background worker: document processing, schedule recalculation, reminders. */
import { getBoss, JOBS } from "./queue";
import { processDocumentJob, replanAllJob, replanPilotJob, type ProcessDocumentJob } from "./handlers";

async function main() {
  const boss = await getBoss();
  await boss.work<ProcessDocumentJob>(JOBS.processDocument, async ([job]) => {
    console.log("[worker] processing document", job.data.documentId);
    const res = await processDocumentJob(job.data);
    console.log("[worker] done", res);
  });
  await boss.work(JOBS.replanAll, async () => {
    const n = await replanAllJob();
    console.log(`[worker] replanned ${n} pilots`);
  });
  await boss.work<{ profileId: string }>(JOBS.replanPilot, async ([job]) => {
    await replanPilotJob(job.data);
  });
  const { registerReminderJobs } = await import("../reminders/worker");
  await registerReminderJobs(boss);
  console.log("[worker] ready");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
