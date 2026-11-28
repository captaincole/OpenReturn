/*
 * FTB 3540 arithmetic and the order of use. The instructions publish no
 * example with numbers, so these are limit tests: each column rule, each
 * edge of the two prorations, and the order among the repealed credits.
 */

import { describe, expect, it } from "vitest";
import {
  columnC,
  columnG,
  environmentalCreditProration,
  environmentalCreditRecaptureDue,
  farmworkerHousingProration,
  farmworkerHousingRecaptureDue,
  prorationText,
  recaptureAmount,
  usedUpToTax,
} from "../../../../../src/state/ca/3540/lines.js";
import {
  CORPORATION_ONLY_CODES,
  orderOfUse,
  REPEALED_CREDITS,
  repealedCreditOf,
} from "../../../../../src/state/ca/3540/repealedCredits.js";

describe("FTB 3540 Part I columns", () => {
  it("column (c) rounds a stated carryover to whole dollars and never goes below 0", () => {
    expect(columnC(1234.49)).toBe(1234);
    expect(columnC(1234.5)).toBe(1235);
    expect(columnC(-50)).toBe(0);
  });

  it("column (d) without Schedule P is the smaller of column (c) and the tax left", () => {
    expect(usedUpToTax(5000, 8000)).toBe(5000);
    expect(usedUpToTax(5000, 3000)).toBe(3000);
    expect(usedUpToTax(5000, 5000)).toBe(5000);
    expect(usedUpToTax(5000, -10)).toBe(0);
  });

  it("column (g) is column (c) less columns (d), (e) and (f); the parts add back to (c)", () => {
    expect(columnG(6000, 3370, 0, 0)).toBe(2630);
    expect(columnG(6000, 6000, 0, 0)).toBe(0);
    const available = 12000;
    const used = 8296;
    expect(columnG(available, used, 0, 0) + used).toBe(available);
  });
});

describe("FTB 3540 Part II prorations", () => {
  it("line 2a: 360 months less the months operated, over 360, four places", () => {
    expect(farmworkerHousingProration(252)).toBe(0.3);
    expect(farmworkerHousingProration(240)).toBe(0.3333);
    expect(farmworkerHousingProration(0)).toBe(1);
    expect(farmworkerHousingProration(359)).toBe(0.0028);
  });

  it("line 2a: 360 months or more leaves nothing to recapture", () => {
    expect(farmworkerHousingProration(360)).toBe(0);
    expect(farmworkerHousingProration(400)).toBe(0);
  });

  it("a recapture is due only inside its period", () => {
    expect(farmworkerHousingRecaptureDue(359)).toBe(true);
    expect(farmworkerHousingRecaptureDue(360)).toBe(false);
    expect(farmworkerHousingRecaptureDue(400)).toBe(false);
    expect(environmentalCreditRecaptureDue(1)).toBe(true);
    expect(environmentalCreditRecaptureDue(0)).toBe(false);
  });

  it("line 2b: the remaining term over five years, never above 1 or below 0", () => {
    expect(environmentalCreditProration(2)).toBe(0.4);
    expect(environmentalCreditProration(5)).toBe(1);
    expect(environmentalCreditProration(7)).toBe(1);
    expect(environmentalCreditProration(0)).toBe(0);
    expect(environmentalCreditProration(-1)).toBe(0);
  });

  it("column (c) is column (a) times the printed column (b), whole dollars", () => {
    expect(recaptureAmount(45000, 0.3)).toBe(13500);
    expect(recaptureAmount(30000, farmworkerHousingProration(240))).toBe(9999);
    expect(recaptureAmount(20000, 0)).toBe(0);
  });

  it("column (b) prints one digit, the point and four decimals", () => {
    expect(prorationText(0.3)).toBe("0.3000");
    expect(prorationText(0.3333)).toBe("0.3333");
    expect(prorationText(0.0028)).toBe("0.0028");
    expect(prorationText(1)).toBe("1.0000");
    expect(prorationText(0)).toBe("0.0000");
  });
});

describe("FTB 3540 order of use (the DECISION in repealedCredits.ts)", () => {
  it("puts Section A2 before Section B2", () => {
    expect(orderOfUse(["196", "189"])).toEqual(["189", "196"]);
  });

  it("puts a limited carryover before an unlimited one, the shorter limit first", () => {
    expect(orderOfUse(["189", "203", "240"])).toEqual(["240", "203", "189"]);
    expect(orderOfUse(["218", "224", "203"])).toEqual(["224", "218", "203"]);
  });

  it("keeps the Credit Table's printed order for a tie", () => {
    expect(orderOfUse(["241", "240"])).toEqual(["240", "241"]);
    expect(orderOfUse(["185", "180", "196", "181"])).toEqual(["196", "181", "185", "180"]);
    expect(orderOfUse(["161", "175"])).toEqual(["175", "161"]);
  });

  it("lists every FTB 3540 code of the Credit Table once, and no corporation-only code", () => {
    const codes = REPEALED_CREDITS.map((credit) => credit.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes).toHaveLength(27);
    for (const code of CORPORATION_ONLY_CODES) expect(repealedCreditOf(code)).toBeUndefined();
    for (const code of ["176", "198", "210", "211"]) expect(repealedCreditOf(code)).toBeUndefined();
  });

  it("sends codes 180, 181, 185 and 196 to Section B2 and the others to Section A2", () => {
    const codeOf = (credit: { code: string }) => credit.code;
    const b2 = REPEALED_CREDITS.filter((credit) => credit.section === "B2").map(codeOf);
    expect(b2.sort()).toEqual(["180", "181", "185", "196"]);
    const sectionC = REPEALED_CREDITS.filter((credit) => credit.alsoSectionC).map(codeOf);
    expect(sectionC.sort()).toEqual(["180", "181"]);
  });
});
