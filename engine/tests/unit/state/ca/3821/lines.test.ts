/*
 * FTB 3821 arithmetic. The instructions publish no example with numbers
 * (QUESTIONS.md), so these are limit tests: the fixed $10,000, the years the
 * law opens, the rounding of stated amounts, line 4 as the sum of its parts,
 * line 6 never below 0, and line 5a's shares adding to the credit used.
 */

import { describe, expect, it } from "vitest";
import {
  claimedByForm,
  CREDIT_AMOUNT,
  creditYearOpen,
  formLines,
  line1Of,
  line2Of,
  line3Of,
  line4Of,
  line6Of,
} from "../../../../../src/state/ca/3821/lines.js";

describe("FTB 3821 line 1", () => {
  it("is $10,000 for a qualified taxpayer (ca-3821-inst-2025::sec::line-1-credit-amount::b01)", () => {
    expect(CREDIT_AMOUNT).toBe(10_000);
    expect(line1Of(true, 2025)).toBe(10_000);
  });

  it("is blank for a taxpayer without fee relief for the license period", () => {
    expect(line1Of(false, 2025)).toBeUndefined();
  });

  it("is open from 2023 through 2027 only (::general-information::b01)", () => {
    expect(creditYearOpen(2022)).toBe(false);
    expect(creditYearOpen(2023)).toBe(true);
    expect(creditYearOpen(2027)).toBe(true);
    expect(creditYearOpen(2028)).toBe(false);
    expect(line1Of(true, 2028)).toBeUndefined();
  });
});

describe("FTB 3821 lines 2 to 4", () => {
  it("rounds the stated K-1 credit and carryover to the nearest dollar", () => {
    expect(line2Of(2500.49)).toBe(2500);
    expect(line2Of(2500.5)).toBe(2501);
    expect(line3Of(399.5)).toBe(400);
    expect(line3Of(-5)).toBe(0);
  });

  it("line 4 adds lines 1 through 3, a blank line counting 0", () => {
    expect(line4Of(10_000, undefined, 1_800)).toBe(11_800);
    expect(line4Of(undefined, 2_500, 400)).toBe(2_900);
    expect(line4Of(undefined, undefined, 0)).toBe(0);
  });

  it("the own form fills line 1 and leaves line 2 blank; a K-1 form the other way", () => {
    expect(formLines({ qualified: true, carryover: 1_800 })).toEqual({
      line1: 10_000,
      line2: undefined,
      line3: 1_800,
      line4: 11_800,
    });
    expect(formLines({ qualified: false, passThroughCredit: 2_500, carryover: 400 })).toEqual({
      line1: undefined,
      line2: 2_500,
      line3: 400,
      line4: 2_900,
    });
  });

  it("a carryover-only own form has line 1 blank and line 4 equal to line 3", () => {
    expect(formLines({ qualified: false, carryover: 3_000 })).toEqual({
      line1: undefined,
      line2: undefined,
      line3: 3_000,
      line4: 3_000,
    });
  });
});

describe("FTB 3821 lines 5a and 6", () => {
  it("line 6 is line 4 less lines 5a, 5b and 5c, never below 0", () => {
    expect(line6Of(11_800, 6_287, 0, 0)).toBe(5_513);
    expect(line6Of(11_800, 11_800, 0, 0)).toBe(0);
    expect(line6Of(100, 200, 0, 0)).toBe(0);
  });

  it("the forms take the credit used in print order, each up to its line 4", () => {
    expect(claimedByForm(6_287, [11_800, 2_900])).toEqual([6_287, 0]);
    expect(claimedByForm(13_000, [11_800, 2_900])).toEqual([11_800, 1_200]);
    expect(claimedByForm(20_000, [11_800, 2_900])).toEqual([11_800, 2_900]);
    expect(claimedByForm(0, [11_800, 2_900])).toEqual([0, 0]);
  });

  it("the shares add to the credit used, and no form's line 5a is more than its line 4", () => {
    const line4s = [10_000, 3_000, 500];
    for (const used of [0, 1, 9_999, 10_000, 12_345, 13_500]) {
      const shares = claimedByForm(used, line4s);
      expect(shares.reduce((total, share) => total + share, 0)).toBe(used);
      shares.forEach((share, index) => expect(share).toBeLessThanOrEqual(line4s[index]));
    }
  });
});
