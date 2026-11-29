/*
 * Schedule I-1 (Form 5471), pure arithmetic. Every amount is first in the
 * corporation's functional currency, rounded to whole units; a figured line
 * uses the printed lines (CLAUDE.md, whole-dollar rounding). Lines 6 through
 * 10c then convert to U.S. dollars at one rate (conversion.ts).
 */

import type {
  ForeignCorporationTestedIncomeValue,
  SpecifiedTangiblePropertyQuarter,
} from "../../facts/index.js";
import {
  atLeast,
  dollarsFromForeign,
  roundDollars,
  sum,
  type UnitsPerDollar,
} from "../../money.js";

/*
 * "In the case of a tested income CFC that has a CFC inclusion year that is
 * less than twelve months": the full quarters' bases "divided by four", plus
 * each short quarter's bases "multiplied by the sum of the number of days in
 * each short quarter divided by 365" (cfr-26-2025::sec::s1.951a-3::f-3). A
 * full year is the same rule with four full quarters: their average
 * (irs-5471-inst-2025::sec::line-8-2::b01, b02).
 */
export const QUARTERS_IN_A_YEAR = 4;
export const DAYS_IN_A_YEAR = 365;

/*
 * Line 9c: "10 percent of the amount that would be the qualified business
 * asset investment of the tested loss CFC ... if the tested loss CFC were a
 * tested income CFC" (cfr-26-2025::sec::s1.951a-4::b-1-iv;
 * irs-8992-inst-2025::sec::schedule-a::b04).
 */
export const TESTED_LOSS_QBAI_RATE = 0.1;

/* The form's lines in functional currency. A stated line with no amount is absent (blank). */
export interface ScheduleI1Lines {
  line1: number;
  line2a?: number;
  line2b?: number;
  line2c?: number;
  line2d?: number;
  line2e?: number;
  line3: number;
  line4: number;
  line5: number;
  line6: number;
  line7: number;
  line8: number;
  line9a?: number;
  line9b?: number;
  line9c: number;
  line9d: number;
  line10a?: number;
  line10b?: number;
  line10c: number;
}

/* The lines that have a U.S. dollars column, and line 9c, which Schedule A (Form 8992) also needs in dollars. */
export interface ScheduleI1DollarLines {
  line6: number;
  line7: number;
  line8: number;
  line9c: number;
  line9d: number;
  line10c: number;
}

/*
 * QBAI before rounding: the quarter closes (four full quarters, or the
 * quarters of a short year) plus the partnership property of
 * cfr-26-2025::sec::s1.951a-3::g-1 (irs-5471-inst-2025::sec::line-8-2::b03).
 */
export function qualifiedBusinessAssetInvestment(
  quarters: readonly SpecifiedTangiblePropertyQuarter[],
  partnershipProperty: number | undefined,
): number {
  const fullQuarters = quarters.filter((quarter) => quarter.shortQuarterDays === undefined);
  const shortQuarters = quarters.filter((quarter) => quarter.shortQuarterDays !== undefined);
  const fullQuarterPart =
    sum(...fullQuarters.map((quarter) => quarter.adjustedBasis)) / QUARTERS_IN_A_YEAR;
  const shortQuarterPart = sum(
    ...shortQuarters.map(
      (quarter) => (quarter.adjustedBasis * sum(quarter.shortQuarterDays)) / DAYS_IN_A_YEAR,
    ),
  );
  return fullQuarterPart + shortQuarterPart + sum(partnershipProperty);
}

/*
 * A tested income CFC has tested income on line 6; any other CFC is a tested
 * loss CFC: "a controlled foreign corporation without tested income for a CFC
 * inclusion year, a tested loss CFC" (cfr-26-2025::sec::s1.951a-2::b).
 */
export const hasTestedIncome = (line6: number) => line6 > 0;

