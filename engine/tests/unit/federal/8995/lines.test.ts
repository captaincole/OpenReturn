/*
 * Form 8995 lines 7, 8, 9 and 17 as pure arithmetic. The instructions print no
 * example with numbers for these lines (.scratch evidence), so the tests are
 * the form's own rules: line 8 and line 17 split lines 6 and 7 at zero, and the
 * carried loss is never both deducted and carried.
 */

import { describe, expect, it } from "vitest";
import {
  line17ReitPtpCarryforward,
  line7PriorYearLoss,
  line8ReitPtpTotal,
  twentyPercentOf,
} from "../../../../src/federal/8995/lines.js";

describe("Form 8995 line 7: the REIT/PTP loss carried from the prior year", () => {
  it("is the stated loss, rounded to the dollar", () => {
    expect(line7PriorYearLoss(2500)).toBe(2500);
    expect(line7PriorYearLoss(1234.5)).toBe(1235);
    expect(line7PriorYearLoss(1234.49)).toBe(1234);
  });

  it("is blank with no carryforward", () => {
    expect(line7PriorYearLoss(undefined)).toBeUndefined();
    expect(line7PriorYearLoss(0)).toBeUndefined();
  });
});

describe("Form 8995 line 8: lines 6 and 7 combined, at least 0", () => {
  it("takes the carried loss off the REIT dividends", () => {
    expect(line8ReitPtpTotal(6000, 2500)).toBe(3500);
  });

  it("is 0 when the carried loss is larger", () => {
    expect(line8ReitPtpTotal(1000, 4000)).toBe(0);
  });

  it("is 0 at the edge, where the loss equals the dividends", () => {
    expect(line8ReitPtpTotal(2500, 2500)).toBe(0);
  });

  it("is line 6 alone with no carryforward", () => {
    expect(line8ReitPtpTotal(2000, undefined)).toBe(2000);
  });

  it("subtracts the carried loss from a current PTP loss too (line 6 negative)", () => {
    expect(line8ReitPtpTotal(-500, 1000)).toBe(0);
  });
});

describe("Form 8995 line 17: the REIT/PTP loss carried to next year", () => {
  it("is the part of the carried loss the dividends do not absorb", () => {
    expect(line17ReitPtpCarryforward(1000, 4000)).toBe(3000);
  });

  it("is 0 when the dividends absorb the whole loss", () => {
    expect(line17ReitPtpCarryforward(6000, 2500)).toBe(0);
    expect(line17ReitPtpCarryforward(2500, 2500)).toBe(0);
  });

  it("is the whole loss with no REIT dividends", () => {
    expect(line17ReitPtpCarryforward(undefined, 1800)).toBe(1800);
  });

  it("adds a current PTP loss to the carried loss", () => {
    expect(line17ReitPtpCarryforward(-500, 1000)).toBe(1500);
  });

  it("never carries an amount that line 8 also uses: line 8 or line 17 is 0", () => {
    const cases: Array<[number, number]> = [
      [6000, 2500],
      [1000, 4000],
      [2500, 2500],
      [0, 700],
      [-300, 0],
    ];
    for (const [line6, line7] of cases) {
      const line8 = line8ReitPtpTotal(line6, line7);
      const line17 = line17ReitPtpCarryforward(line6, line7);
      expect(Math.min(line8, line17)).toBe(0);
      // Lines 8 and 17 together are lines 6 and 7 combined, split at zero.
      expect(line8 - line17).toBe(line6 - line7);
    }
  });
});

describe("Form 8995 line 9: 20% of line 8", () => {
  it("rounds to the nearest dollar", () => {
    expect(twentyPercentOf(3500)).toBe(700);
    expect(twentyPercentOf(2003)).toBe(401); // 400.60
    expect(twentyPercentOf(2002)).toBe(400); // 400.40
  });

  it("is 0 on a line 8 of 0 and blank on a blank line 8", () => {
    expect(twentyPercentOf(0)).toBe(0);
    expect(twentyPercentOf(undefined)).toBeUndefined();
  });
});
