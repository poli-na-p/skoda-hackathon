import { describe, expect, it } from "vitest";
import { cleanOcrText } from "../../pipelines/lib/ocr";
import { findVideoFile, normalizeName } from "../../src/server/content/videos";

describe("OCR text cleanup", () => {
  it("keeps text lines and drops noise from illustrations", () => {
    const raw = "ka i kov = [4 y\n“\n© Pomáhá zregenerovat fyzické i psychické síly\nH dll = an\nExcellence with Joy";
    expect(cleanOcrText(raw)).toBe("Pomáhá zregenerovat fyzické i psychické síly\nExcellence with Joy");
  });
});

describe("video file names", () => {
  it("match without accents, case or punctuation", () => {
    expect(normalizeName("Shrnutí Dovolená.mp4")).toBe(normalizeName("shrnuti_dovolena.MP4"));
    expect(findVideoFile("Shrnutí Dovolená.mp4", ["Shrnut Dovolen.mp4"])).toBe("Shrnut Dovolen.mp4");
    expect(findVideoFile("Onboarding Dovolená EN (3).mp4", ["Onboarding_Dovolena_EN_3.mp4", "other.mp4"])).toBe("Onboarding_Dovolena_EN_3.mp4");
  });
  it("returns null for a video that is not in data/raw", () => {
    expect(findVideoFile("missing.mp4", ["other.mp4"])).toBeNull();
  });
});
