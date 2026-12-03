import type { Chunk, MissionDraft } from "../schema";

export type GenerationInput = {
  groupKey: string;
  language: "en" | "cs";
  title: string;
  topic: string;
  mandatory: boolean;
  contentHash: string;
  chunks: Chunk[];
  /** Titles of the same document's missions in the other language, to keep slots aligned. */
  counterpartTitles?: string[];
};

/** A mission generator. The model or method can be swapped behind this interface. */
export interface MissionGenerator {
  id: "cache" | "llm" | "claude" | "offline";
  /** Returns drafts, or null if this generator cannot handle the input. */
  generate(input: GenerationInput): Promise<MissionDraft[] | null>;
}
