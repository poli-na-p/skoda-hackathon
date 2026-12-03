import { PrismaClient } from "@prisma/client";
import { seedConfig } from "./seed/config";
import { seedUsers } from "./seed/users";

/** Idempotent seed: safe to run more than once. */
async function main() {
  const db = new PrismaClient();
  try {
    await seedConfig(db);
    await seedUsers(db);
    console.log("Seed complete.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
