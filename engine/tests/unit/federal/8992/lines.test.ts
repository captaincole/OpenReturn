/*
 * Form 8992's lines from Schedule A's figures. The instructions print no
 * example with numbers; the regulations' examples (x = $1,000) give the
 * amounts the face combines. Every line comes from Schedule A's one
 * computation (federal/8992-schedule-a/lines.ts), so line 5 always equals the
 * amount column (l) allocates.
 */

import { describe, expect, it } from "vitest";
import type { Form8992ScheduleAFigures } from "../../../../src/federal/8992-schedule-a/filingInfo.js";
import type { ScheduleARowValue } from "../../../../src/federal/8992-schedule-a/rows.js";
import { computeScheduleA } from "../../../../src/federal/8992-schedule-a/schedule.js";
import { form8992Lines } from "../../../../src/federal/8992/lines.js";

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

function linesOf(values: ScheduleARowValue[]) {
  const computed = computeScheduleA(values);
  const figures: Form8992ScheduleAFigures = {
    shareholder: "taxpayer",
    rows: [],
    totals: computed.totals,
    sheetTotals: computed.sheetTotals,
    form8992: computed.form8992,
    copies: 1,
  };
  return { lines: form8992Lines(figures), computed };
}

describe("26 CFR 1.951A-5(b)(2)(ii): net CFC tested income 350x, no net DTIR", () => {
  const { lines, computed } = linesOf([cfc(100 * PER_X), cfc(300 * PER_X), cfc(-50 * PER_X)]);

  it("Part I: line 1 400x, line 2 50x, line 3 350x", () => {
    expect(lines.partI).toEqual({ line1: 400 * PER_X, line2: 50 * PER_X, line3: 350 * PER_X });
  });

  it("Part II: no QBAI and no interest, so lines 2, 3a and 3b are blank; line 5 is 350x", () => {
    expect(lines.partII).toEqual({
      line1: 350 * PER_X,
      line2: undefined,
      line3a: undefined,
      line3b: undefined,
      line3c: 0,
      line4: 0,
      line5: 350 * PER_X,
    });
  });

  it("line 5 equals Schedule A, line 1, column (l)", () => {
    expect(lines.partII?.line5).toBe(computed.totals.allocatedInclusion);
  });
});

describe("26 CFR 1.951A-4(c): specified interest expense on Part II line 3c", () => {
  const big = 1_000_000;

  it("Example 1: 3a 200x, 3b 100x, 3c 100x", () => {
    const { lines } = linesOf([
      cfc(big, { proRataShareOfTestedInterestExpense: 100 * PER_X }),
      cfc(big, {
        proRataShareOfTestedInterestExpense: 100 * PER_X,
        proRataShareOfTestedInterestIncome: 100 * PER_X,
      }),
    ]);
    expect(lines.partII?.line3a).toBe(200 * PER_X);
    expect(lines.partII?.line3b).toBe(100 * PER_X);
    expect(lines.partII?.line3c).toBe(100 * PER_X);
  });

  it("Example 2: 3a 130x, 3b 80x, 3c 50x", () => {
    const { lines } = linesOf([
      cfc(big, { proRataShare: big / 2, proRataShareOfTestedInterestExpense: 50 * PER_X }),
      cfc(big, {
        proRataShare: big * 0.8,
        proRataShareOfTestedInterestExpense: 80 * PER_X,
        proRataShareOfTestedInterestIncome: 80 * PER_X,
      }),
    ]);
    expect(lines.partII?.line3c).toBe(50 * PER_X);
  });
});

describe("the face's arithmetic (irs-8992-face-2025::sec::face-part-ii::b01, ::b02)", () => {
  it("line 2 is 10% of column (g); line 4 = line 2 - 3c; line 5 = line 1 - line 4", () => {
    const { lines } = linesOf([
      cfc(540000, {
        proRataShareOfQbai: 1200000,
        proRataShareOfTestedInterestIncome: 5000,
        proRataShareOfTestedInterestExpense: 30000,
      }),
      cfc(250000, { proRataShareOfQbai: 300000, proRataShareOfTestedInterestIncome: 2500 }),
      cfc(-60000, {
        proRataShareOfTestedLossQbai: 8000,
        proRataShareOfTestedInterestExpense: 4000,
      }),
    ]);
    expect(lines.partII).toEqual({
      line1: 730000,
      line2: 150000,
      line3a: 34000,
      line3b: 7500,
      line3c: 26500,
      line4: 123500,
      line5: 606500,
    });
  });

  it("10% of column (g) rounds to the nearest dollar", () => {
    const { lines } = linesOf([cfc(500000, { proRataShareOfQbai: 1234565 })]);
    expect(lines.partII?.line2).toBe(123457);
  });

  it("interest income above expense: line 3c is 0, never below", () => {
    const { lines } = linesOf([
      cfc(100000, {
        proRataShareOfTestedInterestIncome: 9000,
        proRataShareOfTestedInterestExpense: 1000,
      }),
    ]);
    expect(lines.partII?.line3c).toBe(0);
  });

  it("3c above line 2: line 4 is 0 and line 5 is all of line 1", () => {
    const { lines } = linesOf([
      cfc(100000, { proRataShareOfQbai: 10000, proRataShareOfTestedInterestExpense: 5000 }),
    ]);
    expect(lines.partII?.line4).toBe(0);
    expect(lines.partII?.line5).toBe(100000);
  });

  it("net DTIR above line 1: line 5 is 0", () => {
    const { lines } = linesOf([cfc(100000, { proRataShareOfQbai: 5000000 })]);
    expect(lines.partII?.line4).toBe(500000);
    expect(lines.partII?.line5).toBe(0);
  });

  it("line 5 is never above line 1 nor below 0", () => {
    for (const qbai of [0, 1, 999999, 1000000, 1000001, 20000000]) {
      const { lines } = linesOf([cfc(100000, { proRataShareOfQbai: qbai })]);
      const line5 = lines.partII?.line5 ?? -1;
      expect(line5).toBeGreaterThanOrEqual(0);
      expect(line5).toBeLessThanOrEqual(lines.partII?.line1 ?? 0);
    }
  });
});

describe("Part I line 3 of 0 or less: stop (part-i::b01)", () => {
  it("line 3 of exactly 0: Part II is blank", () => {
    const { lines } = linesOf([cfc(100000), cfc(-100000)]);
    expect(lines.partI.line3).toBe(0);
    expect(lines.partII).toBeUndefined();
  });

  it("line 3 below 0 prints below 0; Part II is blank", () => {
    const { lines } = linesOf([cfc(100000), cfc(-100001)]);
    expect(lines.partI.line3).toBe(-1);
    expect(lines.partII).toBeUndefined();
  });

  it("one dollar above 0: Part II files", () => {
    const { lines } = linesOf([cfc(100001), cfc(-100000)]);
    expect(lines.partII?.line5).toBe(1);
  });

  it("only tested loss CFCs: line 1 blank, line 2 and line 3 print", () => {
    const { lines } = linesOf([cfc(-5000)]);
    expect(lines.partI).toEqual({ line1: undefined, line2: 5000, line3: -5000 });
  });

  it("no CFC: lines 1 and 2 blank, line 3 is 0", () => {
    const { lines } = linesOf([]);
    expect(lines.partI).toEqual({ line1: undefined, line2: undefined, line3: 0 });
  });
});
