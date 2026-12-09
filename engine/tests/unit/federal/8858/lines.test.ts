/*
 * Form 8858's arithmetic and translations: the instructions' two published
 * examples with numbers, and limit tests that need no source.
 */

import { describe, expect, it } from "vitest";
import type { AccountingPeriod, IncomeStatementAmounts } from "../../../../src/facts/index.js";
import {
  balanceSheetLines,
  earningsLines,
  incomeStatementLines,
  taxTotals,
} from "../../../../src/federal/8858/lines.js";
import { scheduleJFigures } from "../../../../src/federal/8858/schedules.js";
import {
  averageRate,
  spotRate,
  translated,
  withPlaces,
} from "../../../../src/federal/8858/translation.js";
import type { UnitsPerDollar } from "../../../../src/money.js";

const YEAR_2025: AccountingPeriod = { begin: "2025-01-01", end: "2025-12-31" };
const rate = (value: number) => value as UnitsPerDollar;

describe("Reporting Exchange Rates example (irs-8858-inst-2025::sec::other-reporting-requirements::b01, b02)", () => {
  it("divides 30,255,400 yen by 105.7846 for Schedule H line 7, and prints 105.7846 on line 8", () => {
    expect(translated(30255400, rate(105.7846))).toBe(286009);
    expect(withPlaces("105.7846", 4)).toBe("105.7846");
  });
});

describe("Schedule J example (irs-8858-inst-2025::sec::line-1-2::b01, line-2-2::b01)", () => {
  it("10u at 1.0000 is $10 and 20v at 0.6666 is $30, both general category", () => {
    const aa = translated(10, rate(1));
    const bb = translated(20, rate(0.6666));
    expect([aa, bb]).toEqual([10, 30]);
    // The filled-in example: "Totals 40 40" in columns (e) and (h).
    const totals = taxTotals([
      { dollars: aa, category: "general" },
      { dollars: bb, category: "general" },
    ]);
    expect(totals).toEqual({ dollars: 40, general: 40 });
  });

  it("the amended 2023 Form 8858 row: 18u at 0.6000 is $30", () => {
    expect(translated(18, rate(0.6))).toBe(30);
  });
});

describe("Schedule C totals (irs-8858-face-2025::sec::face-page-2::b01)", () => {
  const amounts: IncomeStatementAmounts = {
    grossReceipts: 1000,
    costOfGoodsSold: 400,
    dividends: 10,
    interest: 20,
    rentsRoyaltiesLicenseFees: 30,
    services: 40,
    currencyGainLoss: -5,
    otherIncome: 5,
    deductions: 300,
    incomeTaxExpense: 50,
    otherAdjustments: -10,
  };

  it("line 3 is line 1 less line 2, line 10 adds lines 3 to 9, line 14 is 10 − 11 − 12 + 13", () => {
    const lines = incomeStatementLines(amounts);
    expect(lines.line3).toBe(600);
    expect(lines.line10).toBe(600 + 10 + 20 + 30 + 40 - 5 + 5);
    expect(lines.line14).toBe((lines.line10 ?? 0) - 300 - 50 - 10);
  });

  it("a cost of goods sold above the receipts gives a negative gross profit", () => {
    expect(incomeStatementLines({ grossReceipts: 100, costOfGoodsSold: 250 }).line3).toBe(-150);
  });

  it("every line is blank with no amounts", () => {
    expect(Object.values(incomeStatementLines({})).every((line) => line === undefined)).toBe(true);
  });

  it("rounds each input line to the nearest unit before the totals", () => {
    const lines = incomeStatementLines({ grossReceipts: 100.5, costOfGoodsSold: 40.49 });
    expect([lines.line1, lines.line2, lines.line3]).toEqual([101, 40, 61]);
  });
});

describe("Schedule F (face-page-2::b02)", () => {
  it("line 3 adds lines 1 and 2, owner's equity is assets less liabilities, line 6 equals line 3", () => {
    const lines = balanceSheetLines({ currentAssets: 700, otherAssets: 300, liabilities: 1200 });
    expect(lines).toEqual({
      line1: 700,
      line2: 300,
      line3: 1000,
      line4: 1200,
      line5: -200,
      line6: 1000,
    });
  });
});

describe("Schedule H (face-page-4::b01; irs-8858-inst-2025::sec::lines-2-and-3::b01, b02)", () => {
  it("line 4 is line 1 plus line 2 minus line 3; line 6 adds the DASTM line 5", () => {
    const lines = earningsLines(
      5000,
      [
        { description: "tax", amount: 700, kind: "net_addition" },
        { description: "depreciation", amount: 200.4, kind: "net_addition" },
        { description: "reserve", amount: 300, kind: "net_subtraction" },
      ],
      -100,
    );
    expect(lines).toEqual({
      line1: 5000,
      line2: 900,
      line3: 300,
      line4: 5600,
      line5: -100,
      line6: 5500,
    });
  });

  it("lines 2, 3 and 5 stay blank with no items and no DASTM; line 6 is line 4", () => {
    const lines = earningsLines(-2500, [], undefined);
    expect(lines).toEqual({ line1: -2500, line4: -2500, line6: -2500 });
  });
});

