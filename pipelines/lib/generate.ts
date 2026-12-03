import { cacheGenerator } from "./generators/cache";
import { claudeGenerator } from "./generators/claude";
import { offlineGenerator } from "./generators/offline";
import { openaiCompatibleGenerator } from "./generators/openai-compatible";
import type { GenerationInput, MissionGenerator } from "./generators/types";
import { findChunkForQuote, MissionDraft, validateDrafts, type ValidationIssue } from "./schema";

export const GENERATORS: MissionGenerator[] = [cacheGenerator, openaiCompatibleGenerator, claudeGenerator, offlineGenerator];

export type GenerationOutcome = { generator: MissionGenerator["id"]; drafts: MissionDraft[]; issues: ValidationIssue[] };

/**
 * Tries each generator in order (cache → free LLM API → Claude → offline). Questions whose
 * source quote cannot be found in the document are dropped, so no mission
 * contains an unsupported claim. Missions that become invalid are dropped too.
 */
export async function generateMissions(input: GenerationInput, generators = GENERATORS): Promise<GenerationOutcome> {
  for (const gen of generators) {
    let drafts: MissionDraft[] | null = null;
    try {
      drafts = await gen.generate(input);
    } catch (err) {
      console.warn(`[generate] ${gen.id} failed for ${input.groupKey}.${input.language}:`, (err as Error).message);
      continue;
    }
    if (!drafts?.length) continue;
    const parsed = drafts.map((d) => MissionDraft.safeParse(d)).filter((r) => r.success).map((r) => r.data!);
    const issues = validateDrafts(parsed, input.chunks);
    const cleaned = parsed
      .map((m) => ({ ...m, questions: m.questions.filter((q) => q.correctIndex < q.options.length && findChunkForQuote(q.sourceQuote, input.chunks)) }))
      .filter((m) => !(["QUIZ", "SCENARIO", "FIND"].includes(m.type) && m.questions.length === 0) && !(m.type === "CHECKLIST" && m.checklist.length < 2));
    if (cleaned.length) return { generator: gen.id, drafts: cleaned, issues };
  }
  throw new Error("No generator produced missions");
}
