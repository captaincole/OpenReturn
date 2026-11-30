/*
 * Form 5329 Parts III to IX as pure functions: each published example with
 * numbers, and the limits of each line.
 */

import { describe, expect, it } from "vitest";
import {
  ablePartLines,
  absorbedIntoDeduction,
  excessPartLines,
  excessTax,
} from "../../../../src/federal/5329/excessParts.js";
import {
  rothContributionLimit,
  rothModifiedAgi,
  rothPhaseOut,
  traditionalIraLimit,
} from "../../../../src/federal/5329/iraLimits.js";
import { partIXLines } from "../../../../src/federal/5329/partIX.js";

describe("Form 5329 Part III (traditional IRAs)", () => {
  // irs-pub-590a-2025::sec::tax-on-excess-contributions::b01–b02 and the filled-in form (::excess-contributions-deductible-this::b03).
  it("Pub. 590-A: 45, single, $31,000 of compensation, $7,500 contributed: 500, 500, 30", () => {
    const limit = traditionalIraLimit(false, 31000);
    const lines = excessPartLines({
      priorExcess: 0,
      shortfall: 0,
      distributions: 0,
      excess2025: 7500 - limit,
      yearEndValue: 40000,
    });
    expect(limit).toBe(7000);
    expect([lines.prior, lines.excess2025, lines.total, lines.tax]).toEqual([
      undefined,
      500,
      500,
      30,
    ]);
  });

  // irs-pub-590a-2025::sec::excess-contributions-deductible-this::b01–b02 (Worksheet 1-5).
  it("Pub. 590-A Worksheet 1-5: a $400 2024 excess absorbed by $1,500 of room less $1,100 contributed", () => {
    const lines = excessPartLines({
      priorExcess: 400,
      shortfall: 1500 - 1100,
      distributions: 0,
      priorReturned: 0,
      excess2025: 0,
      yearEndValue: 5000,
    });
    expect([lines.prior, lines.shortfall, lines.absorbed, lines.priorRemaining]).toEqual([
      400, 400, 400, 0,
    ]);
    expect([lines.total, lines.tax]).toEqual([0, 0]);
    // "You can deduct $1,500 in 2025 (the $1,100 actually contributed plus the $400 excess contribution from 2024)."
    expect(1100 + absorbedIntoDeduction(lines)).toBe(1500);
    // "you owe excise tax of $24 for 2024": 6% of $400.
    expect(excessTax(400, 5000)).toBe(24);
  });

  it("the tax is 6% of the year-end value when that is smaller", () => {
    expect(excessTax(5000, 1000)).toBe(60);
  });

  it("the tax waits for the year-end value only while there is a total", () => {
    expect(excessTax(500, undefined)).toBeUndefined();
    expect(excessTax(0, undefined)).toBe(0);
  });

  it("line 14 is never below 0, and line 16 is lines 14 and 15", () => {
    const lines = excessPartLines({
      priorExcess: 1000,
      shortfall: 600,
      distributions: 700,
      priorReturned: 100,
      excess2025: 250,
      yearEndValue: 10000,
    });
    expect(lines.absorbed).toBe(1400);
    expect(lines.priorRemaining).toBe(0);
    expect(lines.total).toBe(250);
    expect(absorbedIntoDeduction(lines)).toBe(200);
  });

  it('with no prior excess, lines 9–14 are blank ("If zero, go to line 15")', () => {
    const lines = excessPartLines({
      priorExcess: 0,
      shortfall: 900,
      distributions: 50,
      excess2025: 100,
      yearEndValue: 100,
    });
    expect([lines.shortfall, lines.distributions, lines.absorbed, lines.priorRemaining]).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
    expect(absorbedIntoDeduction(lines)).toBe(0);
  });

  it("the limit is the smaller of the compensation and $7,000 ($8,000 at 50)", () => {
    expect(traditionalIraLimit(false, 3000)).toBe(3000);
    expect(traditionalIraLimit(true, 100000)).toBe(8000);
    expect(traditionalIraLimit(false, -500)).toBe(0);
  });
});

