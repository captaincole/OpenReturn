/*
 * Separate Schedule H (Form 5471)'s own arithmetic, pure: lines 1 through 5d
 * from the stated answers (irs-5471-schh-face-2025, page 1). Every stated
 * amount is rounded to whole units before it adds (CLAUDE.md, whole-dollar
 * rounding), so a total is the sum of the printed lines.
 */

import type {
  ForeignCorporationEarningsAdjustments,
  ForeignCorporationSection901jAmount,
} from "../../facts/index.js";
import { dollarsFromForeign, roundDollars, sum, type UnitsPerDollar } from "../../money.js";

/* Lines 2a to 2i, in form order. */
export type AdjustmentLine = keyof ForeignCorporationEarningsAdjustments;

export const ADJUSTMENT_LINES: readonly AdjustmentLine[] = [
  "capitalGains",
  "depreciation",
  "depletion",
  "investmentAllowance",
  "statutoryReserves",
  "inventory",
  "incomeTaxes",
  "currencyGains",
  "other",
];

/* One line of 2a to 2i as printed: the net addition or the net subtraction, the other column blank. */
export interface AdjustmentColumns {
  netAddition?: number;
  netSubtraction?: number;
}

/*
 * The two column heads are "Net Additions" and "Net Subtractions": a line's net
 * adjustment goes in one column, a subtraction as a positive amount (line 4
 * is subtracted). A net of 0 leaves both columns blank.
 */
export function adjustmentColumns(net: number | undefined): AdjustmentColumns {
  const rounded = roundDollars(net);
  if (rounded === undefined || rounded === 0) return {};
  return rounded > 0 ? { netAddition: rounded } : { netSubtraction: -rounded };
}

export interface ScheduleHAnswers {
  /* Line 1, already chosen: the foreign books, or Schedule C line 22 (resolveInfo.ts). */
  line1: number;
  adjustments: ForeignCorporationEarningsAdjustments;
  /* Line 5b: only for a corporation that uses DASTM; undefined leaves it blank. */
  dastmGainOrLoss: number | undefined;
  passiveCategory: number;
  section901jCategory: readonly ForeignCorporationSection901jAmount[];
}

export interface ScheduleHLines {
  line1: number;
  line2: Record<AdjustmentLine, AdjustmentColumns>;
  line3: number;
  line4: number;
  line5a: number;
  line5b: number | undefined;
  line5c: number;
  /* 5c(i): the general category. */
  generalCategory: number;
  /* 5c(ii): the passive category. */
  passiveCategory: number;
  /* 5c(iii)(A) to (D), one per sanctioned country, each amount rounded. */
  section901jCategory: ForeignCorporationSection901jAmount[];
}

/*
 * Lines 1 to 5c(iii): 3 adds the Net Additions column and 4 the Net
 * Subtractions column of lines 2a to 2i; "5a Current earnings and profits
 * (line 1 plus line 3 minus line 4)"; "5c Combine lines 5a and 5b"
 * (irs-5471-schh-face-2025::sec::face-page-1::b02). Line 5c is then split by
 * category of income: "Schedule H is only prepared for the general, passive,
 * and section 901(j) categories of income" (irs-5471-inst-2025::sec::line-2i::b01),
 * so the general category is what the passive and section 901(j) amounts leave
 * of line 5c (::line-5c-2::b01).
 */
export function scheduleHLines(answers: ScheduleHAnswers): ScheduleHLines {
  const line1 = roundDollars(answers.line1);
  const line2 = Object.fromEntries(
    ADJUSTMENT_LINES.map((line) => [line, adjustmentColumns(answers.adjustments[line])]),
  ) as Record<AdjustmentLine, AdjustmentColumns>;
  const columns = Object.values(line2);
  const line3 = sum(...columns.map((column) => column.netAddition));
  const line4 = sum(...columns.map((column) => column.netSubtraction));
  const line5a = line1 + line3 - line4;
  const line5b = roundDollars(answers.dastmGainOrLoss);
  const line5c = line5a + sum(line5b);
  const passiveCategory = roundDollars(answers.passiveCategory);
  const section901jCategory = answers.section901jCategory.map((row) => ({
    countryCode: row.countryCode,
    amount: roundDollars(row.amount),
  }));
  const generalCategory =
    line5c - passiveCategory - sum(...section901jCategory.map((row) => row.amount));
  return {
    line1,
    line2,
    line3,
    line4,
    line5a,
    line5b,
    line5c,
    generalCategory,
    passiveCategory,
    section901jCategory,
  };
}

/*
 * Lines 5c(i) and 5c(ii) as printed: "Enter on lines 5c(i), 5c(ii) ... as
 * applicable, the portion of the line 5c current-year E&P amount with
 * respect to each applicable category of income" (irs-5471-inst-2025::sec::line-5c-2::b01).
 * A category with no amount does not apply, so its line is blank.
 */
export function categoryLine(amount: number): number | undefined {
  return amount === 0 ? undefined : amount;
}

/*
 * Line 5d: "Enter the line 5c functional currency amount translated into U.S.
 * dollars at the average exchange rate for the foreign corporation's tax year"
 * (irs-5471-inst-2025::sec::line-5d-2::b01). The rate is in the divide-by
 * convention: "the amount by which the functional currency amount must be
 * divided in order to reflect an equivalent amount of U.S. dollars"
 * (::other-reporting-requirements::b01), and line 5d divides by the rate as
 * line 5e prints it (the yen example there: 30,255,400 / 108.8593 = 277,931).
 */
export function line5dDollars(line5c: number, printedRate: UnitsPerDollar): number {
  return roundDollars(dollarsFromForeign(line5c, printedRate));
}
