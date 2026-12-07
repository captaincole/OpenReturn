/*
 * Schedule I-1 (Form 5471), the pure lines: each published example with
 * numbers, then the limits the form's arithmetic sets.
 */

import { describe, expect, it } from "vitest";
import type {
  ForeignCorporationFactValue,
  ForeignCorporationTestedIncomeValue,
} from "../../../../src/facts/index.js";
import { conversionFor, fourPlaces } from "../../../../src/federal/5471-schedule-i-1/conversion.js";
import {
  qualifiedBusinessAssetInvestment,
  scheduleI1Dollars,
  scheduleI1Lines,
  wholeDollarsOf,
} from "../../../../src/federal/5471-schedule-i-1/lines.js";
import type { UnitsPerDollar } from "../../../../src/money.js";

const answers = (
  over: Partial<ForeignCorporationTestedIncomeValue>,
): ForeignCorporationTestedIncomeValue => ({
  includesPassiveCategoryIncome: false,
  grossIncome: 0,
  allocableDeductions: 0,
  ...over,
});

const quarters = (...bases: number[]) => bases.map((adjustedBasis) => ({ adjustedBasis }));

describe("published examples", () => {
  // irs-5471-inst-2025::sec::line-4-4::b01: the four columns of the line 4 example.
  it.each([
    [1000, 800, 200],
    [1000, -800, 1800],
    [-1000, 800, -1800],
    [-1000, -800, -200],
  ])("line 4 example: line 1 %d, line 3 %d, line 4 %d", (line1, line3, line4) => {
    const lines = scheduleI1Lines(answers({ grossIncome: line1, subpartFIncome: line3 }));
    expect(lines.line3).toBe(line3);
    expect(lines.line4).toBe(line4);
    // Line 6 "can be positive or negative. See the line 4 instructions above for examples" (::line-6-5::b01).
    expect(lines.line6).toBe(line4);
  });

  // ::other-reporting-requirements::b01-b03: 30,255,400 yen divided by 108.8593 is $277,931.
  it("the divide-by convention example: 30,255,400 yen at 108.8593 is 277,931 dollars", () => {
    expect(wholeDollarsOf(30255400, 108.8593 as UnitsPerDollar)).toBe(277931);
    expect(fourPlaces(108.8593)).toBe("108.8593");
  });

  // cfr-26-2025::sec::s1.951a-4::c-5-ii-A: FS2, a tested loss CFC that would have QBAI of 1,000x.
  it("Regulations 1.951A-4(c)(5) Example 5, FS2: tested loss QBAI amount 100, tested interest expense 0, income 100", () => {
    const fs2 = scheduleI1Lines(
      answers({
        grossIncome: 500,
        allocableDeductions: 700,
        specifiedTangibleProperty: quarters(1000, 1000, 1000, 1000),
        interestExpense: 100,
        interestIncome: 100,
      }),
    );
    expect(fs2.line8).toBe(0);
    expect(fs2.line9c).toBe(100);
    expect(fs2.line9d).toBe(0);
    expect(fs2.line10c).toBe(100);
  });

  it("Regulations 1.951A-4(c)(5) Example 5, FS1: a tested income CFC's 100 of interest expense is tested interest expense", () => {
    const fs1 = scheduleI1Lines(
      answers({ grossIncome: 1000, allocableDeductions: 300, interestExpense: 100 }),
    );
    expect(fs1.line9c).toBe(0);
    expect(fs1.line9d).toBe(100);
    expect(fs1.line10c).toBe(0);
  });

  // cfr-26-2025::sec::s1.951a-4::c-3-ii-A-2: FS2's qualified interest expense 200x and qualified interest income 300x.
  it("Regulations 1.951A-4(c)(3) Example 3, FS2: tested interest expense 100 and tested interest income 100", () => {
    const fs2 = scheduleI1Lines(
      answers({
        grossIncome: 1000,
        allocableDeductions: 400,
        interestExpense: 300,
        qualifiedInterestExpense: 200,
        interestIncome: 400,
        qualifiedInterestIncome: 300,
      }),
    );
    expect(fs2.line9d).toBe(100);
    expect(fs2.line10c).toBe(100);
  });

  // cfr-26-2025::sec::s1.951a-4::c-1-ii-A: FS2 with 100x of each.
  it("Regulations 1.951A-4(c)(1) Example 1, FS2: 100 of tested interest expense and 100 of tested interest income", () => {
    const fs2 = scheduleI1Lines(
      answers({
        grossIncome: 1000,
        allocableDeductions: 200,
        interestExpense: 100,
        interestIncome: 100,
      }),
    );
    expect(fs2.line9d).toBe(100);
    expect(fs2.line10c).toBe(100);
  });

  // cfr-26-2025::sec::s1.951a-3::f-4-ii-B and C: the two short years of FS.
  it("Regulations 1.951A-3(f)(4) Example, first short year: QBAI 148.80", () => {
    const qbai = qualifiedBusinessAssetInvestment(
      [
        { adjustedBasis: 250 },
        { adjustedBasis: 300 },
        { adjustedBasis: 275, shortQuarterDays: 15 },
      ],
      undefined,
    );
    expect(qbai).toBeCloseTo(148.8, 1);
    const lines = scheduleI1Lines(
      answers({
        grossIncome: 1000,
        specifiedTangibleProperty: [
          { adjustedBasis: 250 },
          { adjustedBasis: 300 },
          { adjustedBasis: 275, shortQuarterDays: 15 },
        ],
      }),
    );
    expect(lines.line8).toBe(149);
  });

  it("Regulations 1.951A-3(f)(4) Example, second short year: QBAI 217.98", () => {
    const qbai = qualifiedBusinessAssetInvestment(
      [{ adjustedBasis: 500, shortQuarterDays: 77 }, { adjustedBasis: 450 }],
      undefined,
    );
    expect(qbai).toBeCloseTo(217.98, 1);
  });
});