describe("Form 5329 Part IV (Roth IRAs)", () => {
  // irs-pub-590a-2025::sec::worksheet-2-2-example-illustrated::b01–b03 (and DECISION 5329-1).
  it("Pub. 590-A Worksheet 2-2: single, modified AGI $151,000, $7,000 limit: $6,540", () => {
    const limit = rothContributionLimit({
      magi: 151000,
      phaseOut: rothPhaseOut("single", false),
      baseLimit: 7000,
      otherIraContributions: 0,
    });
    expect(limit).toBe(6540);
  });

  // irs-5329-inst-2025::sec::line-20::b01: the entire balance withdrawn.
  it("the line 20 example: $1,000 contributed, $800 withdrawn with the entire balance: line 20 is $1,000", () => {
    const lines = excessPartLines({
      priorExcess: 1000,
      shortfall: 0,
      distributions: Math.max(800, 1000),
      excess2025: 0,
      yearEndValue: 0,
    });
    expect([lines.distributions, lines.priorRemaining, lines.total, lines.tax]).toEqual([
      1000, 0, 0, 0,
    ]);
  });

  it("Table 2-1: under the start the limit is line 6 less other IRA contributions; at the end, 0", () => {
    const phaseOut = rothPhaseOut("married_filing_jointly", false);
    const base = { phaseOut, baseLimit: 8000, otherIraContributions: 3000 };
    expect(rothContributionLimit({ ...base, magi: 235999 })).toBe(5000);
    expect(rothContributionLimit({ ...base, magi: 246000 })).toBe(0);
    expect(rothContributionLimit({ ...base, magi: 500000 })).toBe(0);
  });

  it("Worksheet 2-2 line 8: up to the next $10, and at least $200", () => {
    const phaseOut = rothPhaseOut("single", false);
    // (164,900 − 150,000) / 15,000 = 0.993; 7,000 × 0.993 = 6,951; 7,000 − 6,951 = 49 → $200.
    expect(
      rothContributionLimit({ magi: 164900, phaseOut, baseLimit: 7000, otherIraContributions: 0 }),
    ).toBe(200);
    // Line 11: the smaller of line 8 and line 10 (line 6 less other contributions).
    expect(
      rothContributionLimit({
        magi: 151000,
        phaseOut,
        baseLimit: 7000,
        otherIraContributions: 2000,
      }),
    ).toBe(5000);
  });

  it("the phase-out ranges of Worksheet 2-2 lines 2 and 4", () => {
    expect(rothPhaseOut("married_filing_jointly", false)).toEqual({ start: 236000, range: 10000 });
    expect(rothPhaseOut("qualifying_surviving_spouse", false)).toEqual({
      start: 236000,
      range: 10000,
    });
    expect(rothPhaseOut("married_filing_separately", true)).toEqual({ start: 0, range: 10000 });
    expect(rothPhaseOut("married_filing_separately", false)).toEqual({
      start: 150000,
      range: 15000,
    });
    expect(rothPhaseOut("head_of_household", false)).toEqual({ start: 150000, range: 15000 });
  });

  it("Worksheet 2-1: AGI less conversion income, plus the add-backs", () => {
    expect(rothModifiedAgi({ agi: 200000, conversionIncome: 30000, addBacks: [5000, 2500] })).toBe(
      177500,
    );
  });
});

describe("Form 5329 Part V (Coverdell ESAs)", () => {
  // irs-pub-970-2025::sec::additional-tax-on-excess::b02–b03.
  it("Pub. 970: $300 excess from 2024, $500 excess in 2025, $250 distributed: $550 and $33", () => {
    const lines = excessPartLines({
      priorExcess: 300,
      shortfall: 2000 - 2500,
      distributions: 250,
      excess2025: 500,
      yearEndValue: 3000,
    });
    expect([lines.prior, lines.shortfall, lines.distributions, lines.absorbed]).toEqual([
      300, 0, 250, 250,
    ]);
    expect([lines.priorRemaining, lines.excess2025, lines.total, lines.tax]).toEqual([
      50, 500, 550, 33,
    ]);
  });

  // irs-pub-970-2025::sec::additional-tax-on-excess::b02: "an excess contribution of $300 ... an additional tax of $18".
  it("Pub. 970: 2024's $300 excess cost $18", () => {
    expect(excessTax(300, 2300)).toBe(18);
  });
});

describe("Form 5329 Part VIII (ABLE accounts)", () => {
  it("lines 50 and 51: the excess and 6% of the smaller of it and the value", () => {
    expect(ablePartLines(1000, 50000)).toEqual({ excess2025: 1000, tax: 60 });
    expect(ablePartLines(1000, 500)).toEqual({ excess2025: 1000, tax: 30 });
    expect(ablePartLines(0, undefined)).toEqual({ excess2025: 0, tax: 0 });
  });
});

describe("Form 5329 Part IX (excess accumulation)", () => {
  const none = {
    minimumRequiredCorrected: 0,
    minimumRequiredOther: 0,
    distributedCorrected: 0,
    distributedOther: 0,
    waivedCorrected: 0,
    waivedOther: 0,
  };

  // irs-5329-inst-2025::sec::part-ix-additional-tax-on-excess::b01: 25%, or 10% when corrected in the window.
  it("25% of the shortfall of other plans, 10% of a corrected one, and line 55 adds them", () => {
    const lines = partIXLines({
      ...none,
      minimumRequiredCorrected: 4000,
      distributedCorrected: 1000,
      minimumRequiredOther: 6000,
      distributedOther: 2000,
    });
    expect([lines.line54a, lines.line54b, lines.line55]).toEqual([300, 1000, 1300]);
  });

  // irs-5329-inst-2025::sec::lines-54a-and-54b::b02: "RC" (DECISION 5329-3).
  it("a waived shortfall comes off before the rate", () => {
    const lines = partIXLines({
      ...none,
      minimumRequiredOther: 6000,
      distributedOther: 2000,
      waivedOther: 3000,
    });
    expect(lines.line54b).toBe(250);
    const all = partIXLines({ ...none, minimumRequiredOther: 6000, waivedOther: 9000 });
    expect(all.line54b).toBe(0);
  });

  it("more distributed than required is -0-, never negative", () => {
    const lines = partIXLines({ ...none, minimumRequiredOther: 1000, distributedOther: 5000 });
    expect([lines.line54b, lines.line55]).toEqual([0, 0]);
  });
});
