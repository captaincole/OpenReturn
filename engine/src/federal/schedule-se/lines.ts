/*
 * Schedule SE's arithmetic, shared by the form's lines and the resolvers that
 * need it before the form is evaluated (Schedule SE and Form 8959 must-file):
 * net earnings (line 4a), church employee income (line 5b) and the optional
 * methods of Part II (lines 14 to 17).
 */

import { atLeast, roundDollars } from "../../money.js";

/* Line 4a: 92.35% of line 3. */
export const NET_EARNINGS_RATE = 0.9235;

/* Line 4c: under $400 there is no self-employment tax (irs-1040sse-inst-2025::sec::who-must-file-schedule-se::b01). */
export const MIN_NET_EARNINGS = 400;

/*
 * Lines 4a through 4c: "If both lines 4a and 4c are less than $400 and you have
 * an amount on line 1b, combine lines 1a and 2. If the total of lines 1a and 2
 * is $434 or more, file Schedule SE (completed through line 4c)"
 * (irs-1040sse-inst-2025::sec::line-1b::b01).
 */
export const CRP_FILING_THRESHOLD = 434;

/* "You had church employee income of $108.28 or more" (irs-1040sse-inst-2025::sec::who-must-file-schedule-se::b01). */
export const CHURCH_EMPLOYEE_INCOME_THRESHOLD = 108.28;

/* Line 5b: "Multiply line 5a by 92.35% (0.9235). If less than $100, enter -0-" (the form). */
export const CHURCH_MIN_NET_EARNINGS = 100;

/* Line 14: "Maximum income for optional methods", $7,240 (the form, page 2). */
export const OPTIONAL_METHOD_MAXIMUM = 7240;

/* Farm optional method: "your gross farm income wasn't more than $10,860" (the form, Part II). */
export const FARM_OPTIONAL_GROSS_INCOME_LIMIT = 10860;

/* Both methods: net profits "less than $7,840" (the form, Part II). */
export const OPTIONAL_METHOD_NET_PROFIT_LIMIT = 7840;

/* Nonfarm optional method: net nonfarm profits "less than 72.189% of your gross nonfarm income" (the form, Part II). */
export const NONFARM_PROFIT_SHARE_LIMIT = 0.72189;

/* Nonfarm optional method: "You may use this method no more than five times" (the form, Part II). */
export const NONFARM_OPTIONAL_LIFETIME_YEARS = 5;

/* Lines 15 and 17: two-thirds (2/3) of gross income. */
const OPTIONAL_METHOD_SHARE = 2 / 3;

/* Line 4a: line 3 times 92.35% when line 3 is more than zero; otherwise line 3. */
export function netEarnings(line3: number): number {
  return line3 > 0 ? roundDollars(line3 * NET_EARNINGS_RATE) : line3;
}

/*
 * Line 5b: line 5a (whole dollars) times 92.35%, rounded to the dollar, and
 * -0- when that is less than $100. QUESTIONS.md: the product is rounded before
 * the $100 test, so $108 of line 5a gives $100.
 */
export function churchNetEarnings(line5a: number): number {
  const line5b = roundDollars(line5a * NET_EARNINGS_RATE);
  return line5b < CHURCH_MIN_NET_EARNINGS ? 0 : line5b;
}

/* Two-thirds of a gross income, not less than zero, to the nearest dollar (lines 15 and 17). */
function twoThirdsOf(grossIncome: number): number {
  return roundDollars(atLeast(0, grossIncome) * OPTIONAL_METHOD_SHARE);
}

/*
 * The farm optional method's test: "only if (a) your gross farm income wasn't
 * more than $10,860, or (b) your net farm profits were less than $7,840" (the
 * form, Part II; irs-1040sse-inst-2025::sec::instructions-for-part-ii::b02).
 * Net farm profits are Schedule F line 34 less the amount line 1b would hold
 * (::b03).
 */
export function farmOptionalMethodAllowed(
  grossFarmIncome: number,
  netFarmProfits: number,
): boolean {
  return (
    grossFarmIncome <= FARM_OPTIONAL_GROSS_INCOME_LIMIT ||
    netFarmProfits < OPTIONAL_METHOD_NET_PROFIT_LIMIT
  );
}

/* Line 15: "the smaller of: two-thirds (2/3) of gross farm income (not less than zero) or $7,240". */
export function farmOptionalLine15(grossFarmIncome: number): number {
  return Math.min(twoThirdsOf(grossFarmIncome), OPTIONAL_METHOD_MAXIMUM);
}

/* Line 16: "Subtract line 15 from line 14"; a blank line 15 counts as 0. */
export function nonfarmOptionalLine16(line15: number | undefined): number {
  return OPTIONAL_METHOD_MAXIMUM - (line15 ?? 0);
}

/*
 * Line 17: "the smaller of: two-thirds (2/3) of gross nonfarm income (not less
 * than zero) or the amount on line 16".
 *
 * DECISION (2026-12-01, by the author, schedule-se-1): Pub. 334's Table 10-1
 * says that with gross nonfarm income "more than $10,860" the net earnings are
 * "$7,840" (irs-pub-334-2025::sec::table-10-1-figuring-nonfarm-net-earnings::b01),
 * while the form caps line 17 at line 16, at most line 14's $7,240, and Pub.
 * 334's own example reports "$7,240" (::b03). The engine follows the form,
 * because the form's arithmetic wins over a sentence that breaks it.
 */
export function nonfarmOptionalLine17(grossNonfarmIncome: number, line16: number): number {
  return Math.min(twoThirdsOf(grossNonfarmIncome), line16);
}

export interface NonfarmOptionalTest {
  /* Schedule C line 31 of the businesses on line 2, added. */
  netNonfarmProfits: number;
  /* Schedule C line 7 of the same businesses, added. */
  grossNonfarmIncome: number;
  /* Net earnings of $400 or more in 2 of the 3 years before 2025. */
  regularlySelfEmployed: boolean;
  /* Earlier years in which the method was used. */
  priorYearsUsed: number;
  /* The line 17 the method would report. */
  line17: number;
}

/*
 * The nonfarm optional method's tests (the form, Part II;
 * irs-1040sse-inst-2025::sec::instructions-for-part-ii::b04, ::b05): net
 * nonfarm profits less than $7,840 and less than 72.189% of gross nonfarm
 * income; regularly self-employed; used fewer than 5 times before; and line 17
 * not less than the actual nonfarm net earnings ("you can't report less than
 * your actual net earnings from nonfarm self-employment").
 */
export function nonfarmOptionalMethodAllowed(test: NonfarmOptionalTest): boolean {
  return (
    test.netNonfarmProfits < OPTIONAL_METHOD_NET_PROFIT_LIMIT &&
    test.netNonfarmProfits < test.grossNonfarmIncome * NONFARM_PROFIT_SHARE_LIMIT &&
    test.regularlySelfEmployed &&
    test.priorYearsUsed < NONFARM_OPTIONAL_LIFETIME_YEARS &&
    test.line17 >= netEarnings(roundDollars(test.netNonfarmProfits))
  );
}
