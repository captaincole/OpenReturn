/*
 * Form 8949 columns (f), (g) and (h), and the column (g) total: each numeric
 * example of the 2025 instructions (irs-8949-inst-2025), and the limits of the
 * rules in lines.ts.
 */

import { describe, expect, it } from "vitest";
import type { TradeFactValue } from "../../../../src/facts/index.js";
import {
  columnFCode,
  columnGTotal,
  columnH,
  netProceedsOfUnreportedSale,
  rowAdjustment,
  zeroAmountAllowed,
} from "../../../../src/federal/8949/lines.js";

describe("column (d) with no statement: net proceeds (sec::part-ii::b17, b33)", () => {
  const wallet: TradeFactValue = {
    tradeId: "w-1",
    description: "BTC (Bitcoin)",
    quantity: 0.1,
    dateSold: "12/01/25",
    proceeds: 9500,
    costBasis: 4000,
    adjustmentCode: "E",
    adjustmentAmount: -50,
  };

  it("a box L sale with code E alone prints (d) 9,500 − 50 = 9,450 and no (f) or (g)", () => {
    const net = netProceedsOfUnreportedSale(wallet, "partII.boxL");
    expect(net.proceeds).toBe(9450);
    expect(net.adjustmentCode).toBeUndefined();
    expect(net.adjustmentAmount).toBeUndefined();
    expect(columnH(net.proceeds, 4000, 0)).toBe(columnH(9500, 4000, -50));
  });

  it("a box I sale too, with cents kept: 1,500 − 12.40 = 1,487.60", () => {
    const net = netProceedsOfUnreportedSale(
      { ...wallet, proceeds: 1500, adjustmentCode: "e", adjustmentAmount: -12.4 },
      "partI.boxI",
    );
    expect(net.proceeds).toBeCloseTo(1487.6, 10);
  });

  it("keeps code E on a box H or C sale: a Form 1099-DA or 1099-S may report it", () => {
    expect(netProceedsOfUnreportedSale(wallet, "partI.boxH")).toBe(wallet);
    expect(netProceedsOfUnreportedSale(wallet, "partI.boxC")).toBe(wallet);
  });

  it("keeps a stated net amount of more than one code, and a code with no amount", () => {
    const twoCodes = { ...wallet, adjustmentCode: "EL" };
    expect(netProceedsOfUnreportedSale(twoCodes, "partII.boxL")).toBe(twoCodes);
    const noAmount = { ...wallet, adjustmentAmount: undefined };
    expect(netProceedsOfUnreportedSale(noAmount, "partII.boxL")).toBe(noAmount);
  });
});

describe("column (h), the instructions' examples (sec::part-ii::b40, b41)", () => {
  it("Example 1—Gain: (d) $6,000, (e) $2,000 → $4,000", () => {
    expect(columnH(6000, 2000, 0)).toBe(4000);
  });

  it("Example 2—Loss: (d) $6,000, (e) $8,000 → ($2,000)", () => {
    expect(columnH(6000, 8000, 0)).toBe(-2000);
  });

  it("Example 3—Adjustment: (d) $6,000, (e) $2,000, (g) ($1,000) → $3,000", () => {
    expect(columnH(6000, 2000, -1000)).toBe(3000);
  });

  it("Example 4—Adjustment for incorrect basis: (d) $1,000, (e) $900, code B, (g) $800 → $900", () => {
    const adjustment = rowAdjustment("B", 800, "partI.boxA");
    expect(adjustment).toEqual({ code: "B", amount: 800 });
    expect(columnH(1000, 900, adjustment.amount ?? 0)).toBe(900);
  });

  it("Example 5—Digital asset: an exchange of a $1,000 unit for one worth $3,000 → $2,000", () => {
    expect(columnH(3000, 1000, 0)).toBe(2000);
  });

  it("Example 6—Digital asset received for services at $10,000, sold for $12,000 → $2,000", () => {
    expect(columnH(12000, 10000, 0)).toBe(2000);
  });
});

describe("column (g), the instructions' examples (sec::part-ii::b29, b30)", () => {
  it("the main home: (d) $320,000, (e) $100,000, codes EH, (g) ($220,000) → -0-", () => {
    const adjustment = rowAdjustment("HE", -(20000 + 200000), "partII.boxF");
    expect(adjustment).toEqual({ code: "EH", amount: -220000 });
    expect(columnH(320000, 100000, -220000)).toBe(0);
    // The only row of its Part II: Schedule D line 10 takes the same four amounts.
    expect(columnGTotal([adjustment.amount])).toBe(-220000);
  });

  it("more than one code: $5,000 and ($1,000) net to $4,000", () => {
    expect(rowAdjustment("BQ", 5000 - 1000, "partI.boxA")).toEqual({ code: "BQ", amount: 4000 });
  });
});

