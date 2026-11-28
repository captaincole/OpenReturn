/*
 * FTB 4197 arithmetic: the published Worksheet I example, the row order of the
 * chart, column (b) in California amounts, the credits rule and Part II
 * column (c).
 */

import { describe, expect, it } from "vitest";
import {
  BASIS_OR_AT_RISK_GAP,
  californiaScheduleCDeductions,
  cannabisDeductionsTotal,
  CREDITS_USED_GAP,
  creditsClaimedUsed,
  exclusionRows,
  form4197CopyCount,
  isGap4197,
  itemOnCopy,
  partIIDeductionsClaimed,
  partIRows,
  PASSIVE_WORKSHEET_GAP,
  statedDollars,
  worksheetI,
} from "../../../../../src/state/ca/4197/lines.js";

describe("Worksheet I", () => {
  it("matches the published example (ca-4197-inst-2025::sec::worksheet-i::b01, ::b02)", () => {
    const sheet = worksheetI({
      grossReceipts: 1000,
      costOfGoodsSold: 100,
      totalExpenses: 1500,
      allowedPassiveLoss: 0,
    });
    expect(sheet.line1).toBe(1000);
    expect(sheet.line2).toBe(100);
    expect(sheet.line3).toBe(900);
    expect(sheet.line4).toBe(1500);
    expect(sheet.line5).toBe(600);
    // "The expenses amount that reduced your gross income to zero is $900."
    expect(sheet.line6).toBe(900);
  });

  it("line 8 adds line 6 and line 7", () => {
    const sheet = worksheetI({
      grossReceipts: 1000,
      costOfGoodsSold: 100,
      totalExpenses: 1500,
      allowedPassiveLoss: 250,
    });
    expect(sheet.line8).toBe(sheet.line6 + sheet.line7);
    expect(sheet.line8).toBe(1150);
  });

  it("with no loss, line 5 is 0 and line 6 is every expense", () => {
    const sheet = worksheetI({
      grossReceipts: 2000,
      costOfGoodsSold: 500,
      totalExpenses: 1500,
      allowedPassiveLoss: 0,
    });
    expect(sheet.line5).toBe(0);
    expect(sheet.line6).toBe(1500);
  });

  it("a gross loss (COGS above receipts) leaves no expense that reduced income to 0", () => {
    const sheet = worksheetI({
      grossReceipts: 100,
      costOfGoodsSold: 300,
      totalExpenses: 400,
      allowedPassiveLoss: 0,
    });
    expect(sheet.line3).toBe(-200);
    expect(sheet.line6).toBe(0);
    expect(sheet.line5).toBe(600);
  });

  it("line 6 is never more than line 4 or line 3", () => {
    for (const expenses of [0, 899, 900, 901, 5000]) {
      const sheet = worksheetI({
        grossReceipts: 1000,
        costOfGoodsSold: 100,
        totalExpenses: expenses,
        allowedPassiveLoss: 0,
      });
      expect(sheet.line6).toBeLessThanOrEqual(sheet.line4);
      expect(sheet.line6).toBeLessThanOrEqual(sheet.line3);
      expect(sheet.line5 === 0 || sheet.line6 === sheet.line3).toBe(true);
    }
  });
});

describe("Part I rows", () => {
  it("put CBIS first, then the exclusions in the chart's order, one row per code", () => {
    const exclusions = exclusionRows([
      { code: "WMP", amount: 300 },
      { code: "TWWE", amount: 1000 },
      { code: "TWWE", amount: 500.4 },
      { code: "ARPSLF", amount: 2000 },
    ]);
    const rows = partIRows(
      { deductions: 10, creditsGenerated: 0, creditsClaimedUsed: 0 },
      exclusions,
    );
    expect(rows.map((row) => row.code)).toEqual(["CBIS", "TWWE", "ARPSLF", "WMP"]);
    expect(rows[1]?.exclusion).toBe(1500);
  });

  it("leave out a code whose items total 0", () => {
    expect(exclusionRows([{ code: "KWE", amount: 0 }])).toEqual([]);
  });

  it("have no CBIS row without a cannabis activity", () => {
    expect(partIRows(undefined, exclusionRows([{ code: "EFAG", amount: 10 }]))).toEqual([
      { code: "EFAG", exclusion: 10 },
    ]);
  });
});

describe("column (b) in California amounts", () => {
  it("is line 28 plus line 30 with no California difference", () => {
    expect(californiaScheduleCDeductions(78000, 1500, { subtraction: 0, addition: 0 })).toBe(79500);
  });

  it("adds a California subtraction and takes off an addition (FTB 3885A)", () => {
    expect(californiaScheduleCDeductions(10000, undefined, { subtraction: 400, addition: 0 })).toBe(
      10400,
    );
    expect(californiaScheduleCDeductions(10000, undefined, { subtraction: 0, addition: 700 })).toBe(
      9300,
    );
  });

  it("is never below 0", () => {
    expect(
      californiaScheduleCDeductions(undefined, undefined, { subtraction: 0, addition: 5 }),
    ).toBe(0);
  });

  it("adds every business, and is blank when no deduction applies", () => {
    expect(cannabisDeductionsTotal([1000, 2500])).toBe(3500);
    expect(cannabisDeductionsTotal([0, 0])).toBeUndefined();
  });

  it("waits with one business and carries a gap of another", () => {
    expect(cannabisDeductionsTotal([1000, undefined])).toBeUndefined();
    expect(isGap4197(cannabisDeductionsTotal([undefined, { gap: "x" }]))).toBe(true);
  });
});

describe("credits claimed or used", () => {
  it("is 0 with no credit", () => {
    expect(creditsClaimedUsed(0, 0)).toBe(0);
  });

  it("is a gap with a credit generated, received or used", () => {
    expect(creditsClaimedUsed(500, 0)).toEqual({ gap: CREDITS_USED_GAP });
    expect(creditsClaimedUsed(0, 200)).toEqual({ gap: CREDITS_USED_GAP });
  });
});

describe("Part II column (c)", () => {
  it("is column (b) with no suspended loss", () => {
    expect(partIIDeductionsClaimed(41000, undefined)).toBe(41000);
  });

  it("is a gap for a passive loss (Worksheet I line 7 is FTB 3801's)", () => {
    expect(partIIDeductionsClaimed(41000, "passive")).toEqual({ gap: PASSIVE_WORKSHEET_GAP });
  });

  it("is a gap for a loss limited by basis or at risk", () => {
    expect(partIIDeductionsClaimed(41000, "basis_or_at_risk")).toEqual({
      gap: BASIS_OR_AT_RISK_GAP,
    });
  });
});

describe("stated amounts", () => {
  it("round to whole dollars and never print below 0", () => {
    expect(statedDollars(1234.5)).toBe(1235);
    expect(statedDollars(-10)).toBe(0);
    expect(statedDollars(undefined)).toBe(0);
  });
});

describe("copies", () => {
  it("one form holds five items in each part; a sixth in either part needs another", () => {
    const items = (count: number) => Array.from({ length: count }, (_, index) => index);
    expect(form4197CopyCount(undefined, undefined)).toBe(1);
    expect(form4197CopyCount(items(5), items(5))).toBe(1);
    expect(form4197CopyCount(items(6), items(2))).toBe(2);
    expect(form4197CopyCount(items(1), items(11))).toBe(3);
  });

  it("copy n prints the items 5n to 5n + 4", () => {
    expect(itemOnCopy(0, 1)).toBe(0);
    expect(itemOnCopy(1, 1)).toBe(5);
    expect(itemOnCopy(1, 5)).toBe(9);
  });
});
