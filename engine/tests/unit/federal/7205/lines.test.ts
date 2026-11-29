/*
 * Form 7205 arithmetic: the Worksheet for Line 1, Column (f) and one row of
 * Parts I and II. The published numbers are the instructions' own examples
 * and the 2025 amounts they print (irs-7205-inst-2025), and one worked case
 * from a Congressional Research Service report (.scratch evidence).
 */

import { describe, expect, it } from "vitest";
import {
  greaterOfDOrFOf,
  line1fWorksheet,
  line3Of,
  maximumLessPriorOf,
  priorPerFootOf,
  rowFigures,
  type RowInputs,
} from "../../../../src/federal/7205/lines.js";

const inputs = (changes: Partial<RowInputs> = {}): RowInputs => ({
  savingsPercent: 30,
  increased: false,
  squareFootage: 10_000,
  priorDeductions: 0,
  cost: 1_000_000,
  ownershipPercent: 100,
  ...changes,
});

describe("the worksheet for line 1, column (f)", () => {
  it('rounds the percentage to two decimals: "26.22% enter as 0.26" (part-iv-designer-allocation::b01)', () => {
    expect(line1fWorksheet(26.22, false)?.line2a).toBe(0.26);
  });

  it('starts at "$0.58 per square foot at 25% energy saving" (what-s-new::b01)', () => {
    expect(line1fWorksheet(25, false)?.line5).toBe(0.58);
  });

  it('reaches "$1.16 per square foot at 54% energy savings" (what-s-new::b01) and stays there', () => {
    expect(line1fWorksheet(54, false)?.line5).toBe(1.16);
    expect(line1fWorksheet(53, false)?.line5).toBe(1.14);
    expect(line1fWorksheet(80, false)?.line5).toBe(1.16);
  });

  it("stops below 25%: no deduction for the building", () => {
    expect(line1fWorksheet(24.99, true)).toBeUndefined();
  });

  it("CRS report IF12862: 30% savings with the wage requirements met is $3.50 per square foot", () => {
    const worksheet = line1fWorksheet(30, true);
    expect(worksheet).toMatchObject({ line2b: 0.05, line4b: 0.6, line4c: 3.5, line5: 3.5 });
    expect(rowFigures(inputs({ increased: true, squareFootage: 30_000 }))?.potentialDeduction).toBe(
      105_000,
    );
  });

  it("caps the increased amount at $5.81 (line 4d)", () => {
    expect(line1fWorksheet(49, true)?.line5).toBe(5.78);
    expect(line1fWorksheet(50, true)?.line4c).toBe(5.9);
    expect(line1fWorksheet(50, true)?.line5).toBe(5.81);
  });

  it("fills lines 4a to 4d only with column 1(d) checked", () => {
    expect(line1fWorksheet(41.37, false)).toEqual({
      line1: 41.37,
      line2a: 0.41,
      line2b: 0.16,
      line2c: 0.32,
      line2d: 0.9,
      line3: 0.9,
      line5: 0.9,
    });
    expect(line1fWorksheet(41.37, true)?.line5).toBe(4.82);
  });
});

describe("Part II columns", () => {
  it("2(a) divides the prior deductions by the square footage, to cents", () => {
    expect(priorPerFootOf(12_000, 20_000)).toBe(0.6);
    expect(priorPerFootOf(10_000, 30_000)).toBe(0.33);
  });

  it("2(b) is the 2025 maximum less 2(a), never below 0", () => {
    expect(maximumLessPriorOf(0.6, false)).toBe(0.56);
    expect(maximumLessPriorOf(0.6, true)).toBe(5.21);
    expect(maximumLessPriorOf(1.5, false)).toBe(0);
  });

  it("2(h) takes the partial owner's share of the greater of 2(d) and 2(f)", () => {
    expect(greaterOfDOrFOf(0, 11_200, 50)).toBe(5_600);
    expect(greaterOfDOrFOf(57_840, undefined, 100)).toBe(57_840);
  });

  it("2(b) at least 1(f): 2(c) checked, 2(d) is 1(h), 2(e) and 2(f) skipped", () => {
    const row = rowFigures(inputs());
    expect(row).toMatchObject({
      potentialPerFoot: 0.68,
      potentialDeduction: 6_800,
      atLeastPotential: true,
      fromColumnH: 6_800,
      lessThanPotential: false,
      remainingTimesFootage: undefined,
      deduction: 6_800,
    });
  });

  it("2(b) equal to 1(f) checks 2(c)", () => {
    // 1.16 less 0.48 is 0.68, the potential amount at 30%.
    const row = rowFigures(inputs({ priorDeductions: 4_800 }));
    expect([row?.maximumLessPrior, row?.atLeastPotential, row?.fromColumnH]).toEqual([
      0.68,
      true,
      6_800,
    ]);
  });

  it("2(b) below 1(f): 2(d) is zero and 2(f) is 2(b) times 1(g)", () => {
    const row = rowFigures(inputs({ priorDeductions: 6_000 }));
    expect(row).toMatchObject({
      maximumLessPrior: 0.56,
      atLeastPotential: false,
      fromColumnH: 0,
      lessThanPotential: true,
      remainingTimesFootage: 5_600,
      greaterOfDOrF: 5_600,
      deduction: 5_600,
    });
  });

  it("a building at its limit has no deduction", () => {
    const row = rowFigures(inputs({ priorDeductions: 20_000 }));
    expect([row?.maximumLessPrior, row?.remainingTimesFootage, row?.deduction]).toEqual([0, 0, 0]);
  });

  it("the cost limits 2(i), and 2(k) is never more than the cost", () => {
    const row = rowFigures(inputs({ cost: 2_500 }));
    expect([row?.greaterOfDOrF, row?.lesserOfGOrH, row?.deduction]).toEqual([6_800, 2_500, 2_500]);
  });

  it("a designer takes the lesser of 2(i) and the allocation 2(j)", () => {
    expect(rowFigures(inputs({ designerAllocation: 4_000 }))?.deduction).toBe(4_000);
    expect(rowFigures(inputs({ designerAllocation: 9_000 }))?.deduction).toBe(6_800);
  });

  it("line 3 adds column 2(k)", () => {
    const rows = [inputs(), inputs({ cost: 2_500 }), inputs({ priorDeductions: 6_000 })].map(
      (each) => rowFigures(each)!,
    );
    expect(line3Of(rows)).toBe(6_800 + 2_500 + 5_600);
  });
});
