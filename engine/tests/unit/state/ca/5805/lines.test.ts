/*
 * FTB 5805's pure arithmetic: every numeric example of ca-5805-inst-2025 and
 * the form face, then the limits and edges of Parts II and III and Worksheet II.
 */

import { describe, expect, it } from "vitest";
import { dayNumber } from "../../../../../src/federal/2210/dates.js";
import { daysInRatePeriod } from "../../../../../src/federal/2210/penaltyWorksheet.js";
import {
  CA_DAYS_IN_YEAR,
  CA_DUE_DATES_2025,
  CA_PENALTY_END_2025,
  CA_RATE_PERIODS_2025,
  SHORT_METHOD_DAILY_RATE,
  SHORT_METHOD_FACTOR,
} from "../../../../../src/state/ca/5805/dates.js";
import { form5805, penaltyMethod } from "../../../../../src/state/ca/5805/form.js";
import { partIILines, shortMethodLines } from "../../../../../src/state/ca/5805/partII.js";
import {
  annualizedItemized,
  APPLICABLE_PERCENTAGES,
  behavioralHealthTax,
} from "../../../../../src/state/ca/5805/partIII.js";
import { worksheetII } from "../../../../../src/state/ca/5805/worksheetII.js";

const day = (date: string) => dayNumber(date)!;
const [APRIL_15, JUNE_15, SEPTEMBER_15, JANUARY_15] = CA_DUE_DATES_2025;
const JUNE_30 = CA_RATE_PERIODS_2025[0].last;

const partII = {
  taxAfterCredits: 70977,
  alternativeMinimumTax: 0,
  behavioralHealthTax: 0,
  withholding: 62972,
  californiaAgi: 673000,
  separateReturn: false,
  priorYearTaxShown: 64352,
};

describe("ca-5805-inst-2025 examples", () => {
  it("part-ii-figure-the-penalty::b02: the maximum days in each rate period", () => {
    const days = (due: number, periodStart: number, last: number) =>
      daysInRatePeriod(due, CA_PENALTY_END_2025, periodStart, last);
    expect(days(APRIL_15, APRIL_15, JUNE_30)).toBe(76);
    expect(days(APRIL_15, JUNE_30, CA_PENALTY_END_2025)).toBe(289);
    expect(days(JUNE_15, APRIL_15, JUNE_30)).toBe(15);
    expect(days(JUNE_15, JUNE_30, CA_PENALTY_END_2025)).toBe(289);
    expect(days(SEPTEMBER_15, APRIL_15, JUNE_30)).toBe(0);
    expect(days(SEPTEMBER_15, JUNE_30, CA_PENALTY_END_2025)).toBe(212);
    expect(days(JANUARY_15, JUNE_30, CA_PENALTY_END_2025)).toBe(90);
  });

  it("k-penalty-rates::b01: 8% through June 30, 2025, then 7% through April 15, 2026", () => {
    expect(CA_RATE_PERIODS_2025.map((period) => period.rate)).toEqual([0.08, 0.07]);
    expect(CA_DAYS_IN_YEAR).toBe(365);
  });

  it("part-ii-figure-the-penalty::b03: a June 10 payment pays April's $500 first, then $700 of June", () => {
    const result = worksheetII([500, 1200, 0, 0], [{ day: day("2025-06-10"), amount: 1200 }]);
    expect(result.underpayments).toEqual([500, 500, 0, 0]);
    expect(result.parts[0]).toEqual({ column: 0, amount: 500, paidDay: day("2025-06-10") });
    /* April's penalty runs to June 10: 56 days at 8%. */
    expect(result.columnPenalties[0]).toBeCloseTo((500 * 56 * 0.08) / 365, 6);
  });

  it("the face's .05028767 is Worksheet II on 30/40/0/30 installments unpaid to April 15, 2026", () => {
    const result = worksheetII([30000, 40000, 0, 30000], []);
    expect(result.penalty).toBe(5029); /* 100,000 × .05028767 = 5,028.77 */
    expect(result.columnPenalties.reduce((total, each) => total + each, 0) / 100000).toBeCloseTo(
      SHORT_METHOD_FACTOR,
      8,
    );
  });

  it("line 12's .00019 is the 7% rate for one day", () => {
    expect(0.07 / 365).toBeCloseTo(SHORT_METHOD_DAILY_RATE, 5);
  });
});

