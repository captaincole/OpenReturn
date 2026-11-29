/*
 * Form 8993 arithmetic: the published examples of the section 250 regulations
 * mapped onto the form's lines (x = $1,000), then limit tests with no source.
 */

import { describe, expect, it } from "vitest";
import {
  foreignDerivedRatio,
  form8993PartIII,
  printedRatio,
} from "../../../../src/federal/8993/deduction.js";
import { form8993PartI, form8993PartII } from "../../../../src/federal/8993/lines.js";
import { form8993Lines } from "../../../../src/federal/8993/resolveInfo.js";

describe("Form 8993, 26 CFR 1.250(b)-1(d)(3)(ii)(A), Example 1 (cfr-26-2025::sec::s1.250(b)-1::d-3-ii-A-2-iv)", () => {
  // Gross DEI 1,600x; deductions 300x interest + 840x supportive; QBAI 1,000x.
  const partI = form8993PartI({
    grossIncome: 1_600_000,
    allocableDeductions: 1_140_000,
    qualifiedBusinessAssetInvestment: 1_000_000,
  });
  // Foreign receipts 1,000x products, 100x services; COGS 300x; 150x interest and 420x supportive to FDDEI.
  const partII = form8993PartII({
    grossReceipts: { generalProperty: 1_000_000, services: 100_000 },
    costOfGoodsSold: { generalProperty: 300_000 },
    interestDeductions: 150_000,
    otherApportionedDeductions: 420_000,
  });

  it("DEI is $460x, DTIR $100x, DII $360x", () => {
    expect([partI.line4, partI.line6, partI.line7a, partI.line7c, partI.line8]).toEqual([
      1_600_000, 460_000, 100_000, 100_000, 360_000,
    ]);
  });

  it("gross FDDEI is $800x and FDDEI $230x", () => {
    expect(partII.line11.d).toBe(800_000);
    expect(partII.line18).toBe(570_000);
    expect(partII.line19).toBe(230_000);
  });

  it("the foreign-derived ratio is 50 percent and FDII $180x", () => {
    const partIII = form8993PartIII({
      line6: partI.line6,
      line8: partI.line8,
      line19: partII.line19,
      giltiInclusion: 0,
      taxableIncome: 1_000_000,
    });
    expect(partIII.line20).toBe(0.5);
    expect(partIII.line21).toBe(180_000);
    // Not in the example: 37.5% of $180x, no limitation.
    expect(partIII.line28).toBe(67_500);
  });
});

describe("Form 8993, 26 CFR 1.250(b)-1(d)(3)(ii)(B), Example 2 (cfr-26-2025::sec::s1.250(b)-1::d-3-ii-B-2-ii-p2)", () => {
  it("gross FDDEI is $230x with the partnership share, and FDDEI $106x after $124x of R&E", () => {
    const partII = form8993PartII({
      grossReceipts: { generalProperty: 500_000 },
      partnershipGrossReceipts: { generalProperty: 200_000 },
      costOfGoodsSold: { generalProperty: 370_000 },
      partnershipCostOfGoodsSold: { generalProperty: 100_000 },
      researchDeductions: 124_000,
    });
    expect(partII.line9c.a).toBe(700_000);
    expect(partII.line10c.a).toBe(470_000);
    expect(partII.line11.d).toBe(230_000);
    expect(partII.line19).toBe(106_000);
  });
});

describe("Form 8993, 26 CFR 1.250(a)-1(f), the taxable income limitation (cfr-26-2025::sec::s1.250(a)-1::f-2)", () => {
  // FDII 100x (DII 100x at a ratio of 1), GILTI 300x, taxable income 300x.
  const partIII = form8993PartIII({
    line6: 100_000,
    line8: 100_000,
    line19: 100_000,
    giltiInclusion: 300_000,
    taxableIncome: 300_000,
  });

  it("the excess is $100x: FDII is reduced $25x and GILTI $75x", () => {
    expect([partIII.line23, partIII.line25, partIII.line26, partIII.line27]).toEqual([
      400_000, 100_000, 25_000, 75_000,
    ]);
  });

  it("the deduction is $140.63x: $75x x 0.375 + $225x x 0.50", () => {
    expect(partIII.line28).toBe(28_125);
    expect(partIII.line29).toBe(112_500);
    expect(partIII.line28 + partIII.line29).toBe(140_625);
  });
});

