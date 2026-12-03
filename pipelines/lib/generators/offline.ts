import { estimateMinutes, wordCount } from "../chunk";
import type { Chunk, MissionDraft, QuestionDraft } from "../schema";
import type { GenerationInput, MissionGenerator } from "./types";

/**
 * Deterministic fallback that needs no LLM. It builds missions straight from
 * the document text: a reading quiz with fill-the-gap questions, a checklist
 * from the document's bullet points and a reflection. Plainer than the LLM
 * output, but every fact comes from the source.
 */

const STOP = new Set(
  "about after again against also because before being between could during every first other should their there these those through under until which while would where whose within without zaměstnanců zaměstnance zaměstnanci protože během které který která mohou může jejich tohoto takto další důležité například".split(" "),
);

const T = {
  en: {
    quizTitle: (t: string) => `Key points: ${t}`,
    quizGoal: "Learn the essentials of this topic and check what stuck.",
    gap: (s: string) => `Fill the gap: "${s}"`,
    explain: (w: string) => `The document says "${w}" here.`,
    checklistTitle: (t: string) => `Put it into practice: ${t}`,
    checklistGoal: "Turn the guidance into real actions with your team.",
    reflectTitle: (t: string) => `Reflect: ${t} in your team`,
    reflectGoal: "Connect the topic to your own leadership situation.",
    reflectBody: (t: string) => `Think about "${t}" in your own team. Write down: 1) what already works well, 2) one thing you want to try in the next month, 3) who can help you with it.`,
    summary: (t: string) => `A short mission based on the document "${t}".`,
  },
  cs: {
    quizTitle: (t: string) => `To hlavní: ${t}`,
    quizGoal: "Seznamte se s klíčovými body tématu a ověřte si, co si pamatujete.",
    gap: (s: string) => `Doplňte chybějící slovo: „${s}“`,
    explain: (w: string) => `Dokument zde uvádí „${w}“.`,
    checklistTitle: (t: string) => `V praxi: ${t}`,
    checklistGoal: "Převeďte doporučení na konkrétní kroky se svým týmem.",
    reflectTitle: (t: string) => `Zamyšlení: ${t} ve vašem týmu`,
    reflectGoal: "Propojte téma s vaší vlastní manažerskou situací.",
    reflectBody: (t: string) => `Zamyslete se nad tématem „${t}“ ve svém týmu. Zapište si: 1) co už funguje dobře, 2) jednu věc, kterou chcete vyzkoušet v příštím měsíci, 3) kdo vám s tím může pomoci.`,
    summary: (t: string) => `Krátká mise podle dokumentu „${t}“.`,
  },
};

function sentences(chunks: Chunk[]): string[] {
  return chunks
    .flatMap((c) => c.text.split(/(?<=[.!?])\s+|\n/))
    .map((s) => s.trim())
    .filter((s) => s.length >= 50 && s.length <= 220 && !/^\d|slide|snímek|target group|cílová skupina|internal/i.test(s));
}

function keyword(sentence: string): string | null {
  const words = sentence.match(/[\p{L}]{7,}/gu) ?? [];
  const candidates = words.filter((w) => !STOP.has(w.toLowerCase()));
  if (!candidates.length) return null;
  return candidates.sort((a, b) => b.length - a.length)[0];
}

function pickSpread<T>(items: T[], n: number): T[] {
  if (items.length <= n) return items;
  const step = items.length / n;
  return Array.from({ length: n }, (_, i) => items[Math.floor(i * step)]);
}

export function buildOfflineMissions(input: GenerationInput): MissionDraft[] {
  const t = T[input.language];
  const allText = input.chunks.map((c) => c.text).join("\n");
  const sents = sentences(input.chunks);
  const keyed = sents.map((s) => ({ s, k: keyword(s) })).filter((x): x is { s: string; k: string } => !!x.k);
  const pool = [...new Set(keyed.map((x) => x.k))];

  const questions: QuestionDraft[] = pickSpread(keyed, 4).map(({ s, k }, qi) => {
    const distractors = pool.filter((w) => w !== k).sort((a, b) => Math.abs(a.length - k.length) - Math.abs(b.length - k.length)).slice(qi, qi + 3);
    const options = [k, ...distractors].slice(0, 4);
    // Deterministic shuffle: rotate by question index.
    const rot = qi % options.length;
    const rotated = [...options.slice(rot), ...options.slice(0, rot)];
    return {
      prompt: t.gap(s.replace(k, "_____")),
      options: rotated,
      correctIndex: rotated.indexOf(k),
      explanation: t.explain(k),
      sourceQuote: s,
    };
  }).filter((q) => q.options.length >= 2);

  const bodySents = pickSpread(sents, 8);
  const body = bodySents.join("\n\n");
  const missions: MissionDraft[] = [];

  if (questions.length) {
    missions.push({
      type: "QUIZ",
      kind: "MAIN",
      title: t.quizTitle(input.title).slice(0, 120),
      goal: t.quizGoal,
      summary: (bodySents.slice(0, 2).join(" ") || t.summary(input.title)).slice(0, 1500),
      body,
      checklist: [],
      estMinutes: estimateMinutes({ words: wordCount(body), questions: questions.length, checklist: 0, reflection: false, difficulty: 1 }),
      difficulty: 1,
      tags: [input.topic],
      questions,
    });
  }

  const bullets = allText
    .split("\n")
    .map((l) => l.trim().replace(/^[▪•\-–]\s*/, ""))
    .filter((l) => l.length >= 15 && l.length <= 140 && !/[:]$/.test(l) && !/^onboarding|internal|^\d/i.test(l));
  const items = pickSpread([...new Set(bullets)], 5);
  if (items.length >= 3) {
    missions.push({
      type: "CHECKLIST",
      kind: input.mandatory ? "MAIN" : "SIDE",
      title: t.checklistTitle(input.title).slice(0, 120),
      goal: t.checklistGoal,
      summary: t.summary(input.title),
      body: "",
      checklist: items,
      estMinutes: estimateMinutes({ words: 0, questions: 0, checklist: items.length, reflection: false, difficulty: 1 }),
      difficulty: 1,
      tags: [input.topic],
      questions: [],
    });
  }

  missions.push({
    type: "REFLECTION",
    kind: "SIDE",
    title: t.reflectTitle(input.title).slice(0, 120),
    goal: t.reflectGoal,
    summary: t.summary(input.title),
    body: t.reflectBody(input.title),
    checklist: [],
    estMinutes: 5,
    difficulty: 2,
    tags: [input.topic, "reflection"],
    questions: [],
  });
  return missions;
}

export const offlineGenerator: MissionGenerator = {
  id: "offline",
  async generate(input) {
    return buildOfflineMissions(input);
  },
};
