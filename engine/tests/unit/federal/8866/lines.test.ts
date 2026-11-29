/*
 * Form 8866 arithmetic and interest, with no return around it. The Form 8866
 * instructions have no example with numbers. Their rate table, Table 1
 * (irs-8866-inst-2025::sec::line-10::b01), is checked against the engine's
 * section 6621 table, and the accrual-period rule they state
 * (::applicable-interest-rates::b01) is the one Form 8697's example shows
 * (irs-8697-inst-2025::sec::line-11::b03): the same words, the same function.
 * The other tests are limits that need no source.
 */

import { describe, expect, it } from "vitest";
import type { IncomeForecastLookBackFactValue } from "../../../../src/facts/index.js";
import { accrualPeriods, lookBackInterest } from "../../../../src/federal/8697/interest.js";
import { lookBackRateOn } from "../../../../src/federal/8697/rates.js";
import {
  COLUMNS_PER_FORM,
  priorYearLines,
  recomputationYearLine3,
} from "../../../../src/federal/8866/lines.js";
import { copiesFor, planForm8866 } from "../../../../src/federal/8866/plan.js";
import { roundDollars } from "../../../../src/money.js";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);

describe("rates: Table 1 of the Form 8866 instructions (line-10::b01)", () => {
  // Every row: its first day and rate. Unlike Form 8697's Table 1 (row A69), every row agrees.
  const TABLE_1: Array<[string, number]> = [
    ["2015-01-01", 0.03],
    ["2016-01-01", 0.03],
    ["2016-04-01", 0.04],
    ["2017-01-01", 0.04],
    ["2018-04-01", 0.05],
    ["2019-01-01", 0.06],
    ["2019-07-01", 0.05],
    ["2020-01-01", 0.05],
    ["2020-07-01", 0.03],
    ["2021-01-01", 0.03],
    ["2022-04-01", 0.04],
    ["2022-07-01", 0.05],
    ["2022-10-01", 0.06],
    ["2023-01-01", 0.07],
    ["2023-10-01", 0.08],
    ["2024-01-01", 0.08],
    ["2025-01-01", 0.07],
  ];

  it.each(TABLE_1)("Table 1 row from %s: %s", (first, rate) => {
    expect(lookBackRateOn(day(first))).toBe(rate);
  });
});

describe("accrual periods to the 2025 return's due date (applicable-interest-rates::b01)", () => {
  const end = day("2026-04-15");

  it("a 2022 year has three periods, each starting the day after a due date", () => {
    const periods = accrualPeriods(2022, end)!;
    expect(periods.map((period) => [iso(period.firstDay), iso(period.lastDay)])).toEqual([
      ["2023-04-16", "2024-04-15"],
      ["2024-04-16", "2025-04-15"],
      ["2025-04-16", "2026-04-15"],
    ]);
  });

  it("each period keeps the rate of its first day: 7%, 8%, 7%", () => {
    expect(accrualPeriods(2022, end)!.map((period) => period.rate)).toEqual([0.07, 0.08, 0.07]);
  });

  it("a 2024 year has one period at 7%: 2,880 owes 209 (the isam scenario)", () => {
    expect(lookBackInterest(2_880, 2024, end)).toBeCloseTo(208.8, 1);
  });
});

describe("column arithmetic", () => {
  const inputs = {
    taxableIncome: 95_000,
    incomeAdjustment: 30_000,
    taxOnAdjustedIncome: 23_836,
    taxAsReported: 16_636,
  };

  it("line 3 is line 1 + line 2, and line 6 is line 4 − line 5", () => {
    expect(priorYearLines(inputs)).toEqual({
      line1: 95_000,
      line2: 30_000,
      line3: 125_000,
      line4: 23_836,
      line5: 16_636,
      line6: 7_200,
    });
  });

  it("a decrease in depreciation income gives a negative line 2 and a negative line 6", () => {
    const lines = priorYearLines({
      ...inputs,
      incomeAdjustment: -20_000,
      taxOnAdjustedIncome: 12_200,
    });
    expect(lines.line3).toBe(75_000);
    expect(lines.line6).toBe(-4_436);
  });

  it("stated amounts round to the nearest dollar", () => {
    const lines = priorYearLines({ ...inputs, taxableIncome: 95_000.5, taxAsReported: 16_636.49 });
    expect(lines.line1).toBe(95_001);
    expect(lines.line5).toBe(16_636);
  });

  it("the recomputation-year line 3 waits for line 1", () => {
    expect(recomputationYearLine3(117_509, -22_000)).toBe(95_509);
    expect(recomputationYearLine3(undefined, -22_000)).toBeUndefined();
  });
});

