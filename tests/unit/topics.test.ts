import { describe, expect, it } from "vitest";
import groups from "../../config/document-groups.json";
import { topicTitle } from "@/lib/topics";

describe("topicTitle", () => {
  it("translates a topic whose content exists only in Czech", () => {
    expect(topicTitle("management-development", "en", "Personální rozvoj do managementu")).toBe("Development path into management");
  });

  it("falls back to the stored title for unknown topics", () => {
    expect(topicTitle("no-such-topic", "en", "Stored")).toBe("Stored");
  });

  it("has an English and a Czech title for every topic", () => {
    for (const g of groups.groups) {
      const t = g.title as Record<string, string | undefined>;
      expect(t.en, g.key).toBeTruthy();
      expect(t.cs, g.key).toBeTruthy();
    }
  });
});
