import type { PgBoss } from "pg-boss";
import { JOBS } from "../jobs/queue";

/** Registers the hourly reminder check (implemented in the reminders phase). */
export async function registerReminderJobs(boss: PgBoss) {
  const { runReminderTick } = await import("./tick");
  await boss.schedule(JOBS.remindersTick, "0 * * * *", {});
  await boss.work(JOBS.remindersTick, async () => {
    const sent = await runReminderTick();
    console.log(`[worker] reminders sent: ${sent}`);
  });
}
