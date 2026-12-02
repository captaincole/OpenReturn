/*
 * Schedule 2's own arithmetic (lines.ts, lineFour.ts): the Publication 537
 * section 453A example, each rate the instructions give, and the edges.
 */

import { describe, expect, it } from "vitest";
import type { SelfEmploymentTaxAnswers } from "../../../../src/facts/index.js";
import { lineFourExemptions } from "../../../../src/federal/schedule-2/lineFour.js";
import {
  EXCLUDED_OBLIGATION_LIMIT,
  deferredTaxInterest,
  excessBenefitsTax,
  excessParachuteTax,
  expatriatedStockCompensationTax,
  fractionalInterestRecaptureTax,
  interestOnDeferredTax,
  nonresidentIncomeTax,
  section409ATax,
  section457ATax,
  uncollectedTaxOnW2,
} from "../../../../src/federal/schedule-2/lines.js";

/* irs-pub-537-2025::sec::step-1-2022-compute-the-deferred-tax-liability::b01 to ::deferred-tax-liability-1-827-006::b01 */
describe("line 15, the Publication 537 section 453A example (ABC, Inc.)", () => {
  const corporateRate = 0.21;
  it("2022: $13,533,380 of gain not recognized, $14,000,000 outstanding, 6%: $109,620", () => {
    const interest = interestOnDeferredTax({
      unrecognizedGain: 13_533_380,
      maximumRate: corporateRate,
      yearOfSaleFaceAmount: 14_000_000,
      underpaymentRate: 0.06,
    });
    expect(Math.abs(interest - 109_620)).toBeLessThan(0.5);
  });

  it("2023: $8,700,030 of gain, the applicable percentage of the year of sale, 8%: $93,960", () => {
    const interest = interestOnDeferredTax({
      unrecognizedGain: 8_700_030,
      maximumRate: corporateRate,
      yearOfSaleFaceAmount: 14_000_000,
      underpaymentRate: 0.08,
    });
    expect(Math.abs(interest - 93_960)).toBeLessThan(0.5);
  });

  it("2024: the note is paid off, so no deferred tax liability and no interest", () => {
    const interest = interestOnDeferredTax({
      unrecognizedGain: 0,
      maximumRate: corporateRate,
      yearOfSaleFaceAmount: 14_000_000,
      underpaymentRate: 0.08,
    });
    expect(interest).toBe(0);
  });
});

describe("line 15 for an individual in 2025 (37% or 20%, December 2025 rate 7%)", () => {
  const obligation = {
    description: "made up",
    unrecognizedGain: 6_300_000,
    gainKind: "long_term_capital_gain" as const,
    yearOfSaleFaceAmount: 8_000_000,
  };
  it("long-term capital gain: 1,260,000 × 3/8 × 7% = 33,075", () => {
    expect(deferredTaxInterest([obligation])).toBe(33_075);
  });
  it("ordinary income: 2,331,000 × 3/8 × 7% = 61,189", () => {
    expect(deferredTaxInterest([{ ...obligation, gainKind: "ordinary" }])).toBe(61_189);
  });
  it("$5,000,000 or less outstanding at the close of the year of sale: no interest", () => {
    const atLimit = { ...obligation, yearOfSaleFaceAmount: EXCLUDED_OBLIGATION_LIMIT };
    expect(deferredTaxInterest([atLimit])).toBe(0);
  });
  it("two obligations: each interest kept to the cent, the total rounded once", () => {
    const small = { ...obligation, unrecognizedGain: 10, yearOfSaleFaceAmount: 10_000_000 };
    // 2 × 0.5 × 0.07 = 0.07 each: 0.14 in all, which rounds to 0.
    expect(deferredTaxInterest([small, small])).toBe(0);
  });
});

describe("line 13, W-2 box 12 codes A, B, M and N", () => {
  it("cents kept while adding, the total rounded: 120.40 + 28.16 = 148.56 → 149", () => {
    expect(uncollectedTaxOnW2([120.4, 28.16])).toBe(149);
  });
  it("blank with no code", () => {
    expect(uncollectedTaxOnW2([])).toBeUndefined();
  });
});

