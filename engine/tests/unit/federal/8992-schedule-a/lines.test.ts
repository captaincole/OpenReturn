/*
 * Schedule A (Form 8992) arithmetic. The instructions print no example with
 * numbers; they point to the regulations' examples (irs-8992-inst-2025::sec::schedule-a::b04),
 * which these tests read with x = $1,000.
 */

import { describe, expect, it } from "vitest";
import {
  allocationRatio,
  continuationSheetCount,
  form8992Amounts,
  ratioText,
} from "../../../../src/federal/8992-schedule-a/lines.js";
import type { ScheduleARowValue } from "../../../../src/federal/8992-schedule-a/rows.js";
import { computeScheduleA } from "../../../../src/federal/8992-schedule-a/schedule.js";

/* The examples' "x": one x is $1,000. */
const PER_X = 1000;

const cfc = (
  testedIncomeOrLoss: number,
  more: Partial<ScheduleARowValue> = {},
): ScheduleARowValue => ({
  name: "CFC",
  referenceId: "REF",
  testedIncomeOrLoss,
  proRataShare: Math.abs(testedIncomeOrLoss),
  ...more,
});

describe("26 CFR 1.951A-5(b)(2)(ii): allocation to tested income CFCs", () => {
  // CFC1 tested income 100x, CFC2 300x, CFC3 a tested loss of 50x; no net deemed tangible income return.
  const schedule = computeScheduleA([cfc(100 * PER_X), cfc(300 * PER_X), cfc(-50 * PER_X)]);

  it("net CFC tested income 350x and a GILTI inclusion amount of 350x", () => {
    expect(schedule.form8992.partILine3).toBe(350 * PER_X);
    expect(schedule.form8992.partII?.line5).toBe(350 * PER_X);
  });

  it("CFC1 87.50x, CFC2 262.50x, CFC3 0 (column (k) 0.2500 and 0.7500)", () => {
    expect(schedule.rows.map((row) => row.allocationRatio)).toEqual([0.25, 0.75, undefined]);
    expect(schedule.rows.map((row) => row.allocatedInclusion)).toEqual([87500, 262500, undefined]);
    expect(schedule.totals.allocatedInclusion).toBe(350 * PER_X);
    expect(schedule.totals.allocationRatio).toBe(1);
  });

  it("the aggregate pro rata share of tested income is 400x (line 1, column (e))", () => {
    expect(schedule.totals.amounts.e).toBe(400 * PER_X);
    expect(schedule.totals.amounts.f).toBe(50 * PER_X);
  });
});

describe("26 CFR 1.951A-4(c): specified interest expense (Form 8992 Part II line 3c)", () => {
  const big = 1_000_000;

  it("Example 1, wholly owned: tested interest expense 200x less income 100x is 100x", () => {
    const schedule = computeScheduleA([
      cfc(big, { proRataShareOfTestedInterestExpense: 100 * PER_X }),
      cfc(big, {
        proRataShareOfTestedInterestExpense: 100 * PER_X,
        proRataShareOfTestedInterestIncome: 100 * PER_X,
      }),
    ]);
    expect(schedule.totals.amounts.j).toBe(200 * PER_X);
    expect(schedule.totals.amounts.i).toBe(100 * PER_X);
    expect(schedule.form8992.partII?.line3c).toBe(100 * PER_X);
  });

  it("Example 2, 50% and 80% owned: 130x less 80x is 50x", () => {
    const schedule = computeScheduleA([
      cfc(big, { proRataShare: big / 2, proRataShareOfTestedInterestExpense: 50 * PER_X }),
      cfc(big, {
        proRataShare: big * 0.8,
        proRataShareOfTestedInterestExpense: 80 * PER_X,
        proRataShareOfTestedInterestIncome: 80 * PER_X,
      }),
    ]);
    expect(schedule.totals.amounts.j).toBe(130 * PER_X);
    expect(schedule.totals.amounts.i).toBe(80 * PER_X);
    expect(schedule.form8992.partII?.line3c).toBe(50 * PER_X);
  });

  it("Example 5: the tested loss QBAI amount 100x (10% of 1,000x) in column (h); 3c is 0", () => {
    const schedule = computeScheduleA([
      cfc(big, { proRataShareOfTestedInterestExpense: 100 * PER_X }),
      cfc(-big / 10, {
        proRataShareOfTestedLossQbai: 100 * PER_X,
        proRataShareOfTestedInterestIncome: 100 * PER_X,
        proRataShareOfTestedInterestExpense: 0,
      }),
    ]);
    expect(schedule.rows[1].amounts.h).toBe(100 * PER_X);
    expect(schedule.totals.amounts.h).toBe(100 * PER_X);
    expect(schedule.form8992.partII?.line3c).toBe(0);
  });
});

describe("Form 8992 Part II (irs-8992-face-2025::sec::face-part-ii::b01, ::b02)", () => {
  it("line 2 is 10% of line 1 column (g); line 4 = line 2 - 3c; line 5 = line 1 - line 4", () => {
    const amounts = form8992Amounts({ e: 500000, f: 100000, g: 1234567, i: 5000, j: 25000 });
    expect(amounts.partII).toEqual({
      line1: 400000,
      line2: 123457,
      line3a: 25000,
      line3b: 5000,
      line3c: 20000,
      line4: 103457,
      line5: 296543,
    });
  });

  it("each of lines 3c, 4 and 5 is at least 0", () => {
    const amounts = form8992Amounts({ e: 100000, g: 5000000, i: 50000, j: 10000 });
    expect(amounts.partII?.line3c).toBe(0);
    expect(amounts.partII?.line4).toBe(500000);
    expect(amounts.partII?.line5).toBe(0);
  });

  it("Part I line 3 of 0 or less: no Part II (part-i::b01)", () => {
    expect(form8992Amounts({ e: 100000, f: 100000 }).partII).toBeUndefined();
    expect(form8992Amounts({ e: 100000, f: 100001 }).partILine3).toBe(-1);
  });
});