describe("copies: two prior years per form (identifying-number::b01)", () => {
  it("1 or 2 years fit on one form; 3 need two; 5 need three", () => {
    expect(COLUMNS_PER_FORM).toBe(2);
    expect([1, 2, 3, 4, 5].map(copiesFor)).toEqual([1, 1, 2, 2, 3]);
  });
});

const year = (taxYear: number, change: number) => ({
  taxYear,
  taxableIncome: 100_000,
  incomeAdjustment: change > 0 ? 10_000 : -10_000,
  taxOnAdjustedIncome: 20_000 + change,
  taxAsReported: 20_000,
});

const plan = (priorYears: IncomeForecastLookBackFactValue["priorYears"], extra = {}) =>
  planForm8866({
    recomputationYear: { incomeAdjustment: 0, taxOnAdjustedIncome: 0 },
    priorYears,
    ...extra,
  });

describe("totals and the net line", () => {
  it("the totals are the sum of the columns' interest; the net is their difference", () => {
    const result = plan([year(2022, 1_000), year(2023, -3_000)]);
    const [first, second] = result.columns;
    expect(result.totals!.dueTotal).toBe(roundDollars(first.interest.due!));
    expect(result.totals!.refundTotal).toBe(roundDollars(second.interest.refunded!));
    const { net, dueTotal, refundTotal } = result.totals!;
    expect(net.refund).toBe(refundTotal! - dueTotal!);
    expect(net.owed).toBeUndefined();
  });

  it("no change in a year: neither line 7 nor line 8 for it, and no net line", () => {
    const result = plan([year(2023, 0)]);
    expect(result.columns[0].interest).toEqual({});
    expect(result.totals!.dueTotal).toBeUndefined();
    expect(result.totals!.net).toEqual({});
  });

  it("line 2(c) adds columns (a) and (b) of every form (8866-1), blank with other adjustments", () => {
    const years = [year(2022, 1_000), year(2023, -3_000), year(2024, 500)];
    expect(plan(years).totals!.line2Total).toBe(10_000);
    expect(plan(years, { otherAdjustmentsIncluded: true }).totals!.line2Total).toBeUndefined();
  });

  it("an earlier filed-and-paid date gives less interest", () => {
    const due = plan([year(2023, 1_000)]).totals!.dueTotal!;
    const early = plan([year(2023, 1_000)], { filedAndPaidOn: "2026-02-01" }).totals!.dueTotal!;
    expect(early).toBeLessThan(due);
  });
});

describe("gaps", () => {
  it("a negative line 3 (a look-back loss) stops the interest, not lines 1 to 6", () => {
    const result = plan([{ ...year(2023, 1_000), taxableIncome: -50_000 }]);
    expect(result.interestGap).toBeDefined();
    expect(result.columns[0].lines.line6).toBe(1_000);
    expect(result.totals).toBeUndefined();
  });

  it("a carryover the fact marks stops the interest", () => {
    expect(plan([{ ...year(2023, 1_000), carryoverChanged: true }]).interestGap).toBeDefined();
  });

  it("an accrual period before 1999 is past the rate table", () => {
    expect(plan([year(1997, 1_000)]).interestGap).toContain("before 1999");
  });

  it("no prior year, a year not before 2025, or a year twice: a gap on every line", () => {
    expect(plan([]).gap).toBeDefined();
    expect(plan([year(2025, 1_000)]).gap).toBeDefined();
    expect(plan([year(2023, 1_000), year(2023, 500)]).gap).toBeDefined();
  });

  it("the years go oldest first, whatever order the fact lists them", () => {
    const result = plan([year(2024, 500), year(2022, 1_000)]);
    expect(result.columns.map((column) => column.taxYear)).toEqual([2022, 2024]);
  });
});
