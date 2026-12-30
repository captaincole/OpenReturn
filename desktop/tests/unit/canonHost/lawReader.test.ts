import { describe, expect, it } from "vitest";
import { figureOf } from "../../../src/canonHost/figureImage";
import { lawPlaceOf } from "../../../src/canonHost/lawReader";

describe("what a typed citation opens", () => {
  it("is a section, in any form Canon reads", () => {
    for (const citation of ["469", "469(g)(1)", "26 CFR § 1.469-5T(a)", "CA 17041(a)"])
      expect(lawPlaceOf(citation)).toEqual({ kind: "section", citation });
    const block = "usc-26-2025::sec::s469::g-1";
    expect(lawPlaceOf(block)).toEqual({ kind: "section", citation: block });
  });

  it("is nothing for words to search, or for a block of the IRS and FTB texts", () => {
    expect(lawPlaceOf("passive activity losses")).toBeNull();
    expect(lawPlaceOf("irs-1040-inst-2025::sec::single::b01")).toBeNull();
  });
});

describe("the chart a block names", () => {
  it("is its document and figure id, and null for a block of text", () => {
    expect(figureOf("irs-8889-inst-2025::sec::figure-line-3-limitation-chart::b01")).toEqual({
      docId: "irs-8889-inst-2025",
      figureId: "line-3-limitation-chart",
    });
    expect(figureOf("irs-8889-inst-2025::sec::line-3::b01")).toBeNull();
  });
});