describe("Part II", () => {
  it("jordan: line 2 is 90% of line 1, line 6 the smaller of lines 2 and 5", () => {
    const lines = partIILines(partII);
    expect(lines).toMatchObject({ line1: 70977, line2: 63879, line4: 8005, line6: 63879 });
    expect(lines.stopsAtLine4).toBe(false);
  });

  it("line 4 under $500 stops the form; $250 for a separate return", () => {
    expect(partIILines({ ...partII, withholding: 70478 }).stopsAtLine4).toBe(true);
    expect(partIILines({ ...partII, withholding: 70477 }).stopsAtLine4).toBe(false);
    const separate = { ...partII, separateReturn: true };
    expect(partIILines({ ...separate, withholding: 70728 }).stopsAtLine4).toBe(true);
    expect(partIILines({ ...separate, withholding: 70727 }).stopsAtLine4).toBe(false);
  });

  it("2025 California AGI of $1,000,000 ($500,000 separate) or more: lines 5 and 6 are line 2", () => {
    const low = { ...partII, priorYearTaxShown: 10000 };
    expect(partIILines({ ...low, californiaAgi: 999999 }).line6).toBe(10000);
    expect(partIILines({ ...low, californiaAgi: 1000000 })).toMatchObject({
      line5: 63879,
      line6: 63879,
    });
    expect(partIILines({ ...low, californiaAgi: 500000, separateReturn: true }).line6).toBe(63879);
    expect(partIILines({ ...low, californiaAgi: 499999, separateReturn: true }).line6).toBe(10000);
  });

  it("no 12-month 2024 return: line 5 blank, line 6 is line 2", () => {
    const lines = partIILines({ ...partII, priorYearTaxShown: undefined });
    expect(lines.line5).toBeUndefined();
    expect(lines.line6).toBe(lines.line2);
  });
});

describe("Part II short method", () => {
  it("jordan: 907 × .05028767 = 46, paid on April 15, 2026", () => {
    const lines = shortMethodLines({ line3: 62972, line6: 63879 });
    expect(lines).toMatchObject({ line7: 62972, line9: 62972, line10: 907, line11: 46 });
    expect(lines).toMatchObject({ line12: 0, line13: 46 });
    expect(lines.line8).toBeUndefined();
  });

  it("line 12: paid 30 days before April 15, 2026", () => {
    const lines = shortMethodLines({ line3: 0, line6: 10000, paidOn: day("2026-03-16") });
    expect(lines.line11).toBe(503);
    expect(lines.line12).toBe(57); /* 10,000 × 30 × .00019 */
    expect(lines.line13).toBe(446);
  });

  it("line 8 adds the estimated payments; line 10 of zero stops at line 10", () => {
    const paid = shortMethodLines({ line3: 5000, line6: 9000, estimatedPayments: 4000 });
    expect(paid).toMatchObject({ line8: 4000, line9: 9000, line10: 0 });
    expect(paid.line11).toBeUndefined();
    expect(paid.line13).toBeUndefined();
  });

  it("a waiver comes off line 13, never below 0", () => {
    expect(shortMethodLines({ line3: 0, line6: 10000, waiver: 100 }).line13).toBe(403);
    expect(shortMethodLines({ line3: 0, line6: 10000, waiver: 900 }).line13).toBe(0);
  });
});

describe("Part III", () => {
  it("the applicable percentages are 90% of the cumulative 30/70/70/100 shares", () => {
    expect(APPLICABLE_PERCENTAGES).toEqual([0.27, 0.63, 0.63, 0.9]);
  });

  it("line 6 is line 4 × line 5 at or under the federal threshold", () => {
    const column = { federalAgi: 60000, deductionsNotLimited: 0 };
    expect(annualizedItemized(9500, 4, column, 252203)).toBe(38000);
  });

  it("line 6 above the threshold: the Federal Annualized Income Worksheet (karldin column (a))", () => {
    const column = { federalAgi: 320000, deductionsNotLimited: 0 };
    /* 38,000 less the smaller of 80% of 38,000 and 6% of (1,280,000 − 252,203). */
    expect(annualizedItemized(9500, 4, column, 252203)).toBe(7600);
    /* The 6% limb is the smaller one just over the threshold. */
    const near = { federalAgi: 64000, deductionsNotLimited: 0 };
    expect(annualizedItemized(9500, 4, near, 252203)).toBe(38000 - 228);
  });

  it("deductions that are not limited (worksheet line 2) at or above line 4: no limit", () => {
    const column = { federalAgi: 320000, deductionsNotLimited: 9500 };
    expect(annualizedItemized(9500, 4, column, 252203)).toBe(38000);
  });

  it("line 14b's behavioral health tax: 1% of annualized taxable income over $1,000,000", () => {
    expect(behavioralHealthTax(1000000)).toBe(0);
    expect(behavioralHealthTax(1272400)).toBe(2724);
  });
});

