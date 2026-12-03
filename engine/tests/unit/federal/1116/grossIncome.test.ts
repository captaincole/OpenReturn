/*
 * Line 3e, gross income from all sources (law audit 1116-F12): "total capital
 * and ordinary gains (before subtracting any losses)"
 * (irs-1116-inst-2025::sec::lines-3d-and-3e::b01). A Schedule D line nets its
 * own sales, so each sale on Form 8949 counts when it is a gain.
 */

import { describe, expect, it } from "vitest";
import type { Form1116FilingInfo } from "../../../../src/federal/1116/filingInfo.js";
import { grossIncomeAllSources } from "../../../../src/federal/1116/returnAmounts.js";
import type { Form8949Copy } from "../../../../src/federal/8949/copyPlan.js";

const sale = (proceeds: number, basis: number, adjustment?: number) => ({
  trade: {
    tradeId: `sale-${proceeds}-${basis}`,
    description: "Shares",
    dateAcquired: "01/02/2020",
    dateSold: "06/02/2025",
    proceeds,
    costBasis: basis,
  },
  box: "partII.boxD" as const,
  basis,
  ...(adjustment !== undefined && { adjustment: { code: "W", amount: adjustment } }),
});

/* Two sales on line 8b: a $30,000 gain and a $30,000 loss; the line nets to 0. */
const copies = [
  { partII: { box: "partII.boxD", rows: [sale(50000, 20000), sale(10000, 40000)] } },
] as unknown as Form8949Copy[];

const info = {
  filingStatus: "single",
  mustFile: { "schedule-d": { value: true } },
  form8949Copies: copies,
} as unknown as Form1116FilingInfo;

/* Wages of $200,000 and $5,000 of foreign dividends. */
const form = {
  "form-1040.line.1z": 200000,
  "form-1040.line.3b": 5000,
  "schedule-d.0.line.8b_gain_loss": 0,
};

describe("line 3e: each sale's gain, before the losses", () => {
  it("the instructions' rule: $30,000 of gains counts though line 8b is 0", () => {
    expect(grossIncomeAllSources(form, info)).toBe(235000);
  });

  it("a wash sale's column (g) amount is part of the sale's gain", () => {
    const washed = [
      { partII: { box: "partII.boxD", rows: [sale(10000, 12000, 3000), sale(5000, 9000)] } },
    ] as unknown as Form8949Copy[];
    const run = grossIncomeAllSources({ ...form, "schedule-d.0.line.8b_gain_loss": -3000 }, {
      ...info,
      form8949Copies: washed,
    } as unknown as Form1116FilingInfo);
    // 10,000 − 12,000 + 3,000 = 1,000 gain; the other sale is a loss.
    expect(run).toBe(206000);
  });

  it("other Schedule D lines still count when above 0 (line 13)", () => {
    const run = grossIncomeAllSources(
      { ...form, "schedule-d.0.line.13_capital_gain_distributions": 700 },
      info,
    );
    expect(run).toBe(235700);
  });
});
