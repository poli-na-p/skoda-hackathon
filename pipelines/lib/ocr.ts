import { copyFileSync, mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Worker } from "tesseract.js";

// OCR for image-only sources (PNG summaries, scanned PDF pages, image slides).
// Runs offline: the English and Czech language data ship as npm packages.

/** Puts the bundled English and Czech data into one folder, as tesseract.js expects. */
function langPath(): string {
  const dir = path.join(os.tmpdir(), "leaders-drive-ocr");
  mkdirSync(dir, { recursive: true });
  for (const code of ["ces", "eng"]) {
    const file = `${code}.traineddata.gz`;
    copyFileSync(path.resolve(process.cwd(), "node_modules/@tesseract.js-data", code, "4.0.0_best_int", file), path.join(dir, file));
  }
  return dir;
}

let worker: Promise<Worker> | null = null;

function getWorker(): Promise<Worker> {
  // Local langPath: nothing is downloaded, so OCR works offline.
  worker ??= import("tesseract.js").then(({ createWorker }) =>
    createWorker("ces+eng", 1, { langPath: langPath(), cacheMethod: "none", gzip: true }),
  );
  return worker;
}

/** Keeps lines that look like text and drops noise OCR reads from illustrations. */
export function cleanOcrText(raw: string): string {
  return raw
    .split("\n")
    .map((l) => l.replace(/^[^\p{L}\d]+/u, "").trim())
    .filter((l) => {
      const letters = (l.match(/\p{L}/gu) ?? []).length;
      const words = l.split(/\s+/).filter((w) => /\p{L}{3,}/u.test(w)).length;
      return l.length >= 8 && letters / l.length >= 0.6 && words >= 2;
    })
    .join("\n");
}

/** Recognises Czech and English text in an encoded image (PNG, JPEG). */
export async function ocrImage(image: Buffer | Uint8Array): Promise<string> {
  const w = await getWorker();
  const { data } = await w.recognize(Buffer.from(image));
  return cleanOcrText(data.text);
}

/** Stops the OCR worker so a CLI run can exit. Safe to call when OCR was never used. */
export async function stopOcr(): Promise<void> {
  if (!worker) return;
  const w = await worker;
  worker = null;
  await w.terminate();
}
