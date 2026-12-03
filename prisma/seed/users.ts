import type { PrismaClient } from "@prisma/client";
import { hashPassword } from "../../src/server/auth/password";
import { randomCallsign } from "../../src/lib/callsign";

/** Creates the synthetic HR and pilot test accounts from .env. */
export async function seedUsers(db: PrismaClient) {
  const hrUser = process.env.APP_ADMIN_USER || "admin";
  const hrPass = process.env.APP_ADMIN_PASSWORD || "changeme";
  const pilotUser = process.env.APP_PILOT_USER || "pilot";
  const pilotPass = process.env.APP_PILOT_PASSWORD || "changeme";

  await db.user.upsert({
    where: { username: hrUser },
    update: { passwordHash: hashPassword(hrPass), role: "HR" },
    create: { username: hrUser, passwordHash: hashPassword(hrPass), role: "HR" },
  });

  const existing = await db.user.findUnique({ where: { username: pilotUser } });
  if (existing) {
    await db.user.update({ where: { id: existing.id }, data: { passwordHash: hashPassword(pilotPass) } });
    return;
  }
  await createPilot(db, pilotUser, pilotPass);
}

export async function createPilot(db: PrismaClient, username: string, password: string) {
  let callsign = randomCallsign();
  while (await db.publicPilot.findUnique({ where: { callsign } })) callsign = randomCallsign();
  const journey = await db.journey.findFirst({ where: { isDefault: true } });
  const pp = await db.publicPilot.create({ data: { callsign, modelKey: "popular" } });
  return db.user.create({
    data: {
      username,
      passwordHash: hashPassword(password),
      role: "PILOT",
      profile: { create: { publicPilotId: pp.id, journeyId: journey?.id } },
    },
  });
}
