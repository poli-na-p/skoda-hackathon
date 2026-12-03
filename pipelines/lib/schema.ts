import { z } from "zod";

/** What a generator must return for one mission. Validated before storing. */
export const QuestionDraft = z.object({
  prompt: z.string().min(5),
  options: z.array(z.string().min(1)).min(2).max(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(5),
  /** Verbatim passage from the source document that supports the answer. */
  sourceQuote: z.string().min(8),
});

export const MissionDraft = z.object({
  type: z.enum(["QUIZ", "SCENARIO", "CHECKLIST", "FIND", "REFLECTION"]),
  kind: z.enum(["MAIN", "SIDE"]),
  title: z.string().min(3).max(120),
  goal: z.string().min(5).max(300),
  summary: z.string().min(20).max(1500),
  /** Reading content shown before the questions (plain text, short paragraphs). */
  body: z.string().max(4000),
  checklist: z.array(z.string()).max(10),
  estMinutes: z.number().int().min(2).max(60),
  difficulty: z.number().int().min(1).max(3),
  tags: z.array(z.string()).max(8),
  questions: z.array(QuestionDraft).max(6),
});

export const GenerationResult = z.object({ missions: z.array(MissionDraft).min(1).max(8) });

export type QuestionDraft = z.infer<typeof QuestionDraft>;
export type MissionDraft = z.infer<typeof MissionDraft>;

export type Chunk = { index: number; text: string; sourceFile: string; locator: string };

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[„“”"‘’'`]/g, "")
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/** Finds the chunk that contains a quote (whitespace and quote marks ignored). */
export function findChunkForQuote(quote: string, chunks: Chunk[]): Chunk | null {
  const q = normalize(quote);
  return chunks.find((c) => normalize(c.text).includes(q)) ?? null;
}

export type ValidationIssue = { mission: number; message: string };

/**
 * Checks a draft against the rules that the schema cannot express:
 * every question cites a passage that really exists in the document,
 * answers are in range, and each mission type has what it needs.
 */
export function validateDrafts(drafts: MissionDraft[], chunks: Chunk[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  drafts.forEach((m, i) => {
    if (["QUIZ", "SCENARIO", "FIND"].includes(m.type) && m.questions.length === 0) issues.push({ mission: i, message: `${m.type} needs at least one question` });
    if (m.type === "CHECKLIST" && m.checklist.length < 2) issues.push({ mission: i, message: "CHECKLIST needs at least two items" });
    m.questions.forEach((q, j) => {
      if (q.correctIndex >= q.options.length) issues.push({ mission: i, message: `question ${j + 1}: correctIndex out of range` });
      if (!findChunkForQuote(q.sourceQuote, chunks)) issues.push({ mission: i, message: `question ${j + 1}: source quote not found in document` });
    });
  });
  return issues;
}
