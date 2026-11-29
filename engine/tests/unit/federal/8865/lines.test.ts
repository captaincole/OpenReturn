/*
 * Form 8865 arithmetic: Schedule B, Schedule K, item H11, Schedules L, M-1,
 * M-2 and N, and the translation. No published example on Form 8865 carries
 * amounts, so these are the face's own lines (irs-8865-face-2025) and limit
 * tests: each total equals its parts, each threshold edge.
 */

import { describe, expect, it } from "vitest";
import { balanceSheetColumns } from "../../../../src/federal/8865/balanceSheet.js";
import {
  differenceOrBlank,
  isSmallPartnership,
  scheduleBLines,
  scheduleKLines,
  totalReceipts,
} from "../../../../src/federal/8865/lines.js";
import {
  itemizedAfterDollarBox,
  itemizedRows,
  scheduleM1Lines,
  scheduleM2Lines,
} from "../../../../src/federal/8865/reconciliation.js";
import { scheduleNColumn, scheduleNLines } from "../../../../src/federal/8865/transactions.js";
import {
  inDollars,
  printedRateOf,
  translationFor,
} from "../../../../src/federal/8865/translate.js";
import type { UnitsPerDollar } from "../../../../src/money.js";

describe("Schedule B (face-page-3::b01, ::b02)", () => {
  const lines = scheduleBLines({
    "1a": 1000,
    "1b": 100,
    "2": 300,
    "4": 50,
    "5": -20,
    "6": 10,
    "7": 5,
    "9": 100,
    "10": 40,
    "16a": 60,
    "16b": 15,
    "20": 25,
  });

  it("1c, 3 and 8 combine the income lines", () => {
    expect([lines["1c"], lines["3"], lines["8"]]).toEqual([900, 600, 645]);
  });

  it("16c, 21 and 22: depreciation less what is reported elsewhere, then the totals", () => {
    expect([lines["16c"], lines["21"], lines["22"]]).toEqual([45, 210, 435]);
  });

  it("a partnership with no amounts prints every line blank", () => {
    expect(Object.values(scheduleBLines({})).every((value) => value === undefined)).toBe(true);
  });

  it("each stated amount rounds to the dollar before the totals add it", () => {
    const rounded = scheduleBLines({ "1a": 100.5, "1b": 0.49 });
    expect([rounded["1a"], rounded["1b"], rounded["1c"]]).toEqual([101, 0, 101]);
  });

  it("a loss on line 22 when deductions are larger", () => {
    expect(scheduleBLines({ "1a": 100, "9": 250 })["22"]).toBe(-150);
  });
});

describe("Schedule K (face-page-3::b02, ::b03)", () => {
  it("line 1 is Schedule B line 22; 3c is 3a less 3b; 4c is 4a plus 4b", () => {
    const lines = scheduleKLines({ "3a": 800, "3b": 300, "4a": 600, "4b": 50 }, {}, 435);
    expect([lines.amounts["1"], lines.amounts["3c"], lines.amounts["4c"]]).toEqual([435, 500, 650]);
  });

  it("a typed line keeps its type and rounds its amount", () => {
    const lines = scheduleKLines({}, { "11": { type: "Other", amount: 12.5 } }, undefined);
    expect(lines.typed["11"]).toEqual({ type: "Other", amount: 13 });
  });
});

describe("item H11: total receipts and total assets (item-h11::b01)", () => {
  const scheduleK = (amounts: Record<string, number>) => scheduleKLines(amounts, {}, undefined);

  it("adds gross receipts, other income, Schedule K income and gains, and Form 8825 receipts", () => {
    const scheduleB = scheduleBLines({ "1a": 1000, "4": 10, "7": 5 });
    const receipts = totalReceipts(
      scheduleB,
      scheduleK({ "3a": 20, "5": 1, "6a": 2, "7": 3, "8": 4, "9a": 5, "10": 6 }),
      30,
    );
    expect(receipts).toBe(1000 + 10 + 5 + 20 + 1 + 2 + 3 + 4 + 5 + 6 + 30);
  });

  it("a loss on a line adds nothing (QUESTIONS.md)", () => {
    const scheduleB = scheduleBLines({ "1a": 1000, "4": -500 });
    expect(totalReceipts(scheduleB, scheduleK({ "8": -300, "9a": -10 }), -40)).toBe(1000);
  });

  it("receipts of $249,999 and assets of $999,999 are small; either edge reached is not", () => {
    expect(isSmallPartnership(249999, 999999)).toBe(true);
    expect(isSmallPartnership(250000, 999999)).toBe(false);
    expect(isSmallPartnership(249999, 1000000)).toBe(false);
  });

  it("no balance sheet leaves the answer unknown under $250,000 of receipts, and 'No' above", () => {
    expect(isSmallPartnership(180000, undefined)).toBeUndefined();
    expect(isSmallPartnership(250000, undefined)).toBe(false);
  });
});

