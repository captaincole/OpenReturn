/*
 * Form 8896's pure arithmetic: the published example of the line 3
 * percentage, and limit tests that need no source.
 */

import { describe, expect, it } from "vitest";
import {
  line2Of,
  line3Of,
  line5Of,
  line6Of,
  line7Of,
  line8Of,
  ownCreditLines,
  qualifiedCostsPercentOf,
} from "../../../../src/federal/8896/lines.js";

describe("line 3 percentage", () => {
  // irs-8896-form-2025::sec::form-8896-rev-12-2019-page-2::b01, the example.
  it("Form 8896 instructions, line 3 example: 165,000 barrels gives 20%", () => {
    expect(qualifiedCostsPercentOf(165_000)).toBeCloseTo(0.2, 12);
    expect(line3Of(1_000_000, 165_000)).toBe(200_000);
  });

  it("is 25% at and below 155,000 barrels", () => {
    expect(qualifiedCostsPercentOf(0)).toBe(0.25);
    expect(qualifiedCostsPercentOf(155_000)).toBe(0.25);
    expect(line3Of(40_000_000, 155_000)).toBe(10_000_000);
  });

  it("falls in a straight line to 0 at 205,000 barrels", () => {
    expect(qualifiedCostsPercentOf(180_000)).toBeCloseTo(0.125, 12);
    expect(qualifiedCostsPercentOf(205_000)).toBe(0);
    expect(line3Of(40_000_000, 205_000)).toBe(0);
  });

  it("is never below 0", () => {
    expect(qualifiedCostsPercentOf(260_000)).toBe(0);
    expect(line3Of(40_000_000, 260_000)).toBe(0);
  });

  it("rounds line 3 once, to the nearest dollar", () => {
    // 1,234,567 × 0.25 × (1 − 1,000/50,000) = 302,468.915
    expect(line3Of(1_234_567, 156_000)).toBe(302_469);
  });
});

describe("lines 2, 5, 6", () => {
  it("line 2 is 5 cents a gallon, rounded once", () => {
    expect(line2Of(1_000_000)).toBe(50_000);
    expect(line2Of(123_457)).toBe(6_173);
    expect(line2Of(0)).toBe(0);
  });

  it("line 5 is line 3 less line 4, never below 0", () => {
    expect(line5Of(8_000_000, 7_960_000)).toBe(40_000);
    expect(line5Of(8_000_000, 8_000_000)).toBe(0);
    expect(line5Of(8_000_000, 8_100_000)).toBe(0);
  });

  it("line 6 is the smaller of lines 5 and 2", () => {
    expect(line6Of(40_000, 50_000)).toBe(40_000);
    expect(line6Of(90_000, 50_000)).toBe(50_000);
    expect(line6Of(0, 50_000)).toBe(0);
  });
});

describe("one facility", () => {
  const facility = {
    gallonsProduced: 1_000_000,
    qualifiedCosts: 40_000_000,
    averageDailyRefineryRuns2002: 165_000,
    priorYearCredits: 7_960_000,
  };

  it("figures lines 1 to 6", () => {
    expect(ownCreditLines(facility)).toEqual({
      line1: 1_000_000,
      line2: 50_000,
      line3: 8_000_000,
      line4: 7_960_000,
      line5: 40_000,
      line6: 40_000,
    });
  });

  it("the credit is never more than line 2 or the limit left", () => {
    for (const prior of [0, 7_000_000, 7_990_000, 8_000_000, 9_000_000]) {
      const lines = ownCreditLines({ ...facility, priorYearCredits: prior });
      expect(lines.line6).toBeLessThanOrEqual(lines.line2);
      expect(lines.line6).toBeLessThanOrEqual(lines.line5);
      expect(lines.line6).toBeGreaterThanOrEqual(0);
    }
  });

  it("the whole 5 cents when the limit left is larger", () => {
    expect(ownCreditLines({ ...facility, priorYearCredits: 0 }).line6).toBe(50_000);
  });
});

describe("lines 7 and 8", () => {
  it("line 7 rounds each pass-through credit, then adds", () => {
    expect(line7Of([3_000])).toBe(3_000);
    expect(line7Of([600.4, 1_200.4])).toBe(1_800);
    expect(line7Of([600.5, 1_200.5])).toBe(1_802);
  });

  it("line 8 adds lines 6 and 7, and is blank while both are blank", () => {
    expect(line8Of(40_000, 3_000)).toBe(43_000);
    expect(line8Of(undefined, 3_000)).toBe(3_000);
    expect(line8Of(40_000, undefined)).toBe(40_000);
    expect(line8Of(undefined, undefined)).toBeUndefined();
  });
});
