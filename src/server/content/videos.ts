import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Videos from data/raw, linked to a topic in config/document-groups.json
 * (`videos: { en: [...], cs: [...] }`). They are shown on the topic's mission
 * pages. Only files listed there can be streamed.
 */
const RAW = path.resolve(process.cwd(), "data/raw");
const CONFIG = path.resolve(process.cwd(), "config/document-groups.json");
export const VIDEO_EXTENSIONS = [".mp4", ".webm", ".mov", ".m4v"];

type Group = { key: string; videos?: Record<string, string[]> };
export type TopicVideo = { file: string; language: string; url: string };

/** Compares file names without accents, case and punctuation, so Slack renames still match. */
export function normalizeName(name: string): string {
  return name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/[^a-z0-9]+/g, "");
}

function rawFiles(): string[] {
  try {
    return readdirSync(RAW).filter((f) => VIDEO_EXTENSIONS.includes(path.extname(f).toLowerCase()));
  } catch {
    return [];
  }
}

function groups(): Group[] {
  return (JSON.parse(readFileSync(CONFIG, "utf8")) as { groups: Group[] }).groups;
}

/** Same as normalizeName, but drops accented letters entirely (some uploads lose them: "Dovolená" → "Dovolen"). */
function asciiOnly(name: string): string {
  return name.replace(/\.[A-Za-z0-9]+$/, "").replace(/[^\x00-\x7f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function sameName(a: string, b: string): boolean {
  const va = [normalizeName(a), asciiOnly(a)];
  const vb = [normalizeName(b), asciiOnly(b)];
  return va.some((x) => vb.includes(x));
}

/** Finds the file in data/raw that a configured video name refers to. */
export function findVideoFile(configured: string, files = rawFiles()): string | null {
  return files.find((f) => f === configured) ?? files.find((f) => sameName(f, configured)) ?? null;
}

/** Videos of a topic that exist in data/raw, the pilot's language first. */
export function videosForGroup(groupKey: string, locale: string): TopicVideo[] {
  const group = groups().find((g) => g.key === groupKey);
  if (!group?.videos) return [];
  const files = rawFiles();
  const out: TopicVideo[] = [];
  for (const [language, names] of Object.entries(group.videos)) {
    for (const name of names) {
      const file = findVideoFile(name, files);
      if (file) out.push({ file, language, url: `/api/media/video/${encodeURIComponent(file)}` });
    }
  }
  return out.sort((a, b) => Number(b.language === locale) - Number(a.language === locale));
}

/** True when any topic has at least one video present in data/raw. */
export function anyVideos(): boolean {
  const files = rawFiles();
  return groups().some((g) => Object.values(g.videos ?? {}).flat().some((n) => findVideoFile(n, files)));
}

/** Absolute path of a streamable video, or null when the name is not a configured video. */
export function videoPath(name: string): string | null {
  const files = rawFiles();
  const allowed = groups().flatMap((g) => Object.values(g.videos ?? {}).flat()).map((n) => findVideoFile(n, files));
  return allowed.includes(name) ? path.join(RAW, name) : null;
}
