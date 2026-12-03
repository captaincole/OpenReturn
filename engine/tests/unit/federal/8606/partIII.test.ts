/* Source: 2025 Instructions for Form 8606, Part III. */

import { describe, expect, it } from "vitest";
import type { RetirementDistributionFactValue } from "../../../../src/facts/index.js";
import {
  line16Of,
  line20Of,
  line25cWorksheet,
  partIIIFigures,
} from "../../../../src/federal/8606/partIII.js";

const codeJ = (box1: number): RetirementDistributionFactValue => ({
  payerName: "Bank",
  box1,
  box7: "J",
  box7IraSepSimple: false,
});
const codeT = (box1: number): RetirementDistributionFactValue => ({ ...codeJ(box1), box7: "T" });

describe("Form 8606 Part III", () => {
  it("is not taxable within the contribution basis (line 23 is 0)", () => {
    const figures = partIIIFigures([codeJ(4001)], { contributionBasis: 5000 });
    expect(figures.line23).toBe(0);
    expect(figures.line25c).toBe(0);
  });
  it("takes the excess over both bases", () => {
    const figures = partIIIFigures([codeJ(9000)], {
      contributionBasis: 5000,
      conversionAndRolloverBasis: 1000,
    });
    expect(figures.line23).toBe(4000);
    expect(figures.line25c).toBe(3000);
  });
  it("adds this year's line 16 to the stated conversion basis on line 24 (line-24::b01)", () => {
    const roth = { contributionBasis: 4500, conversionAndRolloverBasis: 6000 };
    const figures = partIIIFigures([codeT(15000)], roth, undefined, 7050);
    expect([figures.line23, figures.line24, figures.line25a]).toEqual([10500, 13050, 0]);
    // Without the 2025 conversion, $4,500 is taxable.
    expect(partIIIFigures([codeT(15000)], roth).line25c).toBe(4500);
  });
  it("leaves line 24 waiting while the stated basis is missing, with a conversion", () => {
    const figures = partIIIFigures([codeT(9000)], { contributionBasis: 5000 }, undefined, 7050);
    expect([figures.line23, figures.line24, figures.line25c]).toEqual([4000, undefined, undefined]);
  });
  it("takes line 16 from the converted amount, rounded", () => {
    expect(line16Of({ convertedToRoth: 7050.4 })).toBe(7050);
    expect(line16Of(undefined)).toBe(0);
  });
  it("limits line 20 to $10,000", () => {
    const answers = { firstTimeHomebuyerExpenses: 15000, contributionFor2020OrEarlier: true };
    expect(partIIIFigures([codeJ(20000)], answers).line20).toBe(10000);
  });
  it("limits line 20 to $10,000 less the earlier homebuyer distributions (line-20::b01)", () => {
    expect(line20Of(10000, 4000)).toBe(6000);
    expect(line20Of(3000, 4000)).toBe(3000);
    expect(line20Of(5000, 12000)).toBe(0);
  });
  it("adds line 5 of an earlier Line 25c Worksheet to line 22 (line-22::b01)", () => {
    const figures = partIIIFigures([codeJ(4000)], {
      contributionBasis: 3000,
      earlierWorksheetBasis: 1500,
    });
    expect([figures.line22, figures.line23]).toEqual([4500, 0]);
  });
});

/* irs-8606-inst-2025::sec::2025-line-25c-worksheet::b02–b05 and 2025-line-25c-worksheet-2::b04–b06. */
describe("2025 Line 25c Worksheet", () => {
  it("Example 1: $3,000 of a $5,000 adoption distribution repaid; line 25c is $7,000", () => {
    expect(line25cWorksheet(12500, 10000, 0, 3000)).toEqual({
      line1: 12500,
      line2: 10000,
      line3: 3000,
      line4: 7000,
      line5: undefined,
    });
  });
  it("Example 2: all $5,000 repaid; line 25c is $5,000", () => {
    expect(line25cWorksheet(12500, 10000, 0, 5000)?.line4).toBe(5000);
  });
  it("Example 3: a $3,000 repayment in 2026 (an amended return); line 25c is $7,000", () => {
    expect(line25cWorksheet(12500, 10000, 0, 3000)?.line4).toBe(7000);
  });
  it("Example 4: $12,500 repaid against line 25a of $8,000; line 25c is 0, line 5 is $4,500", () => {
    const sheet = line25cWorksheet(12500, 8000, 0, 12500);
    expect([sheet?.line4, sheet?.line5]).toEqual([0, 4500]);
  });
  it("is not completed without a repayment", () => {
    expect(line25cWorksheet(12500, 10000, 0, 0)).toBeUndefined();
  });
  it("Part III line 25c takes the worksheet's line 4", () => {
    const figures = partIIIFigures([codeJ(12500)], {
      contributionBasis: 2500,
      conversionAndRolloverBasis: 0,
      repaymentsOfRepayableDistributions: 3000,
    });
    expect([figures.line25a, figures.line25c]).toEqual([10000, 7000]);
  });
  it("subtracts line 25b before the repayment", () => {
    const figures = partIIIFigures(
      [codeJ(12500)],
      {
        contributionBasis: 2500,
        conversionAndRolloverBasis: 0,
        repaymentsOfRepayableDistributions: 3000,
      },
      6250,
    );
    // Line 25b: 10,000 × 6,250 / 12,500 = 5,000; the worksheet: 10,000 − 5,000 − 3,000.
    expect([figures.line25b, figures.line25c]).toEqual([5000, 2000]);
  });
});
