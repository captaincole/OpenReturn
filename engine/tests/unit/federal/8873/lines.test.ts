/*
 * Form 8873 arithmetic (lines.ts, exclusion.ts). The instructions publish no
 * example with numbers (.scratch evidence: irs-8873-inst-2025 has none), so
 * these are limit tests and the form's own lines with made-up amounts.
 */

import { describe, expect, it } from "vitest";
import { exclusionAmount, line45Of, partIVLines } from "../../../../src/federal/8873/exclusion.js";
import {
  costLines,
  partIIILines,
  partIILines,
  ratioText,
  thousandthsOf,
  timesThousandths,
  type PartIILines,
} from "../../../../src/federal/8873/lines.js";

/* A sale business: $1,000,000 of receipts with cost of goods sold in both columns. */
const sales = (): PartIILines =>
  partIILines({
    receipts: { sale: 1_000_000, saleOfFormerlyLeased: 200_000, foreignEconomicProcesses: 100_000 },
    costA: { inventoryAtBeginning: 100_000, purchases: 500_000, inventoryAtEnd: 150_000 },
    costB: { purchases: 120_000 },
    otherA: 250_000,
    otherB: 60_000,
  });

describe("Form 8873 Part II", () => {
  it("adds column (a) on line 15 and column (b) on line 16; 8 and 11 count in both", () => {
    const lines = partIILines({
      receipts: {
        sale: 100,
        saleOfFormerlyLeased: 40,
        leaseOrRental: 200,
        saleServices: 30,
        saleServicesOfFormerlyLeased: 10,
        leaseServices: 20,
        engineeringOrArchitectural: 50,
        managerial: 5,
        foreignEconomicProcesses: 25,
      },
    });
    expect(lines.line15).toBe(100 + 200 + 30 + 20 + 50 + 5);
    expect(lines.line16).toBe(40 + 200 + 10 + 20 + 25);
  });

  it("line 17: 17f adds 17a–17e, 17h is 17f less 17g; line 18 subtracts 17h in each column", () => {
    const lines = sales();
    expect(lines.costA).toMatchObject({ line17f: 600_000, line17g: 150_000, line17h: 450_000 });
    expect(lines.line18a).toBe(550_000);
    expect(lines.costB.line17h).toBe(120_000);
    expect(lines.line18b).toBe(300_000 - 120_000);
    expect(lines.line20).toBe(300_000);
    expect(lines.line21).toBe(120_000);
  });

  it("with no costs, line 17 stays blank", () => {
    expect(costLines(undefined)).toEqual({
      line17a: undefined,
      line17b: undefined,
      line17c: undefined,
      line17d: undefined,
      line17e: undefined,
      line17f: undefined,
      line17g: undefined,
      line17h: undefined,
    });
  });

  it("no column (b) amounts: lines 16, 18b, 19b and 21 are blank", () => {
    const lines = partIILines({
      receipts: { engineeringOrArchitectural: 80_000 },
      otherA: 50_000,
      otherB: 9,
    });
    expect(lines.line16).toBeUndefined();
    expect(lines.line18b).toBeUndefined();
    expect(lines.line19b).toBeUndefined();
    expect(lines.line21).toBeUndefined();
    expect(lines.line20).toBe(30_000);
  });

  it("line 20 at 0 or less stops the form: line 21 is blank", () => {
    const lines = partIILines({
      receipts: { leaseOrRental: 10_000 },
      otherA: 10_000,
      otherB: 1_000,
    });
    expect(lines.line20).toBe(0);
    expect(lines.line21).toBeUndefined();
  });

  it("rounds each stated amount to whole dollars before adding", () => {
    const lines = partIILines({ receipts: { sale: 100.5, managerial: 0.49 } });
    expect(lines.line6).toBe(101);
    expect(lines.line13).toBe(0);
    expect(lines.line15).toBe(101);
  });
});

describe("Form 8873 ratios (DECISIONS.md 8873-1)", () => {
  it("keeps exactly 3 places, rounded to the nearest", () => {
    expect(thousandthsOf(1, 3)).toBe(333);
    expect(thousandthsOf(2, 3)).toBe(667);
    expect(thousandthsOf(1, 0)).toBe(0);
    expect(ratioText(150)).toBe("0.150");
    expect(ratioText(1000)).toBe("1.000");
    expect(ratioText(7)).toBe("0.007");
  });

  it("multiplies by the printed value", () => {
    expect(timesThousandths(10_000, 333)).toBe(3_330);
  });
});