describe("limits of the form's arithmetic", () => {
  const full = answers({
    grossIncome: 9000,
    effectivelyConnectedIncome: 100,
    subpartFIncome: 200,
    highTaxExceptionIncome: 300,
    relatedPartyDividends: 400,
    foreignOilAndGasExtractionIncome: 500,
    allocableDeductions: 2500,
  });

  it("line 3 is the sum of lines 2a to 2e; line 4 is line 1 less line 3; line 6 is line 4 less line 5", () => {
    const lines = scheduleI1Lines(full);
    expect(lines.line3).toBe(1500);
    expect(lines.line4).toBe(7500);
    expect(lines.line6).toBe(5000);
  });

  it("a line with no amount stays blank, and line 3 is 0 with no exclusions", () => {
    const lines = scheduleI1Lines(answers({ grossIncome: 10 }));
    expect(lines.line2a).toBeUndefined();
    expect(lines.line9a).toBeUndefined();
    expect(lines.line3).toBe(0);
  });

  it("a tested loss enters zero on lines 7 and 8 (::line-7-2::b01, ::line-8-2::b01)", () => {
    const lines = scheduleI1Lines(
      answers({
        grossIncome: 100,
        allocableDeductions: 300,
        testedForeignIncomeTaxes: 40,
        specifiedTangibleProperty: quarters(800, 800, 800, 800),
      }),
    );
    expect(lines.line6).toBe(-200);
    expect(lines.line7).toBe(0);
    expect(lines.line8).toBe(0);
    expect(lines.line9c).toBe(80);
  });

  it("line 6 of exactly 0 is a tested loss CFC: no tested income (cfr-26-2025::sec::s1.951a-2::b)", () => {
    const lines = scheduleI1Lines(
      answers({
        grossIncome: 300,
        allocableDeductions: 300,
        specifiedTangibleProperty: quarters(50, 50, 50, 50),
      }),
    );
    expect(lines.line6).toBe(0);
    expect(lines.line8).toBe(0);
    expect(lines.line9c).toBe(5);
  });

  it("tested income: line 7 takes the taxes, line 8 the average of the four quarter closes, 9c is 0", () => {
    const lines = scheduleI1Lines(
      answers({
        grossIncome: 1000,
        testedForeignIncomeTaxes: 120.4,
        specifiedTangibleProperty: quarters(100, 200, 300, 401),
        partnershipSpecifiedTangibleProperty: 10,
      }),
    );
    expect(lines.line7).toBe(120);
    // (100 + 200 + 300 + 401) / 4 + 10 = 260.25.
    expect(lines.line8).toBe(260);
    expect(lines.line9c).toBe(0);
  });

  it("lines 9d and 10c never go below zero ('If zero or less, enter -0-')", () => {
    const lines = scheduleI1Lines(
      answers({
        grossIncome: 1000,
        interestExpense: 50,
        qualifiedInterestExpense: 80,
        interestIncome: 20,
        qualifiedInterestIncome: 30,
      }),
    );
    expect(lines.line9d).toBe(0);
    expect(lines.line10c).toBe(0);
  });

  it("each stated amount rounds to whole units before the lines add", () => {
    const lines = scheduleI1Lines(
      answers({ grossIncome: 1000.5, subpartFIncome: 100.4, allocableDeductions: 200.5 }),
    );
    expect(lines.line1).toBe(1001);
    expect(lines.line2b).toBe(100);
    expect(lines.line4).toBe(901);
    expect(lines.line6).toBe(700);
  });

  it("the dollars divide each printed line by the rate; a U.S. dollar corporation copies the lines", () => {
    const lines = scheduleI1Lines(answers({ grossIncome: 1000, interestIncome: 100 }));
    const euros = scheduleI1Dollars(lines, 0.886 as UnitsPerDollar);
    expect(euros.line6).toBe(1129); // 1,000 / 0.886 = 1,128.67
    expect(euros.line10c).toBe(113); // 100 / 0.886 = 112.87
    expect(scheduleI1Dollars(lines, undefined).line6).toBe(1000);
  });

  it("a tested loss converts to negative dollars", () => {
    const lines = scheduleI1Lines(answers({ grossIncome: 0, allocableDeductions: 115000 }));
    expect(scheduleI1Dollars(lines, 0.759 as UnitsPerDollar).line6).toBe(-151515);
  });
});

