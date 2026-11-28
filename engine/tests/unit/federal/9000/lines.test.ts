/*
 * Form 9000's pure rules: who gets a copy and which line 1 box each copy
 * checks. The form has no amounts and the instructions publish no example, so
 * every test here is a rule stated in the instructions.
 */

import { describe, expect, it } from "vitest";
import { ALTERNATIVE_MEDIA_FORMATS } from "../../../../src/facts/index.js";
import { form9000Filers, line1Boxes } from "../../../../src/federal/9000/lines.js";

describe("line 1: check only one box (irs-9000-form-2025::sec::face-page-1::b01)", () => {
  it.each(ALTERNATIVE_MEDIA_FORMATS)("%s checks exactly one box", (format) => {
    const boxes = Object.values(line1Boxes(format));
    expect(boxes).toHaveLength(6);
    expect(boxes.filter((checked) => checked)).toHaveLength(1);
  });

  it("each format checks its own box, in form order 00 to 05", () => {
    const checkedIndex = ALTERNATIVE_MEDIA_FORMATS.map((format) =>
      Object.values(line1Boxes(format)).indexOf(true),
    );
    expect(checkedIndex).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("standard print is box 00, the box that cancels an earlier election (::line-1::b01)", () => {
    expect(line1Boxes("standard_print")).toEqual({
      standardPrint: true,
      largePrint: false,
      braille: false,
      audioMp3: false,
      plainText: false,
      brailleReadyFile: false,
    });
  });
});

describe("who gets a copy (::department-of-the-treasury::b01)", () => {
  it("nobody asks: no copy", () => {
    expect(form9000Filers("married_filing_jointly", undefined, undefined)).toEqual([]);
  });

  it("a single filer who asks: one copy", () => {
    expect(form9000Filers("single", "large_print", undefined)).toEqual([
      { owner: "taxpayer", format: "large_print" },
    ]);
  });

  it("a joint return where both spouses ask: a separate form for each, the taxpayer first", () => {
    expect(form9000Filers("married_filing_jointly", "braille", "audio_mp3")).toEqual([
      { owner: "taxpayer", format: "braille" },
      { owner: "spouse", format: "audio_mp3" },
    ]);
  });

  it("a joint return where only the spouse asks: one copy, the spouse's", () => {
    expect(form9000Filers("married_filing_jointly", undefined, "plain_text")).toEqual([
      { owner: "spouse", format: "plain_text" },
    ]);
  });

  it.each(["married_filing_separately", "head_of_household", "single", undefined] as const)(
    "a spouse's answer on a return that is not joint (%s) files no copy",
    (status) => {
      expect(form9000Filers(status, undefined, "braille")).toEqual([]);
      expect(form9000Filers(status, "braille", "large_print")).toEqual([
        { owner: "taxpayer", format: "braille" },
      ]);
    },
  );

  it("a stated value that is not one of the six boxes keeps the copy with no format", () => {
    expect(form9000Filers("single", "sign_language", undefined)).toEqual([
      { owner: "taxpayer", format: undefined },
    ]);
  });
});