describe("columns (g) through (l) only when Part I line 3 is above 0 (part-i::b01)", () => {
  const values = [
    cfc(100000, { proRataShareOfQbai: 400000, proRataShareOfTestedInterestExpense: 3000 }),
    cfc(-150000, { proRataShareOfTestedLossQbai: 9000, proRataShareOfTestedInterestIncome: 700 }),
  ];
  const schedule = computeScheduleA(values);

  it("columns (c) to (f) print; (g) to (l) and their totals are blank", () => {
    expect(schedule.form8992.partILine3).toBe(-50000);
    expect(schedule.rows[0].amounts).toEqual({ c: 100000, e: 100000 });
    expect(schedule.rows[1].amounts).toEqual({ d: 150000, f: 150000 });
    expect(schedule.rows[0].allocationRatio).toBeUndefined();
    expect(schedule.rows[0].allocatedInclusion).toBeUndefined();
    expect(schedule.totals).toEqual({
      amounts: { c: 100000, d: 150000, e: 100000, f: 150000 },
      allocationRatio: undefined,
      allocatedInclusion: undefined,
    });
  });

  it("line 5 of 0 still allocates 0 to each tested income CFC", () => {
    const zero = computeScheduleA([cfc(100000, { proRataShareOfQbai: 2_000_000 })]);
    expect(zero.form8992.partII?.line5).toBe(0);
    expect(zero.rows[0].allocationRatio).toBe(1);
    expect(zero.rows[0].allocatedInclusion).toBe(0);
  });
});

describe("rows and totals", () => {
  it("each row rounds; a total keeps the cents of its rows and rounds once", () => {
    const schedule = computeScheduleA([cfc(1000.4), cfc(1000.4), cfc(-0.3)]);
    expect(schedule.rows.map((row) => row.amounts.c)).toEqual([1000, 1000, undefined]);
    expect(schedule.totals.amounts.c).toBe(2001);
    expect(schedule.totals.amounts.d).toBe(0);
  });

  it("line 6 of 0 is neither tested income nor a tested loss: columns (c) to (f) blank", () => {
    const schedule = computeScheduleA([
      cfc(50000),
      cfc(0, { proRataShareOfTestedInterestIncome: 400 }),
    ]);
    expect(schedule.rows[1].amounts).toEqual({ i: 400 });
    expect(schedule.rows[1].allocationRatio).toBeUndefined();
  });

  it("line 6 of 0 is a tested loss CFC (26 CFR 1.951A-2(b)(2)): column (h) prints tested loss QBAI while (c)-(f) stay blank", () => {
    const schedule = computeScheduleA([
      cfc(50000),
      cfc(0, { proRataShare: undefined, proRataShareOfTestedLossQbai: 10000 }),
    ]);
    expect(schedule.rows[1].amounts).toEqual({ h: 10000 });
    expect(schedule.totals.amounts.h).toBe(10000);
    expect(schedule.totals.amounts.g).toBeUndefined();
    expect(schedule.form8992.partII?.line2).toBe(0);
  });

  it("the column (l) total equals line 5 when the ratios add to 1.0000", () => {
    const schedule = computeScheduleA([cfc(100000), cfc(300000), cfc(600000)]);
    expect(schedule.totals.allocationRatio).toBe(1);
    expect(schedule.totals.allocatedInclusion).toBe(schedule.form8992.partII?.line5);
  });

  it("a continuation sheet totals its own rows; line 1 of page 1 adds every row", () => {
    const values = Array.from({ length: 12 }, (_, index) => cfc(1000 * (index + 1)));
    const schedule = computeScheduleA(values);
    expect(schedule.sheetTotals).toHaveLength(1);
    expect(schedule.sheetTotals[0].amounts.c).toBe(11000 + 12000);
    expect(schedule.totals.amounts.c).toBe(78000);
  });
});

describe("column (k), four decimal places (schedule-a::b05)", () => {
  it("rounds half up and prints four places", () => {
    expect(allocationRatio(1, 3)).toBe(0.3333);
    expect(allocationRatio(2, 3)).toBe(0.6667);
    expect(allocationRatio(1, 8)).toBe(0.125);
    expect(allocationRatio(1, 20000)).toBe(0.0001);
    expect(ratioText(0.125)).toBe("0.1250");
    expect(ratioText(0.05)).toBe("0.0500");
    expect(ratioText(1)).toBe("1.0000");
  });

  it("no ratio without an amount in column (e)", () => {
    expect(allocationRatio(undefined, 100)).toBeUndefined();
    expect(allocationRatio(0, 100)).toBeUndefined();
  });
});

describe("continuation sheets: ten CFCs on each", () => {
  it.each([
    [0, 0],
    [10, 0],
    [11, 1],
    [20, 1],
    [21, 2],
    [35, 3],
  ])("%i CFCs need %i continuation sheets", (rows, sheets) => {
    expect(continuationSheetCount(rows)).toBe(sheets);
  });
});