describe("code O (other adjustment vs contingent payment debt) and code D (sec::part-ii::b40, b44, b12)", () => {
  it("general code O prints its stated column (g) amount, alone or with another code (b40)", () => {
    expect(rowAdjustment("O", -300, "partI.boxA")).toEqual({ code: "O", amount: -300 });
    expect(rowAdjustment("OB", 4000, "partI.boxA")).toEqual({ code: "BO", amount: 4000 });
    expect(rowAdjustment("O", 0, "partII.boxD")).toEqual({ code: "O", amount: 0 });
  });

  it("code O with no stated amount is still a gap in column (g)", () => {
    const adjustment = rowAdjustment("O", undefined, "partI.boxA");
    expect(adjustment.code).toBe("O");
    expect(adjustment.amountGap).toContain("Code O");
  });

  it("a bond sold with $500 of accrued market discount (code D) is a gap in column (g)", () => {
    // (d) $10,000, (e) $9,000, worksheet line 5 = smaller of $1,000 and $500.
    const adjustment = rowAdjustment("D", -500, "partII.boxD");
    expect(adjustment.code).toBe("D");
    expect(adjustment.amount).toBe(-500);
    expect(adjustment.amountGap).toContain("interest income");
    expect(rowAdjustment("DW", 200, "partII.boxD").amountGap).toContain("Code D");
    expect(rowAdjustment("DO", -500, "partII.boxD").amountGap).toContain("Code D");
  });

  it("a contingent payment debt instrument (code O with contingentPaymentDebt) is a gap", () => {
    expect(
      rowAdjustment("O", -300, "partI.boxA", { contingentPaymentDebt: true }).amountGap,
    ).toContain("Code O");
    expect(
      rowAdjustment("BO", 4000, "partI.boxA", { contingentPaymentDebt: true }).amountGap,
    ).toContain("Code O");
    expect(rowAdjustment("O", 0, "partI.boxA", { contingentPaymentDebt: true })).toEqual({
      code: "O",
      amount: 0,
    });
  });

  it("code D with -0- (market discount included in income each year) prints -0-", () => {
    expect(rowAdjustment("D", 0, "partII.boxD")).toEqual({ code: "D", amount: 0 });
  });
});

describe("column (f) codes (sec::part-ii::b28, b29)", () => {
  it("prints the codes in alphabetical order with no space or comma", () => {
    expect(columnFCode("QOB")).toEqual({ code: "BOQ" });
    expect(columnFCode("w, e")).toEqual({ code: "EW" });
    expect(columnFCode("WW")).toEqual({ code: "W" });
  });

  it("a letter that is not a code of the table is a gap", () => {
    const parsed = columnFCode("WA");
    expect("gap" in parsed && parsed.gap).toContain("A");
  });
});

describe("rowAdjustment", () => {
  it("no code and no amount: both columns blank (b40)", () => {
    expect(rowAdjustment(undefined, undefined, "partI.boxA")).toEqual({});
    expect(rowAdjustment("", 0, "partI.boxA")).toEqual({});
  });

  it("an amount with no code prints the amount and makes column (f) a gap", () => {
    const adjustment = rowAdjustment(undefined, 450, "partI.boxA");
    expect(adjustment.amount).toBe(450);
    expect(adjustment.codeGap).toContain("no column (f) code");
  });

  it("codes C, M, T and W with no amount hold -0-", () => {
    for (const code of ["C", "M", "T", "W", "CT"]) {
      expect(rowAdjustment(code, undefined, "partII.boxD")).toEqual({ code, amount: 0 });
    }
  });

  it("code B holds -0- only with box B, E, H or K (b31)", () => {
    expect(zeroAmountAllowed("B", "partI.boxB")).toBe(true);
    expect(zeroAmountAllowed("B", "partII.boxK")).toBe(true);
    expect(zeroAmountAllowed("B", "partI.boxA")).toBe(false);
    expect(zeroAmountAllowed("B", "partII.boxJ")).toBe(false);
    expect(rowAdjustment("B", undefined, "partII.boxE")).toEqual({ code: "B", amount: 0 });
    expect(rowAdjustment("B", undefined, "partII.boxD").amountGap).toContain("Code B");
  });

  it("a code that needs an amount and states none is a gap in column (g)", () => {
    for (const code of ["H", "Q", "Z", "D", "BW"]) {
      const adjustment = rowAdjustment(code, undefined, "partII.boxD");
      expect(adjustment.code).toBe(code);
      expect(adjustment.amountGap).toBeDefined();
    }
  });

  it("an unknown code makes both columns gaps", () => {
    const adjustment = rowAdjustment("K", 100, "partI.boxA");
    expect(adjustment.codeGap).toBeDefined();
    expect(adjustment.amountGap).toBe(adjustment.codeGap);
  });

  it("a stated 0 with a code prints -0-", () => {
    expect(rowAdjustment("W", 0, "partI.boxA")).toEqual({ code: "W", amount: 0 });
  });
});

describe("columnGTotal (line 2)", () => {
  it("keeps the cents and rounds once (sec::rounding-off-to-whole-dollars::b01)", () => {
    expect(columnGTotal([800, -35.2])).toBe(765);
    expect(columnGTotal([0.3, 0.3])).toBe(1);
    expect(columnGTotal([-1.49])).toBe(-1);
    expect(columnGTotal([-1.5])).toBe(-2);
  });

  it("is 0 with no amount", () => {
    expect(columnGTotal([])).toBe(0);
    expect(columnGTotal([undefined, undefined])).toBe(0);
  });

  it("equals the sum of the rows when every row is whole dollars", () => {
    const rows = [800, -2000, 260, 0];
    expect(columnGTotal(rows)).toBe(rows[0] + rows[1] + rows[2] + rows[3]);
  });
});