describe("the form: Part I and the method", () => {
  const inputs = { partII, estimatedPayments: [] };

  it("no California withholding: question 3 is N/A", () => {
    const result = form5805({ ...inputs, partII: { ...partII, withholding: 0 } });
    expect(result.partI.line3).toBe("not_applicable");
    expect(form5805(inputs).partI.line3).toBe("no");
  });

  it("the short method with withholding alone or payments on due dates; Worksheet II otherwise", () => {
    expect(penaltyMethod(inputs)).toBe("short");
    const onDueDate = [{ day: JUNE_15, amount: 100 }];
    expect(penaltyMethod({ ...inputs, estimatedPayments: onDueDate })).toBe("short");
    const early = [{ day: day("2025-06-01"), amount: 100 }];
    expect(penaltyMethod({ ...inputs, estimatedPayments: early })).toBe("regular");
    expect(penaltyMethod({ ...inputs, unevenWithholding: [1, 1, 1, 1] })).toBe("regular");
    expect(penaltyMethod({ ...inputs, underpaymentPaidOn: JANUARY_15 })).toBe("regular");
    expect(penaltyMethod({ ...inputs, underpaymentPaidOn: day("2026-01-16") })).toBe("short");
  });

  /* h-due-dates-for-estimated-tax-installments::b01: "The penalty is figured separately for each due date." */
  const noWithholding = {
    ...partII,
    taxAfterCredits: 25000,
    withholding: 0,
    californiaAgi: 200000,
    priorYearTaxShown: 20000,
  };

  it("equal 540-ES payments on the due dates pay April and June late: Worksheet II, $86", () => {
    const quarters = ["2025-04-15", "2025-06-16", "2025-09-15", "2026-01-15"].map((date) => ({
      day: day(date),
      amount: 5000,
    }));
    const result = form5805({ partII: noWithholding, estimatedPayments: quarters });
    expect(result.partII.line6).toBe(20000);
    expect(result.method).toBe("regular");
    expect(result.shortMethod).toBeUndefined();
    /* Installments 6,000 / 8,000 / 0 / 6,000: 1,000 of April paid June 16, 4,000 of June paid September 15. */
    expect(result.worksheet?.underpayments).toEqual([1000, 4000, 0, 0]);
    expect(result.line13).toBe(86);
  });

  it("one catch-up payment on January 15, 2026 pays April and June late: Worksheet II, $495", () => {
    const result = form5805({
      partII: { ...noWithholding, priorYearTaxShown: 15000 },
      estimatedPayments: [{ day: JANUARY_15, amount: 15000 }],
    });
    expect(result.method).toBe("regular");
    expect(result.worksheet?.underpayments).toEqual([4500, 6000, 0, 0]);
    expect(result.line13).toBe(495);
  });

  it("540-ES payments on the due dates that cover each installment keep the short method", () => {
    const covering = [
      { day: APRIL_15, amount: 6000 },
      { day: JUNE_15, amount: 8000 },
      { day: JANUARY_15, amount: 6000 },
    ];
    const result = form5805({
      partII: noWithholding,
      estimatedPayments: covering,
      estimatedPaymentsTotal: 20000,
    });
    expect(result.method).toBe("short");
    expect(result.shortMethod).toMatchObject({ line8: 20000, line10: 0 });
    expect(result.line13).toBeUndefined();
  });

  it("with withholding alone, Worksheet II gives the short method's penalty", () => {
    const short = form5805(inputs);
    const regular = form5805({ ...inputs, unevenWithholding: [18892, 25189, 0, 18891] });
    expect(short.line13).toBe(46);
    expect(regular.line13).toBe(46);
  });
});

describe("Worksheet II", () => {
  it("a payment after January 15, 2026 pays the oldest part; the rest runs to the stated day", () => {
    const result = worksheetII(
      [3000, 4000, 0, 3000],
      [{ day: day("2026-02-01"), amount: 3000 }],
      day("2026-03-01"),
    );
    expect(result.underpayments).toEqual([3000, 4000, 0, 3000]);
    expect(result.parts).toEqual([
      { column: 0, amount: 3000, paidDay: day("2026-02-01") },
      { column: 1, amount: 4000, paidDay: day("2026-03-01") },
      { column: 3, amount: 3000, paidDay: day("2026-03-01") },
    ]);
  });

  it("an overpayment in one column carries to the next (lines 3 and 9)", () => {
    const result = worksheetII([3000, 4000, 0, 3000], [{ day: APRIL_15, amount: 8000 }]);
    expect(result.underpayments).toEqual([0, 0, 0, 2000]);
  });

  it("a payment on Monday June 16, 2025 counts on June 15 (a Sunday)", () => {
    const result = worksheetII([0, 4000, 0, 0], [{ day: day("2025-06-16"), amount: 4000 }]);
    expect(result.underpayments).toEqual([0, 0, 0, 0]);
    expect(result.penalty).toBe(0);
  });

  it("the karldin worksheet: $2,702 before the waiver", () => {
    const result = worksheetII(
      [37818, 57689, 0, 81605],
      [
        { day: APRIL_15, amount: 21950 },
        { day: APRIL_15, amount: 1500 },
        { day: JUNE_15, amount: 16220 },
        { day: day("2025-06-20"), amount: 10000 },
        { day: SEPTEMBER_15, amount: 7500 },
        { day: JANUARY_15, amount: 68150 },
      ],
      day("2026-04-03"),
    );
    expect(result.underpayments).toEqual([14368, 55837, 0, 51792]);
    expect(result.penalty).toBe(2702);
  });
});
