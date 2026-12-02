/*
 * Schedule CA (540NR) column E arithmetic (lines.ts): the Section C ratio and
 * its limits, the IRA limit by California compensation, and the published
 * examples with numbers.
 */

import { describe, expect, it } from "vitest";
import {
  californiaCompensation,
  columnEByRatio,
  iraDeductionColumnE,
  sectionCRatio,
  withoutAlimony,
} from "../../../../../src/state/ca/schedule-ca-540nr/lines.js";

describe("sectionCRatio", () => {
  it("divides the California amount by the total", () => {
    expect(sectionCRatio(16_000, 40_000)).toBe(0.4);
  });

  it("is never more than 1 ('If the California ratio is greater than 1.00, enter the amount from ... column D')", () => {
    expect(sectionCRatio(45_000, 40_000)).toBe(1);
  });

  it("is never less than 0 ('If the California ratio is less than zero, enter -0-')", () => {
    expect(sectionCRatio(-5_000, 40_000)).toBe(0);
  });

  it("is 0 with no total income to share", () => {
    expect(sectionCRatio(1_000, 0)).toBe(0);
    expect(sectionCRatio(1_000, -3_000)).toBe(0);
  });

  it("keeps every decimal place: the instructions give none", () => {
    expect(sectionCRatio(1, 3)).toBeCloseTo(0.333333333, 9);
  });
});

describe("columnEByRatio", () => {
  // The scenario paedrig's line 15: 52,800 ÷ 150,000 × 10,597 = 3,730.14.
  it("rounds column D times the ratio to whole dollars", () => {
    expect(columnEByRatio(10_597, sectionCRatio(52_800, 150_000))).toBe(3_730);
  });

  it("gives column D at the cap and 0 at the floor", () => {
    expect(columnEByRatio(5_000, sectionCRatio(9, 3))).toBe(5_000);
    expect(columnEByRatio(5_000, sectionCRatio(-9, 3))).toBe(0);
  });
});

describe("iraDeductionColumnE (Section C line 20)", () => {
  // ca-540nr-sched-ca-inst-2025::sec::line-16-and-line-20-ira-keogh-sep-and-simple-deduction::b01
  it("Susan: a $2,000 federal deduction and $500 of California wages allow $500", () => {
    expect(iraDeductionColumnE(2_000, 500)).toBe(500);
  });

  // ftb-pub-1005-2025::sec::form-540nr-filers::b01
  it("Pub. 1005: $7,000 allowed federally and $1,000 of California compensation allow $1,000", () => {
    expect(iraDeductionColumnE(7_000, 1_000)).toBe(1_000);
  });

  it("allows the whole deduction when California compensation is larger", () => {
    expect(iraDeductionColumnE(7_000, 22_470)).toBe(7_000);
  });

  it("allows nothing when California compensation is 0 or less", () => {
    expect(iraDeductionColumnE(7_000, 0)).toBe(0);
    expect(iraDeductionColumnE(7_000, -2_000)).toBe(0);
  });
});

describe("californiaCompensation", () => {
  it("adds wages, alimony and self-employment earnings less the two deductions", () => {
    expect(
      californiaCompensation({
        wages: 9_600,
        alimonyReceived: 1_000,
        selfEmploymentIncome: 16_000,
        selfEmploymentTaxDeduction: 1_130,
        selfEmployedPlanDeduction: 2_000,
      }),
    ).toBe(9_600 + 1_000 + 12_870);
  });

  /*
   * Blind fill case 12: compensation of a sole proprietor is "net earnings ...
   * reduced by the total of: The deduction for contributions made on your behalf
   * to retirement plans, and The deduction allowed for the deductible part of
   * your self-employment taxes" (irs-pub-590a-2025::sec::what-is-compensation::b03).
   */
  it("a sole proprietor with $8,000 of California income, line 15 $565 and line 16 $800 allows $6,635, not $7,000", () => {
    const compensation = californiaCompensation({
      wages: 0,
      alimonyReceived: 0,
      selfEmploymentIncome: 8_000,
      selfEmploymentTaxDeduction: 565,
      selfEmployedPlanDeduction: 800,
    });
    expect(compensation).toBe(6_635);
    expect(iraDeductionColumnE(7_000, compensation)).toBe(6_635);
  });

  it("counts a self-employment loss as 0, not against the wages", () => {
    expect(
      californiaCompensation({
        wages: 500,
        alimonyReceived: 0,
        selfEmploymentIncome: -4_000,
        selfEmploymentTaxDeduction: 0,
        selfEmployedPlanDeduction: 0,
      }),
    ).toBe(500);
  });
});

describe("withoutAlimony (Section C line 19a)", () => {
  it("adds line 19a back to line 27", () => {
    expect(withoutAlimony(44_244, 12_000)).toBe(56_244);
  });
});
