import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/** Uploaded originals are kept under data/processed/uploads (not committed). */
const UPLOAD_DIR = path.resolve(process.cwd(), "data/processed/uploads");

export type StoredFile = { name: string; path: string };

export async function saveUploads(documentId: string, files: { name: string; data: Buffer }[]): Promise<StoredFile[]> {
  const dir = path.join(UPLOAD_DIR, documentId, String(Date.now()));
  await mkdir(dir, { recursive: true });
  const out: StoredFile[] = [];
  for (const f of files) {
    const safe = path.basename(f.name).replace(/[^\p{L}\p{N}._ -]/gu, "_");
    const p = path.join(dir, safe);
    await writeFile(p, f.data);
    out.push({ name: safe, path: path.relative(process.cwd(), p) });
  }
  return out;
}

export async function loadUploads(files: StoredFile[]): Promise<{ name: string; data: Buffer }[]> {
  return Promise.all(files.map(async (f) => ({ name: f.name, data: await readFile(path.resolve(process.cwd(), f.path)) })));
}