describe("lines 17g to 17m: the rates the instructions give", () => {
  it("17g: 10% of $40,000 recaptured plus $3,100 interest = $7,100", () => {
    expect(fractionalInterestRecaptureTax({ amountRecaptured: 40_000, interest: 3_100 })).toBe(
      7_100,
    );
  });
  it("17h: 20% of $15,000 plus $1,180 interest = $4,180", () => {
    expect(section409ATax(15_000, 1_180)).toBe(4_180);
  });
  it("17h: interest of 0 leaves the 20% alone", () => {
    expect(section409ATax(1_002.5, 0)).toBe(201);
  });
  it("17i: 20% of $22,000 plus $950 interest = $5,350", () => {
    expect(section457ATax({ amount: 22_000, interest: 950 })).toBe(5_350);
  });
  it("17j: 10% of an $8,000 excess benefit = $800", () => {
    expect(excessBenefitsTax(8_000)).toBe(800);
  });
  it("17k: W-2 code K is the tax itself; a 1099-NEC box 3 payment owes 20%", () => {
    expect(excessParachuteTax(4_000, 0)).toBe(4_000);
    expect(excessParachuteTax(0, 12_500)).toBe(2_500);
    expect(excessParachuteTax(4_000, 12_500)).toBe(6_500);
  });
  it("17m: 20% of $50,000 of specified stock compensation = $10,000", () => {
    expect(expatriatedStockCompensationTax(50_000)).toBe(10_000);
  });
});

describe("line 17o, the Form 1040-NR Schedule NEC columns", () => {
  it("each rate's column is added, multiplied and rounded, then the columns added", () => {
    const items = [
      { description: "dividends", amount: 1_000.5, rate: 0.15 },
      { description: "more dividends", amount: 999.4, rate: 0.15 },
      { description: "royalties", amount: 3_333, rate: 0.3 },
    ];
    // 15%: 1,999.90 × 0.15 = 299.985 → 300; 30%: 3,333 × 0.3 = 999.90 → 1,000.
    expect(nonresidentIncomeTax(items)).toBe(1_300);
  });
});

describe("line 4's exemption boxes", () => {
  const none: SelfEmploymentTaxAnswers = {};
  it("no answers: no box, nothing waits", () => {
    expect(lineFourExemptions(none, undefined)).toMatchObject({ anyBox: false });
  });
  it("box 1: Form 4361 approved and no Schedule SE", () => {
    expect(lineFourExemptions({ form4361Approved: true }, false)?.form4361).toBe(true);
  });
  it("box 1 stays blank when Schedule SE files (Schedule SE line A instead)", () => {
    expect(lineFourExemptions({ form4361Approved: true }, true)?.form4361).toBeUndefined();
  });
  it("box 1 waits while Schedule SE's answer is open", () => {
    expect(lineFourExemptions({ form4361Approved: true }, undefined)).toBeUndefined();
  });
  it("box 2: Form 4029 approved", () => {
    expect(lineFourExemptions({ form4029Approved: true }, false)?.form4029).toBe(true);
  });
  it('box 3 "EAS": a social security agreement', () => {
    const boxes = lineFourExemptions({ socialSecurityAgreementExempt: true }, false);
    expect(boxes).toMatchObject({ other: true, otherText: "EAS" });
  });
  it('box 3 "ECI" only with no Schedule SE', () => {
    expect(lineFourExemptions({ exemptCommunityIncome: true }, false)?.otherText).toBe("ECI");
    expect(lineFourExemptions({ exemptCommunityIncome: true }, true)?.other).toBeUndefined();
  });
  it('box 3 "EN", with the net profit when Schedule SE files (and then a gap on line 4)', () => {
    expect(lineFourExemptions({ notaryNetProfit: 1_250 }, false)).toMatchObject({
      otherText: "EN",
      notaryOnScheduleSE: false,
    });
    expect(lineFourExemptions({ notaryNetProfit: 1_250 }, true)).toMatchObject({
      otherText: "EN 1,250",
      notaryOnScheduleSE: true,
    });
  });
  it("two codes share the entry space", () => {
    const boxes = lineFourExemptions(
      { socialSecurityAgreementExempt: true, notaryNetProfit: 300 },
      false,
    );
    expect(boxes?.otherText).toBe("EAS; EN");
  });
});
