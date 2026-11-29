/*
 * Schedule C (Form 5713) arithmetic. No published example with numbers exists
 * for this schedule (.scratch evidence: none in the corpus), so these are limit
 * tests that need no source, with invented amounts, and the Form 1116 lines
 * the schedule changes (lines 12, 14, 34, 35).
 */

import { describe, expect, it } from "vitest";
import { partIIIValues, partIVLines } from "../../../../src/federal/1116/lines.js";
import {
  attributableTaxesTotal,
  creditReductionLines,
  extraterritorialLines,
  factorText,
  icDiscLines,
  subpartFLines,
  timesBoycottFactor,
} from "../../../../src/federal/5713-schedule-c/lines.js";

const FACTORS = [0, 0.0001, 0.125, 0.2125, 0.5, 0.9999, 1];

describe("Schedule C (Form 5713) line 2a", () => {
  it("multiplies the credit by the factor and rounds to the nearest dollar", () => {
    expect(creditReductionLines(6400, 0.2125)).toEqual({
      line2a1: 6400,
      line2a3: 1360,
      line2a4: 5040,
    });
    // 1,001 × 0.5 = 500.50 rounds up; 999 × 0.5 = 499.50 rounds up too.
    expect(timesBoycottFactor(1001, 0.5)).toBe(501);
    expect(timesBoycottFactor(999, 0.5)).toBe(500);
    expect(timesBoycottFactor(1003, 0.1)).toBe(100);
  });

  it("line 2a(3) plus line 2a(4) is line 2a(1), and the reduction is never more than the credit", () => {
    for (const credit of [0, 1, 42, 6400, 250001]) {
      for (const factor of FACTORS) {
        const lines = creditReductionLines(credit, factor);
        expect(lines.line2a3 + lines.line2a4).toBe(credit);
        expect(lines.line2a3).toBeGreaterThanOrEqual(0);
        expect(lines.line2a3).toBeLessThanOrEqual(credit);
      }
    }
  });

  it("a factor of 0 takes nothing, a factor of 1 takes the whole credit", () => {
    expect(creditReductionLines(6400, 0).line2a3).toBe(0);
    expect(creditReductionLines(6400, 1).line2a4).toBe(0);
  });

  it("prints the factor as stated", () => {
    expect(factorText(0.2125)).toBe("0.2125");
    expect(factorText(1)).toBe("1");
  });
});

describe("Schedule C (Form 5713) line 2b", () => {
  it("adds the categories with the cents kept and rounds the total", () => {
    expect(attributableTaxesTotal(1200.4, 300.4)).toBe(1501);
    expect(attributableTaxesTotal(0, 2600)).toBe(2600);
  });
});

describe("Schedule C (Form 5713) lines 3a, 4a and 6", () => {
  it("line 3a(3) is 3a(1) less 3a(2), and line 3a(5) is it times the factor", () => {
    expect(subpartFLines(31800.4, 9300, 0.2125)).toEqual({
      line3a1: 31800,
      line3a2: 9300,
      line3a3: 22500,
      line3a5: 4781,
    });
  });

  it("line 3a(3) is never below 0", () => {
    expect(subpartFLines(5000, 7000, 0.5)).toEqual({
      line3a1: 5000,
      line3a2: 7000,
      line3a3: 0,
      line3a5: 0,
    });
  });

  it("line 4a(3) is line 4a(1) times the factor", () => {
    expect(icDiscLines(3640.5, 0.2125)).toEqual({ line4a1: 3641, line4a3: 774 });
  });

  it("line 6c is line 6a times the factor", () => {
    expect(extraterritorialLines(80000, 0.1)).toEqual({ line6a: 80000, line6c: 8000 });
  });
});

describe("Form 1116 lines that Schedule C (Form 5713) changes", () => {
  const partIII = {
    line11: 4200,
    line13: 0,
    line15: 40751,
    line16: 0,
    line18Amount: 122250,
    line20: 22187,
    line22: 0,
  };

  it("line 14 is line 11 less line 12, a reduction printed in parentheses", () => {
    expect(partIIIValues({ ...partIII, line12: 2600 }).line14).toBe(1600);
    expect(partIIIValues({ ...partIII, line12: 0 }).line14).toBe(4200);
  });

  it("line 34 is line 33 times the factor and line 35 is line 33 less line 34", () => {
    const lines = partIVLines(undefined, 6400, 30347, 0.2125);
    expect(lines).toMatchObject({ line33: 6400, line34: 1360, line35: 5040 });
  });

  it("line 34 multiplies line 33, after the limit of line 20 (decision 5713-schedule-c-1)", () => {
    const lines = partIVLines(4000, 5000, 7000, 0.2);
    expect(lines).toMatchObject({ line32: 9000, line33: 7000, line34: 1400, line35: 5600 });
  });

  it("with no factor, line 34 is 0 and line 35 is line 33, as before", () => {
    const lines = partIVLines(3275, 7828, 37472);
    expect(lines).toMatchObject({ line33: 11103, line34: 0, line35: 11103 });
  });
});