describe("the conversion rate", () => {
  const corporation = (over: Partial<ForeignCorporationFactValue>) =>
    ({
      functionalCurrency: "EUR",
      periodBeginning: "2025-01-01",
      periodEnding: "2025-12-31",
      ...over,
    }) as ForeignCorporationFactValue;

  it("a calendar-year 2025 corporation takes the H.10 business-day simple average, printed to four places (5471-schedule-i-1-F3, 26 CFR 1.989(b)-1)", () => {
    const eur = conversionFor(corporation({}));
    expect(eur.ok && eur.printed).toBe("0.8862");
    expect(eur.ok && eur.rate).toBe(0.8862);
    const sgd = conversionFor(corporation({ functionalCurrency: "SGD" }));
    expect(sgd.ok && sgd.printed).toBe("1.3065");
    expect(sgd.ok && sgd.rate).toBe(1.3065);
  });

  it("a U.S. dollar corporation prints 1.0000 and needs no table, whatever its year", () => {
    const found = conversionFor(
      corporation({ functionalCurrency: "USD", periodEnding: "2025-11-30" }),
    );
    expect(found).toEqual({ ok: true, rate: undefined, printed: "1.0000" });
  });

  it("a non-calendar fiscal year covered by H.10 computes the business-day average over that period (5471-schedule-i-1-F3)", () => {
    const found = conversionFor(
      corporation({ periodBeginning: "2024-12-01", periodEnding: "2025-11-30" }),
    );
    expect(found.ok).toBe(true);
    expect(found.ok && found.printed).toMatch(/^\d+\.\d{4}$/);
  });

  it("a tax year with invalid dates or outside H.10 coverage is a gap", () => {
    expect(
      conversionFor(corporation({ periodBeginning: "1960-01-01", periodEnding: "1960-12-31" })).ok,
    ).toBe(false);
  });

  it("a currency the engine does not support is a gap", () => {
    expect(conversionFor(corporation({ functionalCurrency: "MYR" })).ok).toBe(false);
  });

  it("four places: trailing zeros and whole numbers", () => {
    expect(fourPlaces(1421.779)).toBe("1421.7790");
    expect(fourPlaces(1)).toBe("1.0000");
    expect(fourPlaces(0.85123)).toBe("0.8512");
  });
});
