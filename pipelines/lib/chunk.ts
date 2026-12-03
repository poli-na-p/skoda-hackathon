import type { Segment } from "./extract";
import type { Chunk } from "./schema";

/** Groups segments into chunks of up to `max` characters, keeping locators. */
export function chunkSegments(segments: Segment[], max = 1800): Chunk[] {
  const chunks: Chunk[] = [];
  let cur: Segment[] = [];
  const flush = () => {
    if (!cur.length) return;
    const locs = cur.map((s) => s.locator);
    chunks.push({
      index: chunks.length,
      text: cur.map((s) => s.text).join("\n\n"),
      sourceFile: cur[0].sourceFile,
      locator: locs.length > 1 ? `${locs[0]} – ${locs[locs.length - 1]}` : locs[0],
    });
    cur = [];
  };
  for (const seg of segments) {
    const size = cur.reduce((n, s) => n + s.text.length, 0);
    if (cur.length && (size + seg.text.length > max || cur[0].sourceFile !== seg.sourceFile)) flush();
    if (seg.text.length > max) {
      // Split long segments on sentence boundaries.
      const sentences = seg.text.split(/(?<=[.!?])\s+/);
      let buf = "";
      for (const s of sentences) {
        if (buf && buf.length + s.length > max) {
          chunks.push({ index: chunks.length, text: buf.trim(), sourceFile: seg.sourceFile, locator: seg.locator });
          buf = "";
        }
        buf += s + " ";
      }
      if (buf.trim()) cur.push({ ...seg, text: buf.trim() });
      continue;
    }
    cur.push(seg);
  }
  flush();
  return chunks;
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/**
 * Effort estimate in minutes: reading time at 180 words/min plus time for
 * questions, checklist items and reflection. Clamped to 3–45 minutes.
 */
export function estimateMinutes(opts: { words: number; questions: number; checklist: number; reflection: boolean; difficulty: number }): number {
  const reading = opts.words / 180;
  const raw = reading + opts.questions * 0.75 + opts.checklist * 1 + (opts.reflection ? 5 : 0);
  const withDifficulty = raw * (1 + (opts.difficulty - 1) * 0.15);
  return Math.min(45, Math.max(3, Math.round(withDifficulty)));
}
