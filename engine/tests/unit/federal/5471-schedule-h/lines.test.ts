/*
 * Separate Schedule H (Form 5471)'s pure arithmetic: the published examples
 * of the instructions, the totals, and the translation at the average rate.
 */

import { describe, expect, it } from "vitest";
import { averageRate, printedRate } from "../../../../src/federal/5471-schedule-h/averageRate.js";
import {
  adjustmentColumns,
  line5dDollars,
  scheduleHLines,
  type ScheduleHAnswers,
} from "../../../../src/federal/5471-schedule-h/lines.js";
import type { UnitsPerDollar } from "../../../../src/money.js";

const answers = (overrides: Partial<ScheduleHAnswers> = {}): ScheduleHAnswers => ({
  line1: 96500,
  adjustments: {},
  dastmGainOrLoss: undefined,
  passiveCategory: 0,
  section901jCategory: [],
  ...overrides,
});

describe("published examples", () => {
  it("irs-5471-inst-2025::sec::other-reporting-requirements::b02: 30,255,400 yen divided by 108.8593 is $277,931", () => {
    expect(line5dDollars(30255400, 108.8593 as UnitsPerDollar)).toBe(277931);
    expect(printedRate(108.8593)).toBe("108.8593");
  });

  it("irs-5471-inst-2025::sec::line-2i::b02: the $4 withholding tax on a PTEP distribution is a positive line 2g adjustment", () => {
    const lines = scheduleHLines(answers({ line1: 36, adjustments: { incomeTaxes: 4 } }));
    expect(lines.line2.incomeTaxes).toEqual({ netAddition: 4 });
    expect(lines.line3).toBe(4);
    expect(lines.line5a).toBe(40);
  });
});

describe("lines 2a to 2i: one column per line", () => {
  it("a net addition goes in the first column, a net subtraction in the second as a positive amount", () => {
    expect(adjustmentColumns(4600)).toEqual({ netAddition: 4600 });
    expect(adjustmentColumns(-2800)).toEqual({ netSubtraction: 2800 });
  });

  it("no adjustment, or a net of 0, leaves both columns blank", () => {
    expect(adjustmentColumns(undefined)).toEqual({});
    expect(adjustmentColumns(0)).toEqual({});
    expect(adjustmentColumns(0.4)).toEqual({});
  });

  it("rounds each line to whole units, half away from zero", () => {
    expect(adjustmentColumns(2.5)).toEqual({ netAddition: 3 });
    expect(adjustmentColumns(-2.5)).toEqual({ netSubtraction: 3 });
  });
});

describe("totals", () => {
  const adjustments = {
    capitalGains: -2800,
    depreciation: 4600,
    depletion: 450,
    investmentAllowance: 3000,
    statutoryReserves: 5000,
    inventory: -1900,
    incomeTaxes: 2500,
    currencyGains: -1200,
    other: 750,
  };

  it("line 3 adds the additions, line 4 the subtractions, and 5a is line 1 plus 3 minus 4", () => {
    const lines = scheduleHLines(answers({ adjustments }));
    expect(lines.line3).toBe(16300);
    expect(lines.line4).toBe(5900);
    expect(lines.line5a).toBe(96500 + 16300 - 5900);
  });

  it("line 3 minus line 4 is the sum of the signed adjustments", () => {
    const lines = scheduleHLines(answers({ adjustments }));
    const signed = Object.values(adjustments).reduce((total, value) => total + value, 0);
    expect(lines.line3 - lines.line4).toBe(signed);
  });

  it("with no adjustment, lines 3 and 4 are 0 and 5a is line 1", () => {
    const lines = scheduleHLines(answers());
    expect([lines.line3, lines.line4, lines.line5a, lines.line5c]).toEqual([0, 0, 96500, 96500]);
  });

  it("line 5b is blank without DASTM, and 5c combines 5a and 5b with it", () => {
    expect(scheduleHLines(answers()).line5b).toBeUndefined();
    const dastm = scheduleHLines(answers({ dastmGainOrLoss: -1250 }));
    expect(dastm.line5b).toBe(-1250);
    expect(dastm.line5c).toBe(96500 - 1250);
  });

  it("a deficit carries through: a book loss larger than the additions", () => {
    const lines = scheduleHLines(answers({ line1: -20000, adjustments: { depreciation: 3000 } }));
    expect(lines.line5a).toBe(-17000);
    expect(lines.generalCategory).toBe(-17000);
  });
});

