import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import cs from "../../messages/cs.json";
import { localeFromAcceptLanguage } from "@/i18n/config";

function keys(obj: Record<string, unknown>, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v as Record<string, unknown>, `${prefix}${k}.`) : [`${prefix}${k}`]));
}

describe("translations", () => {
  it("English and Czech have the same keys", () => {
    expect(keys(cs).sort()).toEqual(keys(en).sort());
  });
  it("contains the rubber duck line", () => {
    expect(JSON.stringify(en).toLowerCase()).toContain("the rubber duck has approved this message");
  });
});

describe("browser locale", () => {
  it("picks Czech for cs and sk browsers", () => {
    expect(localeFromAcceptLanguage("cs-CZ,cs;q=0.9,en;q=0.8")).toBe("cs");
    expect(localeFromAcceptLanguage("sk")).toBe("cs");
  });
  it("respects q-values and falls back to English", () => {
    expect(localeFromAcceptLanguage("de-DE,en;q=0.5,cs;q=0.9")).toBe("cs");
    expect(localeFromAcceptLanguage("de-DE")).toBe("en");
    expect(localeFromAcceptLanguage(null)).toBe("en");
  });
});
