import { describe, expect, it } from "vitest";
import { search, terms } from "../../src/server/skopilot/search";

const p = (id: string, text: string) => ({ id, text, sourceFile: `${id}.docx`, locator: "slide 1", title: id, language: "en" });
const passages = [
  p("vacation", "The vacation plan is prepared in January using the eAbsence application. Employees take 14 consecutive days once a year."),
  p("conflict", "A conflict arises when differences of opinion affect cooperation. Separate facts from assumptions."),
  p("hire", "A requisition must be created in SAP SuccessFactors before hiring a new employee."),
];

describe("Škopilot search", () => {
  it("finds the passage that answers the question and quotes its best sentence", () => {
    const [top] = search("When is the vacation plan prepared?", passages);
    expect(top.id).toBe("vacation");
    expect(top.quote).toContain("January");
  });
  it("ignores accents and case", () => {
    expect(terms("Dovolená")).toEqual(terms("dovolena"));
  });
  it("returns nothing when no word matches", () => {
    expect(search("quantum physics", passages)).toEqual([]);
  });
});
