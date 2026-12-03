import { PgBoss } from "pg-boss";

/** Background job names. */
export const JOBS = {
  processDocument: "process-document",
  replanAll: "replan-all",
  replanPilot: "replan-pilot",
  remindersTick: "reminders-tick",
} as const;

const g = globalThis as unknown as { boss?: Promise<PgBoss> };

export function getBoss(): Promise<PgBoss> {
  if (!g.boss) {
    g.boss = (async () => {
      const boss = new PgBoss(process.env.DATABASE_URL!);
      boss.on("error", (e) => console.error("[pg-boss]", e));
      await boss.start();
      for (const name of Object.values(JOBS)) await boss.createQueue(name).catch(() => undefined);
      return boss;
    })();
  }
  return g.boss;
}

/**
 * Adds a job. `singletonKey` makes processing idempotent: the same document
 * content is only queued once at a time.
 */
export async function enqueue(name: (typeof JOBS)[keyof typeof JOBS], data: object, opts: { singletonKey?: string } = {}) {
  const boss = await getBoss();
  return boss.send(name, data, { singletonKey: opts.singletonKey, retryLimit: 2, retryDelay: 5 });
}
