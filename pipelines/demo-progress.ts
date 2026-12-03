/**
 * Gives the demo pilot some example progress, so the garage is not empty in a demo.
 * Completes the first DEMO_STAGES topics (default 2) with correct answers.
 * Synthetic data only. Run with: make demo
 */
import { PrismaClient } from "@prisma/client";
import { completeMission } from "../src/server/pilot/progress";
import { getGarage } from "../src/server/pilot/garage";

(async () => {
  const db = new PrismaClient();
  try {
    const username = process.env.APP_PILOT_USER || "pilot";
    const stages = Number(process.env.DEMO_STAGES ?? 2);
    const user = await db.user.findUniqueOrThrow({ where: { username }, include: { profile: true } });
    const profileId = user.profile!.id;
    const locale = user.locale ?? "cs";
    const g = await getGarage(db, profileId, locale);
    let done = 0;
    for (const stage of g.stages.slice(0, stages)) {
      for (const slot of stage.slots) {
        if (slot.completed) continue;
        const view = g.bySlot.get(slot.slotKey)!;
        const m = await db.mission.findUniqueOrThrow({ where: { id: view.mission.id }, include: { questions: { orderBy: { order: "asc" } } } });
        const checklist = m.checklist.map(() => true);
        await completeMission(db, profileId, m.id, { answers: m.questions.map((q) => q.correctIndex), checklist, reflection: "Demo answer.", durationSec: 300 }, locale);
        done++;
      }
    }
    console.log(`Demo progress: ${done} mission(s) completed for ${username}.`);
  } finally {
    await db.$disconnect();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