describe("Form 8873 Part III, marginal costing", () => {
  const marginal = {
    directMaterial: 300_000,
    directLabor: 100_000,
    worldwideGrossReceipts: 4_000_000,
    worldwideCostOfGoodsSold: 2_800_000,
    worldwideOtherExpenses: 600_000,
  };

  it("figures lines 22–36 from the stated lines and Part II", () => {
    const part3 = partIIILines(sales(), marginal);
    expect(part3).toMatchObject({ line22: 1_000_000, line23c: 400_000, line24: 600_000 });
    expect(part3).toMatchObject({ line26c: 3_400_000, line27: 600_000, line28: 150 });
    // Line 29: 1,000,000 × .150; line 30 the smaller of 24 and 29.
    expect(part3).toMatchObject({ line29: 150_000, line30: 150_000, line31: 22_500 });
    expect(part3).toMatchObject({ line32: 300_000, line33: 22_500 });
    // Line 34: 1.2% of line 22; line 35: 30% of line 30; line 36 the smallest of 32, 34, 35.
    expect(part3).toMatchObject({ line34: 12_000, line35: 45_000, line36: 12_000 });
  });

  it("line 27 at 0 or less stops Part III: lines 28–36 are blank", () => {
    const part3 = partIIILines(sales(), { ...marginal, worldwideOtherExpenses: 1_200_000 });
    expect(part3.line27).toBe(0);
    expect(part3.line28).toBeUndefined();
    expect(part3.line33).toBeUndefined();
    expect(part3.line36).toBeUndefined();
  });

  it("line 33 is never more than line 32, and line 36 never more than 32, 34 or 35", () => {
    const part3 = partIIILines(sales(), marginal);
    expect(part3.line33!).toBeLessThanOrEqual(part3.line32!);
    expect(part3.line36!).toBeLessThanOrEqual(
      Math.min(part3.line32!, part3.line34!, part3.line35!),
    );
  });
});

describe("Form 8873 Part IV", () => {
  it("line 45 takes the greatest method line; with no reduction line 52 is line 45", () => {
    const part4 = partIVLines(sales(), undefined, {});
    expect(part4).toMatchObject({ line37: 300_000, line38: 45_000, line39: 1_000_000 });
    expect(part4).toMatchObject({ line40: 12_000, line41: 90_000, line42: 12_000 });
    expect(part4).toMatchObject({ line43: 120_000, line44: 36_000, line45: 45_000 });
    expect(part4).toMatchObject({ line52: 45_000, leasingMethod: false });
    expect(typeof part4 === "string" ? part4 : part4.line46).toBeUndefined();
  });

  it("line 42 is 1.2% of receipts, capped at twice line 38", () => {
    const thin = partIILines({ receipts: { sale: 1_000_000 }, otherA: 980_000 });
    const part4 = partIVLines(thin, undefined, {});
    expect(part4).toMatchObject({ line38: 3_000, line40: 12_000, line41: 6_000, line42: 6_000 });
  });

  it("the leasing method: line 44 equals line 45, line 46 divides by line 43 and line 47 is column (b)", () => {
    const lease = partIILines({
      receipts: { leaseOrRental: 100_000 },
      otherA: 40_000,
      otherB: 30_000,
    });
    const part4 = partIVLines(lease, undefined, { reduction: 1_000 });
    expect(part4).toMatchObject({
      line43: 70_000,
      line44: 21_000,
      line45: 21_000,
      leasingMethod: true,
    });
    // 21,000 / 70,000 = .300; line 47 = 30,000; line 48 = 9,000.
    expect(part4).toMatchObject({ line46: 300, line47: 30_000, line48: 9_000, line49: 30_000 });
    expect(part4).toMatchObject({ line50: 1_000, line51: 29_000, line52: 20_000 });
  });

  it("line 51 at 0 or less stops: no exclusion", () => {
    const lease = partIILines({
      receipts: { leaseOrRental: 100_000 },
      otherA: 40_000,
      otherB: 30_000,
    });
    const part4 = partIVLines(lease, undefined, { reduction: 30_000 });
    expect(part4).toMatchObject({ line51: 0, line52: undefined });
    expect(exclusionAmount(typeof part4 === "string" ? undefined : part4)).toBe(0);
  });

  it("the exclusion before the reduction equals line 45 less line 50 (line 52 = 51 − 48)", () => {
    const part4 = partIVLines(sales(), undefined, { reduction: 2_500 });
    if (typeof part4 === "string") throw new Error(part4);
    expect(part4.line52).toBe(part4.line45 - 2_500);
  });

  it("the alternative computation enters the chosen line; a line not figured is a gap", () => {
    expect(line45Of({ 38: 45_000, 42: 12_000, 44: 36_000 }, 44)).toBe(36_000);
    expect(line45Of({ 38: 45_000, 42: 12_000 }, 33)).toMatch(/does not figure line 33/);
    const part4 = partIVLines(sales(), undefined, { alternativeLine: 42 });
    expect(part4).toMatchObject({ line45: 12_000, line52: 12_000 });
  });

  it("Part III lines 33 and 36 compete on line 45", () => {
    const part2 = partIILines({
      receipts: { sale: 1_000_000 },
      costA: { purchases: 900_000 },
      otherA: 50_000,
    });
    const part3 = partIIILines(part2, {
      directMaterial: 100_000,
      directLabor: 50_000,
      worldwideGrossReceipts: 2_000_000,
      worldwideCostOfGoodsSold: 1_000_000,
      worldwideOtherExpenses: 200_000,
    });
    // Line 20 = 50,000; line 38 = 7,500; line 30 = min(850,000, 400,000); line 33 = min(60,000, 50,000).
    expect(part3).toMatchObject({ line30: 400_000, line33: 50_000, line36: 12_000 });
    const part4 = partIVLines(part2, part3, {});
    expect(part4).toMatchObject({ line38: 7_500, line42: 12_000, line45: 50_000 });
  });
});
