import type { PrismaClient, Role } from "@prisma/client";
import { hashPassword } from "../../src/server/auth/password";
import { randomCallsign } from "../../src/lib/callsign";

type Account = { username: string; password: string; role: Role; name: string; department?: string; roleTag?: string };

/** Test accounts from .env. All names and values are synthetic. */
function accounts(): Account[] {
  const env = process.env;
  return [
    {
      username: env.APP_PILOT_USER || "pilot",
      password: env.APP_PILOT_PASSWORD || "changeme",
      role: "PILOT",
      name: env.APP_PILOT_NAME || "Jana Nováková",
      department: env.APP_PILOT_DEPARTMENT || undefined,
      roleTag: env.APP_PILOT_ROLE || undefined,
    },
    {
      username: env.APP_ADMIN_USER || "admin",
      password: env.APP_ADMIN_PASSWORD || "changeme",
      role: "HR",
      name: env.APP_ADMIN_NAME || "Petr Svoboda",
    },
  ];
}

/**
 * Creates or updates the test accounts. Every account has a pilot profile, so an
 * admin (HR) can also play the game in the pilot view.
 */
export async function seedUsers(db: PrismaClient) {
  for (const a of accounts()) {
    const existing = await db.user.findUnique({ where: { username: a.username }, include: { profile: true } });
    const user = existing
      ? await db.user.update({ where: { id: existing.id }, data: { passwordHash: hashPassword(a.password), role: a.role } })
      : await db.user.create({ data: { username: a.username, passwordHash: hashPassword(a.password), role: a.role } });
    const details = { preferredName: a.name, department: a.department ?? null, roleTag: a.roleTag ?? null };
    if (existing?.profile) await db.pilotProfile.update({ where: { id: existing.profile.id }, data: details });
    else await createProfile(db, user.id, details);
  }
}

async function createProfile(db: PrismaClient, userId: string, details: { preferredName: string; department: string | null; roleTag: string | null }) {
  let callsign = randomCallsign();
  while (await db.publicPilot.findUnique({ where: { callsign } })) callsign = randomCallsign();
  const journey = await db.journey.findFirst({ where: { isDefault: true } });
  const pp = await db.publicPilot.create({ data: { callsign, modelKey: "popular" } });
  return db.pilotProfile.create({ data: { userId, publicPilotId: pp.id, journeyId: journey?.id, ...details } });
}

/** Creates a pilot account with a profile (used by tests and scripts). */
export async function createPilot(db: PrismaClient, username: string, password: string) {
  const user = await db.user.create({ data: { username, passwordHash: hashPassword(password), role: "PILOT" } });
  await createProfile(db, user.id, { preferredName: "", department: null, roleTag: null });
  return user;
}