describe("line 5c by category", () => {
  it("the general category is the rest of 5c after passive and section 901(j)", () => {
    const lines = scheduleHLines(
      answers({
        line1: 106900,
        passiveCategory: 8400,
        section901jCategory: [
          { countryCode: "SY", amount: 1300 },
          { countryCode: "IR", amount: 650 },
        ],
      }),
    );
    expect(lines.generalCategory).toBe(96550);
    expect(lines.generalCategory + lines.passiveCategory + 1300 + 650).toBe(lines.line5c);
  });

  it("all passive leaves 0 in the general category", () => {
    const lines = scheduleHLines(answers({ line1: 5000, passiveCategory: 5000 }));
    expect(lines.generalCategory).toBe(0);
  });

  it("rounds each stated category amount before it subtracts", () => {
    const lines = scheduleHLines(
      answers({
        line1: 1000,
        passiveCategory: 100.5,
        section901jCategory: [{ countryCode: "KN", amount: 49.4 }],
      }),
    );
    expect(lines.passiveCategory).toBe(101);
    expect(lines.section901jCategory[0]!.amount).toBe(49);
    expect(lines.generalCategory).toBe(850);
  });
});

describe("the average rate (line 5e) and line 5d", () => {
  it("EUR, calendar 2025: the simple average of 250 H.10 business days, 0.8862 euro per dollar", () => {
    const found = averageRate("EUR", "2025-01-01", "2025-12-31");
    expect(found).toEqual({ ok: true, rate: 0.8862, businessDays: 250 });
    expect(line5dDollars(106900, 0.8862 as UnitsPerDollar)).toBe(120627);
  });

  it("EUR: each day is inverted to euro per dollar before the average, not the published average inverted once (5471-schedule-h-2)", () => {
    const found = averageRate("EUR", "2025-01-01", "2025-12-31");
    // The H.10 quotes average 1.1306 dollars per euro; 1 / 1.1306 would print 0.8845.
    expect(found.ok && found.rate).toBe(0.8862);
    expect(found.ok && found.rate).not.toBe(0.8845);
  });

  it("JPY, calendar 2025: 149.5686 yen per dollar", () => {
    const found = averageRate("JPY", "2025-01-01", "2025-12-31");
    expect(found.ok && printedRate(found.rate)).toBe("149.5686");
  });

  it("a fiscal year ending June 30, 2025 averages its own days", () => {
    const found = averageRate("EUR", "2024-07-01", "2025-06-30");
    expect(found).toEqual({ ok: true, rate: 0.9197, businessDays: 250 });
  });

  it("a weekend or holiday is left out, not counted at an earlier day's rate", () => {
    const found = averageRate("GBP", "2025-04-01", "2025-04-30");
    expect(found).toEqual({ ok: true, rate: 0.761, businessDays: 22 });
  });

  it("a currency the engine does not support is a gap", () => {
    const found = averageRate("ARS", "2025-01-01", "2025-12-31");
    expect(found.ok).toBe(false);
  });

  it("dates out of order or not dates are a gap", () => {
    expect(averageRate("EUR", "2025-12-31", "2025-01-01").ok).toBe(false);
    expect(averageRate("EUR", "12/31/2025", "2025-12-31").ok).toBe(false);
  });

  it("prints four places always", () => {
    expect(printedRate(1)).toBe("1.0000");
    expect(printedRate(0.761)).toBe("0.7610");
    expect(printedRate(1440.25)).toBe("1440.2500");
    expect(printedRate(0.88615)).toBe("0.8862");
  });

  it("a negative line 5c translates to a negative line 5d", () => {
    expect(line5dDollars(-17000, 0.8862 as UnitsPerDollar)).toBe(-19183);
  });
});
