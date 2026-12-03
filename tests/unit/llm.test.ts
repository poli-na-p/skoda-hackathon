import { afterEach, describe, expect, it, vi } from "vitest";
import { openaiCompatibleGenerator } from "../../pipelines/lib/generators/openai-compatible";

const input = {
  groupKey: "vacation",
  language: "en" as const,
  title: "Vacation planning",
  topic: "hr-processes",
  mandatory: true,
  chunks: [{ index: 0, sourceFile: "a.docx", locator: "p. 1", text: "The vacation plan is prepared in January using the eAbsence application." }],
};

const mission = {
  type: "QUIZ", kind: "MAIN", title: "Plan the vacation", goal: "Know when the plan is made", summary: "The vacation plan is prepared in January.",
  body: "", checklist: [], estMinutes: 5, difficulty: 1, tags: [],
  questions: [{ prompt: "When is the plan prepared?", options: ["January", "June"], correctIndex: 0, explanation: "It says January.", sourceQuote: "The vacation plan is prepared in January" }],
};

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("OpenAI-compatible generator", () => {
  it("does nothing without LLM_BASE_URL", async () => {
    vi.stubEnv("LLM_BASE_URL", "");
    expect(await openaiCompatibleGenerator.generate(input as never)).toBeNull();
  });

  it("sends the key and parses JSON missions", async () => {
    vi.stubEnv("LLM_BASE_URL", "https://example.test/v1/");
    vi.stubEnv("LLM_API_KEY", "k");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: "```json\n" + JSON.stringify({ missions: [mission] }) + "\n```" } }] })));
    vi.stubGlobal("fetch", fetchMock);
    const out = await openaiCompatibleGenerator.generate(input as never);
    expect(out?.[0].title).toBe("Plan the vacation");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://example.test/v1/chat/completions");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer k");
  });
});

describe("OpenAI-compatible generator retries", () => {
  it("asks again after broken JSON", async () => {
    vi.stubEnv("LLM_BASE_URL", "https://example.test/v1");
    const replies = ["{ missions: [", JSON.stringify({ missions: [mission] })];
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: replies.shift() } }] }))));
    const out = await openaiCompatibleGenerator.generate(input as never);
    expect(out?.length).toBe(1);
  });
});
