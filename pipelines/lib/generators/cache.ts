import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { GenerationResult } from "../schema";
import type { MissionGenerator } from "./types";

export const CACHE_DIR = path.resolve(process.cwd(), "config/mission-cache");

export function cachePath(groupKey: string, language: string): string {
  return path.join(CACHE_DIR, `${groupKey}.${language}.json`);
}

/**
 * Reviewed missions committed to the repo, keyed by document and language.
 * Used only when the document text is unchanged (same content hash), so a
 * changed document is always regenerated.
 */
export const cacheGenerator: MissionGenerator = {
  id: "cache",
  async generate(input) {
    const file = cachePath(input.groupKey, input.language);
    if (!existsSync(file)) return null;
    const raw = JSON.parse(readFileSync(file, "utf8"));
    if (raw.sourceHash && raw.sourceHash !== input.contentHash) return null;
    return GenerationResult.parse(raw).missions;
  },
};