describe("Form 8993 limits", () => {
  const partIII = (overrides: Partial<Parameters<typeof form8993PartIII>[0]>) =>
    form8993PartIII({ giltiInclusion: 100_000, taxableIncome: 1_000_000, ...overrides });

  it("line 6 is zero when deductions exceed gross DEI, and lines 21 and 28 are zero", () => {
    const lines = form8993PartI({ grossIncome: 50_000, allocableDeductions: 80_000 });
    expect(lines.line6).toBe(0);
    expect(lines.line8).toBe(0);
    const result = partIII({ line6: lines.line6, line8: lines.line8, line19: 10_000 });
    expect(result.line20).toBeUndefined();
    expect([result.line21, result.line28]).toEqual([0, 0]);
  });

  it("line 8 is zero when DTIR exceeds DEI, and line 21 is zero", () => {
    const lines = form8993PartI({
      grossIncome: 100_000,
      qualifiedBusinessAssetInvestment: 2_000_000,
    });
    expect(lines.line8).toBe(0);
    expect(partIII({ line6: lines.line6, line8: lines.line8, line19: 50_000 }).line21).toBe(0);
  });

  it("the ratio never exceeds 1 and is never below 0", () => {
    expect(foreignDerivedRatio(500_000, 400_000)).toBe(1);
    expect(foreignDerivedRatio(0, 400_000)).toBe(0);
    expect(foreignDerivedRatio(undefined, 400_000)).toBe(0);
  });

  it("the ratio keeps 4 places and line 21 multiplies the printed ratio", () => {
    expect(foreignDerivedRatio(123_456, 1_000_000)).toBe(0.1235);
    expect(partIII({ line6: 1_000_000, line8: 1_000_000, line19: 123_456 }).line21).toBe(123_500);
    expect(printedRatio(0.1235)).toBe("0.1235");
    expect(printedRatio(1)).toBe("1.0000");
    expect(printedRatio(0)).toBe("0.0000");
    expect(printedRatio(0.05)).toBe("0.0500");
  });

  it("FDDEI is never below zero, though a column of gross FDDEI can be", () => {
    const lines = form8993PartII({
      grossReceipts: { generalProperty: 10_000 },
      costOfGoodsSold: { generalProperty: 40_000 },
      allocableDeductions: { services: 5_000 },
    });
    expect(lines.line11.a).toBe(-30_000);
    expect(lines.line11.c).toBeUndefined();
    expect(lines.line19).toBe(0);
  });

  it("a gross FDDEI loss leaves FDII at zero and does not raise the GILTI deduction (8993-2)", () => {
    const partOne = form8993PartI({ grossIncome: 900_000, allocableDeductions: 300_000 });
    const partTwo = form8993PartII({
      grossReceipts: { generalProperty: 100_000 },
      costOfGoodsSold: { generalProperty: 150_000 },
      allocableDeductions: { services: 20_000 },
    });
    expect(partTwo.line19).toBe(0);
    const result = partIII({
      line6: partOne.line6,
      line8: partOne.line8,
      line19: partTwo.line19,
      taxableIncome: 20_000,
    });
    expect([result.line20, result.line21, result.line23]).toEqual([0, 0, 100_000]);
    expect([result.line25, result.line26, result.line27]).toEqual([80_000, 0, 80_000]);
    expect([result.line28, result.line29]).toEqual([0, 10_000]);
  });

  it("each column (D) adds columns (A) to (C), and line 11 (D) equals the sum of its columns", () => {
    const lines = form8993PartII({
      grossReceipts: { generalProperty: 1_000.4, intangibleProperty: 2_000.5, services: 3_000 },
      costOfGoodsSold: { generalProperty: 100, services: 300 },
    });
    expect(lines.line9a).toEqual({ a: 1_000, b: 2_001, c: 3_000, d: 6_001 });
    expect(sumOfColumns(lines.line11)).toBe(lines.line11.d);
  });

  it("line 3 adds lines 2a to 2h", () => {
    const lines = form8993PartI({
      grossIncome: 1_000,
      exclusions: { section951a1: 1, section951A: 2, financialServices: 3, cfcDividends: 4 },
    });
    expect(lines.line3).toBe(10);
    expect(lines.line4).toBe(990);
  });

  it("no limitation when taxable income covers FDII and GILTI: line 25 is zero, and 26 and 27 too", () => {
    const result = partIII({
      line6: 200_000,
      line8: 200_000,
      line19: 200_000,
      taxableIncome: 300_000,
    });
    expect([result.line23, result.line25, result.line26, result.line27]).toEqual([
      300_000, 0, 0, 0,
    ]);
    expect([result.line28, result.line29]).toEqual([75_000, 50_000]);
  });

  it("taxable income at the edge: line 24 equal to line 23 gives no reduction", () => {
    const result = partIII({
      line6: 200_000,
      line8: 200_000,
      line19: 200_000,
      taxableIncome: 300_000,
    });
    expect(result.line25).toBe(0);
    expect(
      partIII({ line6: 200_000, line8: 200_000, line19: 200_000, taxableIncome: 299_999 }).line25,
    ).toBe(1);
  });

  it("taxable income zero or less skips lines 25 to 27, and lines 28 and 29 are zero", () => {
    const result = partIII({ taxableIncome: 0, section78GrossUpOnGilti: 20_000 });
    expect([result.line25, result.line26, result.line27]).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
    expect([result.line28, result.line29]).toEqual([0, 0]);
  });

  it("line 29 adds the section 78 amount after the GILTI reduction", () => {
    expect(partIII({ section78GrossUpOnGilti: 20_000 }).line29).toBe(60_000);
    const limited = partIII({ taxableIncome: 60_000, section78GrossUpOnGilti: 20_000 });
    expect(limited.line27).toBe(40_000);
    expect(limited.line29).toBe(40_000);
  });

  it("the two reductions add up to line 25, and each deduction is never more than its rate of its income", () => {
    const result = partIII({
      line6: 700_000,
      line8: 333_333,
      line19: 250_000,
      taxableIncome: 150_000,
    });
    expect((result.line26 ?? 0) + (result.line27 ?? 0)).toBe(result.line25);
    expect(result.line28).toBeLessThanOrEqual(result.line21 * 0.375);
    expect(result.line29).toBeLessThanOrEqual(result.line22 * 0.5);
  });

  it("GILTI only (a 962 electing individual): Parts I and II are blank, line 21 is zero", () => {
    const lines = form8993Lines({ giltiInclusion: 80_000, taxableIncome: 95_000 });
    expect(lines.partI).toBeUndefined();
    expect(lines.partII).toBeUndefined();
    expect(lines.partIII.line20).toBeUndefined();
    expect([lines.partIII.line21, lines.partIII.line23, lines.partIII.line28]).toEqual([
      0, 80_000, 0,
    ]);
    expect(lines.partIII.line29).toBe(40_000);
  });

  it("Part I with no Part II: no FDDEI, the ratio is zero", () => {
    const lines = form8993Lines({
      deductionEligibleIncome: { grossIncome: 500_000 },
      giltiInclusion: 0,
      taxableIncome: 500_000,
    });
    expect(lines.partIII.line20).toBe(0);
    expect(lines.partIII.line21).toBe(0);
  });
});

function sumOfColumns(row: { a?: number; b?: number; c?: number }): number {
  return (row.a ?? 0) + (row.b ?? 0) + (row.c ?? 0);
}
