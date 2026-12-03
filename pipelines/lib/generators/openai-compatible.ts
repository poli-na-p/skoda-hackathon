import { z } from "zod";
import { GenerationResult } from "../schema";
import { buildPrompt } from "./claude";
import type { MissionGenerator } from "./types";

// Generator for any OpenAI-compatible chat API: Google Gemini (free tier),
// Groq (free tier), OpenRouter or a local Ollama. It runs when LLM_BASE_URL is set.

const SCHEMA = JSON.stringify(z.toJSONSchema(GenerationResult));

function config() {
  const baseUrl = process.env.LLM_BASE_URL?.replace(/\/+$/, "");
  const key = process.env.LLM_API_KEY;
  if (!baseUrl) return null;
  return { baseUrl, key: key && key !== "changeme" ? key : "", model: process.env.LLM_MODEL || "gemini-2.5-flash" };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const openaiCompatibleGenerator: MissionGenerator = {
  id: "llm",
  async generate(input) {
    const cfg = config();
    if (!cfg) return null;
    const body = JSON.stringify({
      model: cfg.model,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: `Reply with one JSON object only, no markdown. It must match this JSON Schema:\n${SCHEMA}` },
        { role: "user", content: buildPrompt(input) },
      ],
    });
    // Free tiers allow only a few requests a minute, so wait and retry on 429.
    for (let attempt = 0; attempt < 4; attempt++) {
      const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", ...(cfg.key ? { authorization: `Bearer ${cfg.key}` } : {}) },
        body,
      });
      if (res.status === 429) {
        console.warn(`[llm] rate limited, waiting 30 s (${input.groupKey}.${input.language})`);
        await sleep(30_000);
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const text = (data.choices?.[0]?.message?.content ?? "").replace(/^```(?:json)?\s*|\s*```$/g, "");
      const parsed = GenerationResult.safeParse(JSON.parse(text));
      if (parsed.success) return parsed.data.missions;
      // Keep whatever missions are valid; generateMissions checks each one again.
      const raw = JSON.parse(text) as { missions?: unknown[] };
      return Array.isArray(raw.missions) ? (raw.missions as never[]) : null;
    }
    return null;
  },
};
