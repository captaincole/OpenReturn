/*
 * Schedule A (Form 8911), Rev. December 2025, Parts II and III: pure
 * arithmetic with the amounts as named constants. Each Schedule A is one
 * single item of refueling property (irs-8911-inst-2025::sec::specific-instructions-for-form::b01);
 * Form 8911 adds the lines 16 and 21 of every Schedule A.
 */

import { atLeast, roundDollars, roundToPlaces } from "../../money.js";

/* Line 13: "If construction began before January 29, 2023 ... answer 'Yes'" (irs-8911-scha-face-2025::sec::face-part-ii::b01). */
export const PWA_NOT_NEEDED_BEFORE = "2023-01-29";
/* "You can't claim the credit for ... property placed in service after June 30, 2026" (irs-8911-inst-2025::sec::what-s-new::b01). */
export const LAST_PLACED_IN_SERVICE_DATE = "2026-06-30";

/* Line 14: 6%, or 30% with the PWA requirements (irs-8911-inst-2025::sec::amount-of-credit::b01). */
export const BUSINESS_RATE = 0.06;
export const BUSINESS_RATE_WITH_PWA = 0.3;
/* Line 15, printed on the form: the limit for each single item of business/investment use property. */
export const BUSINESS_LIMIT_PER_ITEM = 100_000;
/* Lines 19 and 20: 30%, limited to $1,000 for each single item at the main home (face-part-iii::b01). */
export const PERSONAL_RATE = 0.3;
export const PERSONAL_LIMIT_PER_ITEM = 1_000;

/* Line 16: "If you entered 100% on line 9 above, stop here." */
export const FULL_BUSINESS_USE = 100;
const MONTHS_IN_YEAR = 12;
/* Line 9 prints a percentage; the engine keeps two decimal places (QUESTIONS.md item 3). */
export const PERCENT_PLACES = 2;

export interface ScheduleAInputs {
  /* Line 8. */
  cost: number;
  /* Line 9 before a change of use: 0 to 100. */
  businessUsePercent: number;
  /* Line 9: the months of business use when the use changed; absent for the whole year. */
  businessUseMonths?: number;
  /* Line 11. Absent: none. */
  section179Deduction?: number;
  /* Line 13: "Yes" or "No"; undefined while the answer waits. */
  line13: boolean | undefined;
  /* Line 17: installed on the main home; undefined while the answer waits. */
  line17: boolean | undefined;
}

export interface ScheduleALines {
  line8: number;
  line9: number;
  line10: number;
  /* Lines 11–16: blank when line 10 is zero ("skip lines 11 through 16"). */
  line11?: number;
  line12?: number;
  /* The line 13 answer; lines 14 and 16 are blank while it waits. */
  line13?: boolean;
  line14?: number;
  line16?: number;
  /* Line 17: asked below 100% business use; blank at 100% ("stop here") and while it waits. */
  line17?: boolean;
  /* Lines 18–21: blank when line 17 is "No" ("Stop here") or not asked. */
  line18?: number;
  line19?: number;
  line21?: number;
}

/*
 * Line 9 (irs-8911-inst-2025::sec::line-9::b01): the percentage; for a change
 * of use, "Multiply that percentage by the number of months you use the
 * property in your business ... and divide the result by 12". Two decimal
 * places, as printed; line 10 multiplies by the printed line 9.
 */
export function businessUsePercentage(percent: number, months?: number): number {
  const share = months === undefined ? percent : (percent * months) / MONTHS_IN_YEAR;
  return roundToPlaces(share, PERCENT_PLACES);
}

/* Line 10: "Multiply line 8 by line 9" (face-part-ii::b01). */
export const businessUseCost = (line8: number, line9: number): number =>
  roundDollars((line8 * line9) / 100);

/* Lines 10–16: the business/investment use part of one item. */
function partII(line8: number, line9: number, inputs: ScheduleAInputs) {
  // Line 10: "If the result is zero, enter -0-, skip lines 11 through 16, and go to line 17".
  const line10 = businessUseCost(line8, line9);
  if (line10 === 0) return { line10 };
  // Line 11 (line-11::b01) and line 12; cost "must first be reduced by any section 179 expense deduction" (amount-of-credit::b01).
  const line11 = roundDollars(inputs.section179Deduction ?? 0);
  const line12 = atLeast(0, line10 - line11);
  if (inputs.line13 === undefined) return { line10, line11, line12 };
  // Line 14: 6% (30% if line 13 is "Yes"); line 15 $100,000; line 16 the smaller.
  const rate = inputs.line13 ? BUSINESS_RATE_WITH_PWA : BUSINESS_RATE;
  const line14 = roundDollars(line12 * rate);
  const line16 = Math.min(line14, BUSINESS_LIMIT_PER_ITEM);
  return { line10, line11, line12, line13: inputs.line13, line14, line16 };
}

/* Lines 17–21: the personal use part, at the main home only (face-part-iii::b01). */
function partIII(line8: number, line10: number, line17: boolean | undefined) {
  if (line17 !== true) return { line17 };
  const line18 = line8 - line10;
  const line19 = roundDollars(line18 * PERSONAL_RATE);
  return { line17, line18, line19, line21: Math.min(line19, PERSONAL_LIMIT_PER_ITEM) };
}

/* One Schedule A (Form 8911), lines 8–21. */
export function scheduleALines(inputs: ScheduleAInputs): ScheduleALines {
  const line8 = roundDollars(inputs.cost);
  const line9 = businessUsePercentage(inputs.businessUsePercent, inputs.businessUseMonths);
  const business = partII(line8, line9, inputs);
  // Line 16: "If you entered 100% on line 9 above, stop here. Otherwise, continue to line 17."
  const personal = line9 >= FULL_BUSINESS_USE ? {} : partIII(line8, business.line10, inputs.line17);
  return { line8, line9, ...business, ...personal };
}

/*
 * Line 13: "If construction began before January 29, 2023 (see line 4), skip
 * the instructions and answer 'Yes'". Dates are YYYY-MM-DD, so they compare as text.
 */
export function constructionBeforePwaRules(constructionBeganDate: string | undefined): boolean {
  return constructionBeganDate !== undefined && constructionBeganDate < PWA_NOT_NEEDED_BEFORE;
}