describe("Schedule L (face-page-4::b02, face-page-5::b01)", () => {
  const columns = balanceSheetColumns({
    "1": 100,
    "2a": 500,
    "2b": 20,
    "9a": 1000,
    "9b": 400,
    "10a": 50,
    "10b": 10,
    "12a": 80,
    "12b": 30,
    "13": 5,
    "15": 200,
    "19b": 300,
    "21": 775,
  });

  it("each net is the gross less the amount taken off", () => {
    expect([columns.net["2b"], columns.net["9b"], columns.net["10b"], columns.net["12b"]]).toEqual([
      480, 600, 40, 50,
    ]);
    expect([columns.gross["2a"], columns.gross["2b"]]).toEqual([500, 20]);
  });

  it("line 14 adds the assets and line 22 the liabilities and capital", () => {
    expect([columns.net["14"], columns.net["22"]]).toEqual([1275, 1275]);
  });
});

describe("Schedules M-1 and M-2 (face-page-5::b01, ::b02)", () => {
  const m1 = scheduleM1Lines(1000, {
    incomeNotOnBooks: [{ description: "A", amount: 10 }],
    guaranteedPayments: 200,
    bookDepreciation: 30,
    travelAndEntertainment: 20,
    otherBookExpenses: [{ description: "Fines", amount: 5 }],
    taxExemptInterest: 15,
    otherBookIncome: [{ description: "B", amount: 25 }],
    taxDepreciation: 40,
    otherReturnDeductions: [{ description: "C", amount: 7 }],
  });

  it("line 5 adds lines 1 to 4; line 8 adds 6 and 7; line 9 is 5 less 8", () => {
    expect([m1.line4, m1.line5, m1.line6, m1.line7, m1.line8, m1.line9]).toEqual([
      55, 1265, 40, 47, 87, 1178,
    ]);
  });

  it("M-2: line 5 adds 1 to 4; line 8 adds 6 and 7; line 9 is 5 less 8", () => {
    const m2 = scheduleM2Lines(1000, {
      beginning: 5000,
      contributedCash: 100,
      contributedProperty: 200,
      otherIncreases: [{ description: "Up", amount: 50 }],
      distributedCash: 400,
      distributedProperty: 60,
      otherDecreases: [{ description: "Down", amount: 30 }],
    });
    expect([m2.line3, m2.line5, m2.line8, m2.line9]).toEqual([1000, 6350, 490, 5860]);
  });

  it("itemized rows: '<description> <amount>', the last row takes the rest", () => {
    const items = [
      { description: "One", amount: 1000 },
      { description: "Two", amount: 2000 },
      { description: "Three", amount: 3000 },
    ];
    expect(itemizedRows(items, 2)).toEqual({
      total: 6000,
      rows: ["One 1,000", "Two 2,000; Three 3,000"],
    });
  });

  it("after a '$' box: the first amount in the box, its description in the first row", () => {
    const items = [
      { description: "One", amount: 1000 },
      { description: "Two", amount: 2000 },
    ];
    expect(itemizedAfterDollarBox(items, 3)).toEqual({
      total: 3000,
      firstAmount: 1000,
      rows: ["One", "Two 2,000"],
    });
    expect(itemizedAfterDollarBox(undefined, 3)).toEqual({
      total: undefined,
      firstAmount: undefined,
      rows: [],
    });
  });
});

describe("Schedule N (face-page-6::b01, ::b02)", () => {
  it("line 9 adds lines 1 to 8 and line 19 adds lines 10 to 18; 20 and 21 stand alone", () => {
    const column = scheduleNColumn({ "1": 10, "8": 5, "10": 7, "18": 3, "20": 100, "21": 50 });
    expect([column["9"], column["19"], column["20"], column["21"]]).toEqual([15, 10, 100, 50]);
  });

  it("column (d) is blank for a Category 2 filer (schedule-n-transactions-between::b01)", () => {
    const lines = scheduleNLines({ "16": { a: 10, d: 20 } }, undefined, false);
    expect([lines.a["16"], lines.d["16"]]).toEqual([10, undefined]);
  });
});

describe("the translation (decision 8865-1)", () => {
  it("G8b prints units for one dollar, rounded to at least four places (item-g8b-exchange-rate::b01)", () => {
    expect(printedRateOf(0.886 as UnitsPerDollar)).toBe("0.8860");
    expect(printedRateOf(149.632 as UnitsPerDollar)).toBe("149.6320");
    expect(printedRateOf(1.39812 as UnitsPerDollar)).toBe("1.3981");
  });

  it("a euro partnership on the calendar year takes the IRS yearly average", () => {
    const translation = translationFor("EUR", undefined, 2025);
    expect(translation).toMatchObject({ ok: true, printedRate: "0.8860" });
    expect(inDollars(886, translation.ok ? translation.rate : undefined)).toBe(1000);
  });

  it("a U.S. dollar partnership needs no rate", () => {
    expect(translationFor("USD", undefined, 2025)).toEqual({ ok: true });
    expect(inDollars(1234.56, undefined)).toBe(1234.56);
  });

  it("a fiscal year or an unsupported currency is a gap", () => {
    const fiscal = translationFor("EUR", { begins: "07/01/2024", ends: "06/30/2025" }, 2025);
    expect(fiscal.ok).toBe(false);
    expect(translationFor("MYR", undefined, 2025).ok).toBe(false);
  });
});

describe("differenceOrBlank", () => {
  it("is blank only when both sides are blank", () => {
    expect(differenceOrBlank(undefined, undefined)).toBeUndefined();
    expect(differenceOrBlank(undefined, 5)).toBe(-5);
    expect(differenceOrBlank(10, undefined)).toBe(10);
  });
});
