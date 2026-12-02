/*
 * The 2025 IRA contribution limits Form 5329 Parts III and IV use, as pure
 * functions: the traditional IRA limit (irs-5329-inst-2025::sec::line-10::b01)
 * and the Roth IRA limit with its modified AGI reduction (::line-19::b01, Pub.
 * 590-A Worksheets 2-1 and 2-2, irs-pub-590a-2025::sec::can-you-contribute-to-a-roth::b03–b10).
 */

import { atLeast, roundToPlaces, stepsOf, sum } from "../../money.js";

/* ::line-10::b01: "$7,000 ($8,000 if age 50 or older at the end of 2025)". */
export const IRA_LIMIT_UNDER_50 = 7000;
export const IRA_LIMIT_50_OR_OLDER = 8000;

export const iraAgeLimit = (age50OrOlder: boolean): number =>
  age50OrOlder ? IRA_LIMIT_50_OR_OLDER : IRA_LIMIT_UNDER_50;

/*
 * Line 10 (not married filing jointly): "the smaller of your taxable
 * compensation or $7,000 ($8,000 if age 50 or older at the end of 2025)".
 */
export const traditionalIraLimit = (age50OrOlder: boolean, compensation: number): number =>
  Math.min(iraAgeLimit(age50OrOlder), atLeast(0, compensation));

/*
 * Married filing jointly: each spouse's limit is the age limit "But if the
 * combined taxable compensation for you and your spouse is less than $14,000
 * ($15,000 if one spouse is 50 or older at the end of 2025; $16,000 if both
 * spouses are 50 or older at the end of 2025), see How Much Can Be
 * Contributed?" The threshold is the two age limits added.
 */
export const jointCompensationThreshold = (taxpayer50: boolean, spouse50: boolean): number =>
  iraAgeLimit(taxpayer50) + iraAgeLimit(spouse50);

/* Worksheet 2-2 lines 2 and 4, and Table 2-1's end of the range. */
export interface RothPhaseOut {
  start: number;
  range: number;
}

/* Worksheet 2-2 line 2 and line 4 for the filing status. */
export function rothPhaseOut(status: string | undefined, livedWithSpouse: boolean): RothPhaseOut {
  if (status === "married_filing_jointly" || status === "qualifying_surviving_spouse")
    return { start: 236000, range: 10000 };
  if (status === "married_filing_separately" && livedWithSpouse) return { start: 0, range: 10000 };
  return { start: 150000, range: 15000 };
}

/* Worksheet 2-1 lines 1–9: AGI and what the worksheet takes off and adds back. */
export interface RothMagiParts {
  /* Line 1: Form 1040 line 11a. */
  agi: number;
  /* Line 2: conversion income on line 4b and qualified plan rollovers to a Roth IRA on line 5b. */
  conversionIncome: number;
  /* Lines 4–9: Schedule 1 lines 20 and 21, Form 2555 lines 45 and 50, Form 8815 line 14, Form 8839 line 30. */
  addBacks: number[];
}

/* Worksheet 2-1 line 10: line 1 less line 2, plus lines 4 through 9. */
export const rothModifiedAgi = (parts: RothMagiParts): number =>
  sum(parts.agi, -parts.conversionIncome, ...parts.addBacks);

/* Worksheet 2-2 line 8: "Round the result up to the nearest $10. If the result is less than $200, enter $200". */
const ROUND_UP_TO = 10;
const MINIMUM_REDUCED_LIMIT = 200;
/* Line 5: "rounded to at least three places". */
const RATIO_PLACES = 3;
const CENT_PLACES = 2;

export interface RothLimitInputs {
  magi: number;
  phaseOut: RothPhaseOut;
  /* Worksheet 2-2 line 6: the smaller of the age limit and the taxable compensation. */
  baseLimit: number;
  /* Line 9: contributions for the year to IRAs other than Roth IRAs (not SEP or SIMPLE employer contributions). */
  otherIraContributions: number;
}

/*
 * The Roth IRA contribution limit. Under the start of the range: line 6 less
 * the other IRA contributions (::can-you-contribute-to-a-roth::b04). At or past
 * the end: 0, "you can't contribute to a Roth IRA" (Table 2-1). In between,
 * Worksheet 2-2 line 11: the smaller of line 8 and line 10.
 */
export function rothContributionLimit(inputs: RothLimitInputs): number {
  const line6 = atLeast(0, inputs.baseLimit);
  const line10 = atLeast(0, line6 - inputs.otherIraContributions);
  const { start, range } = inputs.phaseOut;
  if (inputs.magi < start) return line10;
  if (inputs.magi >= start + range) return 0;
  const line5 = Math.min(1, roundToPlaces((inputs.magi - start) / range, RATIO_PLACES));
  // Line 7 at the cent, so float error cannot push line 8 up a step.
  const line7 = roundToPlaces(line5 * line6, CENT_PLACES);
  /*
   * DECISION (2026-11-29, by the author, 5329-1): Worksheet 2-2's example prints
   * line 7 as 469 and line 8 as 6,540 (irs-pub-590a-2025::sec::worksheet-2-2-example-illustrated::b01–b02),
   * but the text above it says "You figure your reduced Roth IRA contribution
   * of $6,530" (irs-pub-590a-2025::sec::can-you-contribute-to-a-roth::b05).
   * The engine follows the worksheet: $7,000 less $469 is $6,531, which rounds
   * up to the next $10 as $6,540; the form's arithmetic wins over a sentence.
   */
  const line8 = Math.max(
    MINIMUM_REDUCED_LIMIT,
    stepsOf(atLeast(0, line6 - line7), ROUND_UP_TO) * ROUND_UP_TO,
  );
  return Math.min(line8, line10);
}
