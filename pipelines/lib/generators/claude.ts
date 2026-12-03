import { readFileSync } from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { GenerationResult } from "../schema";
import type { GenerationInput, MissionGenerator } from "./types";

const PROMPT_FILE = path.resolve(process.cwd(), "config/prompts/mission-generation.md");

export function buildPrompt(input: GenerationInput): string {
  const tpl = readFileSync(PROMPT_FILE, "utf8");
  const chunks = input.chunks.map((c) => `[chunk ${c.index} | ${c.sourceFile} | ${c.locator}]\n${c.text}`).join("\n\n");
  const counterpart = input.counterpartTitles?.length
    ? `- The ${input.language === "cs" ? "English" : "Czech"} version of this document already has these missions, in this order. Produce the same missions in the same order where the content allows:\n${input.counterpartTitles.map((t, i) => `  ${i + 1}. ${t}`).join("\n")}\n`
    : "";
  return tpl
    .replace("{{language_name}}", input.language === "cs" ? "Czech" : "English")
    .replace("{{counterpart}}", counterpart)
    .replace("{{title}}", input.title)
    .replace("{{topic}}", input.topic)
    .replace("{{mandatory}}", input.mandatory ? "mandatory" : "optional")
    .replace("{{chunks}}", chunks);
}

function hasKey(): boolean {
  const k = process.env.LLM_API_KEY;
  // With LLM_BASE_URL the key belongs to the OpenAI-compatible provider, not Anthropic.
  return !!k && k !== "changeme" && !process.env.LLM_BASE_URL;
}

/** Claude-based generator with structured output validated by Zod. */
export const claudeGenerator: MissionGenerator = {
  id: "claude",
  async generate(input) {
    if (!hasKey()) return null;
    const client = new Anthropic({ apiKey: process.env.LLM_API_KEY });
    const response = await client.beta.messages.parse({
      model: process.env.LLM_MODEL || "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: betaZodOutputFormat(GenerationResult) },
      messages: [{ role: "user", content: buildPrompt(input) }],
    });
    if (response.stop_reason === "refusal") {
      console.warn(`[claude] refused for ${input.groupKey}.${input.language}`);
      return null;
    }
    return response.parsed_output?.missions ?? null;
  },
};
