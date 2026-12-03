/**
 * Škopilot: answers a question with quotes from the uploaded documents.
 * Pure keyword retrieval (BM25 over document chunks), no AI and no API key.
 */
export type Passage = { id: string; text: string; sourceFile: string; locator: string; title: string; language: string };
export type Hit = Passage & { score: number; quote: string };

const STOP = new Set(
  ("a an and are as at be by can do does for from has have how i in is it my of on or should the to what when where which who why will with you your " +
    "a aby ale ano by co do i jak jaké jaký je jsem jsou k kdy kde kdo ke mám má mi mít na nebo o od po pro při s se si to u v ve z za že").split(" "),
);

/** Lowercase, no accents, words of 2+ letters without stop words. Short prefix stems join "dovolená/dovolenou". */
export function terms(text: string): string[] {
  return text
    .normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => (w.length > 6 ? w.slice(0, 6) : w));
}

/** The sentence of a passage that matches the question best, as the quote to show. */
export function bestSentence(text: string, query: Set<string>): string {
  const sentences = text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 15);
  let best = sentences[0] ?? text.slice(0, 240);
  let bestScore = -1;
  for (const s of sentences) {
    const score = new Set(terms(s).filter((t) => query.has(t))).size;
    if (score > bestScore) [best, bestScore] = [s, score];
  }
  return best.length > 320 ? best.slice(0, 317) + "…" : best;
}

/** Ranks passages for a question with BM25. Returns the top `limit` passages that share at least one term. */
export function search(question: string, passages: Passage[], limit = 3): Hit[] {
  const q = [...new Set(terms(question))];
  if (!q.length || !passages.length) return [];
  const docs = passages.map((p) => terms(p.text));
  const avg = docs.reduce((n, d) => n + d.length, 0) / docs.length;
  const df = new Map(q.map((t) => [t, docs.filter((d) => d.includes(t)).length]));
  const k1 = 1.2, b = 0.75, n = docs.length;
  const scored = passages.map((p, i) => {
    const d = docs[i];
    let score = 0;
    for (const t of q) {
      const tf = d.filter((w) => w === t).length;
      if (!tf) continue;
      const idf = Math.log(1 + (n - df.get(t)! + 0.5) / (df.get(t)! + 0.5));
      score += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.length) / avg)));
    }
    return { ...p, score, quote: "" };
  });
  const qs = new Set(q);
  return scored
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((h) => ({ ...h, quote: bestSentence(h.text, qs) }));
}
