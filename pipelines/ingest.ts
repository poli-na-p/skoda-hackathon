/**
 * make ingest: reads the files in data/raw/ listed in config/document-groups.json,
 * extracts text, generates missions (cache → Claude → offline) and loads them
 * into the database as published content. Writes the extracted text and the
 * generated missions to data/processed/ for inspection.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { ingestDocument } from "../src/server/content/service";
import { replanAll } from "../src/server/scheduler/service";
import { stopOcr } from "./lib/ocr";

process.env.INLINE_JOBS = "1";
// Schedules are recalculated once at the end instead of after every document.
process.env.SKIP_REPLAN = "1";
const root = process.cwd();
const RAW = path.join(root, "data/raw");
const OUT = path.join(root, "data/processed");

type Group = {
  key: string;
  topic: string;
  mandatory?: boolean;
  priority?: number;
  recurring?: boolean;
  rrule?: string;
  reminderLeadDays?: number;
  departments?: string[];
  roles?: string[];
  title: Partial<Record<"en" | "cs", string>>;
  files: Partial<Record<"en" | "cs", string[]>>;
};

async function main() {
  const { groups } = JSON.parse(readFileSync(path.join(root, "config/document-groups.json"), "utf8")) as { groups: Group[] };
  mkdirSync(OUT, { recursive: true });
  const db = new PrismaClient();
  const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
  const report: unknown[] = [];
  try {
    for (const g of groups) {
      if (only && g.key !== only) continue;
      // English first so the Czech version can mirror its mission slots.
      for (const lang of (["en", "cs"] as const).filter((l) => g.files[l])) {
        const names = g.files[lang]!;
        const missing = names.filter((n) => !existsSync(path.join(RAW, n)));
        if (missing.length) {
          console.warn(`! ${g.key}.${lang}: missing files in data/raw: ${missing.join(", ")}`);
          if (missing.length === names.length) continue;
        }
        const files = names.filter((n) => !missing.includes(n)).map((n) => ({ name: n, data: readFileSync(path.join(RAW, n)) }));
        const res = await ingestDocument(
          db,
          {
            groupKey: g.key,
            title: g.title[lang] ?? g.title.en ?? g.key,
            language: lang,
            topic: g.topic,
            mandatory: g.mandatory,
            priority: g.priority,
            recurring: g.recurring,
            rrule: g.rrule,
            reminderLeadDays: g.reminderLeadDays,
            departments: g.departments,
            roles: g.roles,
            sourceType: "data-raw",
            sourceRef: names.join(" + "),
          },
          files,
          { autoPublish: true },
        );
        const version = await db.documentVersion.findFirstOrThrow({ where: { documentId: res.documentId }, orderBy: { version: "desc" }, include: { chunks: { orderBy: { index: "asc" } } } });
        const missions = await db.mission.findMany({ where: { versionId: version.id }, include: { questions: true }, orderBy: { order: "asc" } });
        writeFileSync(
          path.join(OUT, `${g.key}.${lang}.json`),
          JSON.stringify({ groupKey: g.key, language: lang, contentHash: version.contentHash, generator: missions[0]?.generator, chunks: version.chunks.map((c) => ({ index: c.index, locator: c.locator, sourceFile: c.sourceFile, text: c.text })), missions }, null, 2),
        );
        console.log(`${res.skipped ? "=" : "✓"} ${g.key}.${lang}: v${res.version} ${res.skipped ? "(unchanged)" : `${res.missions} missions via ${res.generator}${res.issues ? `, ${res.issues} issues fixed` : ""}`}`);
        report.push({ group: g.key, lang, ...res });
      }
    }
    const pilots = await replanAll(db);
    console.log(`Schedules recalculated for ${pilots} pilot(s).`);
    writeFileSync(path.join(OUT, "ingest-report.json"), JSON.stringify({ at: new Date().toISOString(), report }, null, 2));
  } finally {
    await stopOcr();
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
