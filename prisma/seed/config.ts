import type { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "../..");

/** Loads the Škoda model list and the default journey from config/. */
export async function seedConfig(db: PrismaClient) {
  const { models } = JSON.parse(readFileSync(path.join(root, "config/skoda-models.json"), "utf8"));
  await db.skodaModel.deleteMany({});
  for (const [order, m] of models.entries()) {
    await db.skodaModel.create({ data: { ...m, order } });
  }
  const app = JSON.parse(readFileSync(path.join(root, "config/app.json"), "utf8"));
  for (const j of app.journeys) {
    await db.journey.upsert({
      where: { key: j.key },
      update: { nameEn: j.nameEn, nameCs: j.nameCs, isDefault: !!j.isDefault },
      create: j,
    });
  }
}