describe("rates (irs-8858-inst-2025::sec::other-reporting-requirements::b01; 26 CFR 1.989(b)-1)", () => {
  it("the 2025 H.10 business-day simple average for the krone, printed to four places", () => {
    const found = averageRate("NOK", YEAR_2025);
    expect(found).toMatchObject({ ok: true, rate: 10.3852, printed: "10.3852" });
  });

  it("EUR inverts each day's H.10 rate before averaging to four places", () => {
    const found = averageRate("EUR", YEAR_2025);
    expect(found).toMatchObject({ ok: true, rate: 0.8862, printed: "0.8862" });
  });

  it("the dollar is 1.0000", () => {
    expect(averageRate("USD", YEAR_2025)).toMatchObject({ ok: true, rate: 1, printed: "1.0000" });
  });

  it("a fiscal-year period covered by H.10 averages its own business days", () => {
    const found = averageRate("EUR", { begin: "2024-07-01", end: "2025-06-30" });
    expect(found).toMatchObject({ ok: true, rate: 0.9197, printed: "0.9197" });
  });

  it("a period beyond H.10 coverage or with reversed dates has no average rate", () => {
    expect(averageRate("EUR", { begin: "2026-01-01", end: "2026-12-31" }).ok).toBe(false);
    expect(averageRate("EUR", { begin: "2025-12-31", end: "2025-01-01" }).ok).toBe(false);
  });

  it("a currency outside the engine's list has no rate", () => {
    expect(averageRate("ISK", YEAR_2025).ok).toBe(false);
  });

  it("a day's H.10 rate printed as dollars for one euro is turned around to six places", () => {
    const found = spotRate("EUR", "2025-06-16");
    expect(found.ok).toBe(true);
    if (!found.ok) return;
    const [, places = ""] = found.printed.split(".");
    expect(places.length).toBe(6);
    expect(found.rate).toBeLessThan(1);
  });
});

describe("Schedule J rows (schedule-j-income-taxes-paid-or::b02, b03)", () => {
  const tax = {
    country: "NO",
    foreignTaxYearEnd: "2025-12-31",
    currency: "NOK",
    amount: 103852,
    category: "foreign_branch" as const,
  };

  it("column (e) is column (c) at the average rate, in its category's column total", () => {
    const figures = scheduleJFigures(
      [tax, { ...tax, amount: 5193, category: "passive" }],
      YEAR_2025,
    );
    expect(figures).toMatchObject({
      rows: [
        { rate: "10.3852", dollars: 10000 },
        { rate: "10.3852", dollars: 500 },
      ],
      totals: { dollars: 10500, foreignBranch: 10000, passive: 500 },
    });
  });

  it("an exception takes the H.10 rate of the day paid", () => {
    const figures = scheduleJFigures([{ ...tax, paidOnForSpotRate: "2025-03-14" }], YEAR_2025);
    const day = spotRate("NOK", "2025-03-14");
    expect(day.ok && "rows" in figures && figures.rows[0].rate).toBe(day.ok && day.printed);
  });

  it("accrued unpaid tax under section 986(a)(1)(D) or inflationary currency uses the provisional year-end spot rate (26 CFR 1.986(a)-1(a)(2)(iii), (iv)(A))", () => {
    const eurTax = {
      country: "DE",
      foreignTaxYearEnd: "2025-12-31",
      currency: "EUR",
      amount: 10000,
      category: "foreign_branch" as const,
      useProvisionalYearEndRate: true,
    };
    const figures = scheduleJFigures([eurTax], YEAR_2025);
    const yearEnd = spotRate("EUR", YEAR_2025.end);
    expect(yearEnd.ok).toBe(true);
    expect(figures).toMatchObject({
      rows: [{ rate: "0.852079", dollars: 11736 }],
      totals: { dollars: 11736, foreignBranch: 11736 },
    });

    const fiscalPeriod: AccountingPeriod = { begin: "2024-07-01", end: "2025-06-30" };
    const fiscal = scheduleJFigures([eurTax], fiscalPeriod);
    const fiscalEnd = spotRate("EUR", fiscalPeriod.end);
    expect(fiscalEnd.ok && "rows" in fiscal && fiscal.rows[0].rate).toBe(
      fiscalEnd.ok && fiscalEnd.printed,
    );

    // When a payment date is also supplied, the payment-date spot rate wins.
    const paid = scheduleJFigures([{ ...eurTax, paidOnForSpotRate: "2025-03-14" }], YEAR_2025);
    const paidDay = spotRate("EUR", "2025-03-14");
    expect(paidDay.ok && "rows" in paid && paid.rows[0].rate).toBe(paidDay.ok && paidDay.printed);
  });

  it("more than the form's three rows is a gap", () => {
    expect(scheduleJFigures([tax, tax, tax, tax], YEAR_2025)).toHaveProperty("gap");
  });

  it("a tax in a currency outside the engine's list is a gap", () => {
    expect(scheduleJFigures([{ ...tax, currency: "ISK" }], YEAR_2025)).toHaveProperty("gap");
  });
});
