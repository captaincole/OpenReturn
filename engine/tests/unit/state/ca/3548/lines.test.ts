/*
 * FTB 3548 arithmetic. The form and its instructions publish no example with
 * a full computation (QUESTIONS.md); the one number the texts state is the
 * maximum: 50% of $250 is $125. The rest are limit tests: totals equal their
 * parts, the credit never passes its limits, and each edge.
 */

import { describe, expect, it } from "vitest";
import {
  ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  BUSINESS_CREDIT_LIMIT,
  CREDIT_LIMIT,
  CREDIT_RATE,
  DISABLED_ACCESS_CREDIT_CODE,
  MAXIMUM_EXPENDITURES,
  line10Of,
  line3Of,
  line4Of,
  line5Of,
  line6Of,
  line7Of,
  line8Of,
  ownCreditLines,
} from "../../../../../src/state/ca/3548/lines.js";

describe("FTB 3548 constants", () => {
  it("is 50% of up to $250, at most $125, code 205, a $5,000,000 business credit limit", () => {
    expect([MAXIMUM_EXPENDITURES, CREDIT_RATE, CREDIT_LIMIT]).toEqual([250, 0.5, 125]);
    expect(DISABLED_ACCESS_CREDIT_CODE).toBe("205");
    expect(BUSINESS_CREDIT_LIMIT).toBe(5_000_000);
    expect(ASSIGNED_CREDIT_OF_AN_INDIVIDUAL).toBe(0);
  });
});

describe("FTB 3548 lines 1 to 4", () => {
  it("FTB Pub 1001 (enter-on-schedule-ca-540-part-i-or-7::b04): 50% of $250 is the $125 maximum", () => {
    expect(ownCreditLines(250)).toEqual({ line1: 250, line3: 250, line4: 125 });
  });

  it("line 3 is the smaller of line 1 and $250, at each edge", () => {
    expect([line3Of(0), line3Of(249), line3Of(250), line3Of(251), line3Of(10_000)]).toEqual([
      0, 249, 250, 250, 250,
    ]);
  });

  it("line 4 is half of line 3, an odd dollar rounding the half up", () => {
    expect([line4Of(0), line4Of(100), line4Of(201), line4Of(250)]).toEqual([0, 50, 101, 125]);
  });

  it("the own credit is never more than $125, however large the expenditures", () => {
    for (const line1 of [0, 1, 99, 250, 251, 740, 3101, 1_000_000]) {
      const { line4 } = ownCreditLines(line1);
      expect(line4).toBeLessThanOrEqual(CREDIT_LIMIT);
      expect(line4).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("FTB 3548 lines 5 to 10", () => {
  it("line 5 keeps the K-1 cents while adding and rounds the total once", () => {
    expect(line5Of([20.4, 20.4])).toBe(41);
    expect(line5Of([40])).toBe(40);
  });

  it("line 6 adds lines 4 and 5 and stops at $125", () => {
    expect(line6Of(90, 30)).toBe(120);
    expect(line6Of(125, 40)).toBe(125);
    expect(line6Of(100, 25)).toBe(125);
    expect(line6Of(undefined, 300)).toBe(125);
    expect(line6Of(60, undefined)).toBe(60);
  });

  it("line 7 is last year's line 10 in whole dollars; line 8 adds lines 6 and 7", () => {
    expect(line7Of(399.6)).toBe(400);
    expect(line8Of(125, 400)).toBe(525);
  });

  it("line 10 is line 8 less lines 9a to 9c, never below 0, and the parts add to line 8", () => {
    expect(line10Of(525, 471, 0, 0)).toBe(54);
    expect(line10Of(125, 125, 0, 0)).toBe(0);
    expect(line10Of(100, 0, 0, 0)).toBe(100);
    expect(line10Of(100, 150, 0, 0)).toBe(0);
    const line8 = 300;
    const claimed = 120;
    expect(claimed + line10Of(line8, claimed, 0, 0)).toBe(line8);
  });
});