/* Lines 1 to 6 (irs-5471-inst-2025::sec::line-1-4::b01 to ::line-6-5::b01). */
function testedIncomeLines(answers: ForeignCorporationTestedIncomeValue) {
  const line1 = roundDollars(sum(answers.grossIncome));
  const line2a = roundDollars(answers.effectivelyConnectedIncome);
  const line2b = roundDollars(answers.subpartFIncome);
  const line2c = roundDollars(answers.highTaxExceptionIncome);
  const line2d = roundDollars(answers.relatedPartyDividends);
  const line2e = roundDollars(answers.foreignOilAndGasExtractionIncome);
  // "Combine lines 2a through 2e. The line 3 result can be positive or negative" (::line-3-3::b01).
  const line3 = sum(line2a, line2b, line2c, line2d, line2e);
  // "Subtract line 3 from line 1 ... The line 4 result can be positive or negative" (::line-4-4::b01).
  const line4 = line1 - line3;
  const line5 = roundDollars(sum(answers.allocableDeductions));
  // "Subtract line 5 from line 4 ... The line 6 result can be positive or negative" (::line-6-5::b01).
  const line6 = line4 - line5;
  return { line1, line2a, line2b, line2c, line2d, line2e, line3, line4, line5, line6 };
}

/*
 * Lines 9a to 10c. 9d: "Subtract the sum of line 9b and line 9c from line 9a"
 * (::line-9d::b01), and 10c: "Subtract line 10b from line 10a" (::line-10c::b01);
 * the form: "If zero or less, enter -0-" (irs-5471-schi1-face-2025::sec::face-page-1::b02).
 */
function interestLines(answers: ForeignCorporationTestedIncomeValue, line9c: number) {
  const line9a = roundDollars(answers.interestExpense);
  const line9b = roundDollars(answers.qualifiedInterestExpense);
  const line9d = atLeast(0, sum(line9a) - (sum(line9b) + line9c));
  const line10a = roundDollars(answers.interestIncome);
  const line10b = roundDollars(answers.qualifiedInterestIncome);
  const line10c = atLeast(0, sum(line10a) - sum(line10b));
  return { line9a, line9b, line9c, line9d, line10a, line10b, line10c };
}

/*
 * Every line of the form. Lines 7 and 8: "If the CFC has a tested loss on
 * line 6, enter zero" (::line-7-2::b01, ::line-8-2::b01). Line 9c is the
 * tested loss QBAI amount of a tested loss CFC, and 0 for a tested income CFC.
 */
export function scheduleI1Lines(answers: ForeignCorporationTestedIncomeValue): ScheduleI1Lines {
  const tested = testedIncomeLines(answers);
  const testedIncome = hasTestedIncome(tested.line6);
  const qbai = qualifiedBusinessAssetInvestment(
    answers.specifiedTangibleProperty ?? [],
    answers.partnershipSpecifiedTangibleProperty,
  );
  const line7 = testedIncome ? roundDollars(sum(answers.testedForeignIncomeTaxes)) : 0;
  const line8 = testedIncome ? roundDollars(qbai) : 0;
  const line9c = testedIncome ? 0 : roundDollars(qbai * TESTED_LOSS_QBAI_RATE);
  return { ...tested, line7, line8, ...interestLines(answers, line9c) };
}

/* A functional currency line in whole U.S. dollars: divided by the rate ("divide-by convention", ::other-reporting-requirements::b01). */
export function wholeDollarsOf(amount: number, rate: UnitsPerDollar): number {
  return roundDollars(dollarsFromForeign(amount, rate));
}

/* The U.S. dollars of each line that converts; undefined rate: the functional currency is the U.S. dollar. */
export function scheduleI1Dollars(
  lines: ScheduleI1Lines,
  rate: UnitsPerDollar | undefined,
): ScheduleI1DollarLines {
  const convert = (amount: number) => (rate === undefined ? amount : wholeDollarsOf(amount, rate));
  return {
    line6: convert(lines.line6),
    line7: convert(lines.line7),
    line8: convert(lines.line8),
    line9c: convert(lines.line9c),
    line9d: convert(lines.line9d),
    line10c: convert(lines.line10c),
  };
}
