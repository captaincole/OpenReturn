/*
 * FTB 3821, Cannabis Equity Tax Credit: the arithmetic of one form, pure.
 * Written by hand from ca-3821-inst-2025 and ca-3821-face-2025; neither
 * publishes an example with numbers (QUESTIONS.md).
 */

import { atLeast, roundDollars, sum } from "../../../money.js";

/*
 * Line 1: "The allowable credit generated is $10,000 per taxable year for each
 * qualified taxpayer. The amount entered on line 1 should not be more than
 * $10,000" (ca-3821-inst-2025::sec::line-1-credit-amount::b01); the statute
 * allows "an amount equal to ten thousand dollars" (ca-rtc-2025::sec::s17053.82::a).
 */
export const CREDIT_AMOUNT = 10_000;

/*
 * "For taxable years beginning on or after January 1, 2023, and before
 * January 1, 2028" (ca-3821-inst-2025::sec::general-information::b01,
 * ::c-limitations::b01).
 */
export const FIRST_CREDIT_YEAR = 2023;
export const LAST_CREDIT_YEAR = 2027;
export const TAX_YEAR = 2025;

/* The credit is generated only in a taxable year the law opens. */
export const creditYearOpen = (year: number): boolean =>
  year >= FIRST_CREDIT_YEAR && year <= LAST_CREDIT_YEAR;

/*
 * "there is a $5,000,000 limitation on the application of business credits"
 * for taxable years 2024 to 2026 (ca-3821-inst-2025::sec::general-information::b02).
 */
export const BUSINESS_CREDIT_LIMIT = 5_000_000;

/* "Use credit code 247" (ca-3821-inst-2025::sec::line-5a-credit-claimed::b01). */
export const CANNABIS_EQUITY_CREDIT_CODE = "247";
/* The Credit Table names code 247 "Cannabis Equity Tax" (ca-540-sched-p-inst-2025::sec::credit-table::b01). */
export const CANNABIS_EQUITY_CREDIT_NAME = "Cannabis Equity Tax";

/* Line 5b: "If you are not a corporation, enter -0-" (the form). The engine figures individual returns only. */
export const ASSIGNED_CREDIT_OF_AN_INDIVIDUAL = 0;

/* Line 1: $10,000 for a qualified taxpayer in an open year; blank otherwise. */
export const line1Of = (qualified: boolean, year: number): number | undefined =>
  qualified && creditYearOpen(year) ? CREDIT_AMOUNT : undefined;

/* Line 2: the K-1 statement's credit, to the nearest dollar. */
export const line2Of = (credit: number): number => roundDollars(atLeast(0, credit));

/* Line 3: last year's line 6, to the nearest dollar. */
export const line3Of = (carryover: number): number => roundDollars(atLeast(0, carryover));

/* Line 4: "Add line 1 through line 3" (the form); a blank line counts 0. */
export const line4Of = (
  line1: number | undefined,
  line2: number | undefined,
  line3: number,
): number => sum(line1, line2, line3);

/*
 * Line 6: "Add lines 5a, 5b, and 5c, subtract the result from line 4" (the
 * form). The credit the tax could not use carries over "for eight taxable
 * years or until the credit is exhausted" (ca-3821-inst-2025::sec::e-carryover::b01;
 * ::line-6-credit-carryover-available-for-future-years::b01, "Include any such
 * amounts here").
 */
export const line6Of = (line4: number, line5a: number, line5b: number, line5c: number): number =>
  atLeast(0, line4 - sum(line5a, line5b, line5c));

/*
 * Line 5a of each form, from the code 247 credit the return uses: "If you are
 * required to complete more than one form FTB 3821 in a taxable year, enter
 * the sum of credit claimed on line 5a from all forms FTB 3821 on your
 * current year tax return" (ca-3821-inst-2025::sec::line-5a-credit-claimed::b01).
 * The forms take the credit used in the order they print, each up to its
 * line 4 (QUESTIONS.md, item 3); the shares add to the credit used.
 */
export function claimedByForm(used: number, line4s: readonly number[]): number[] {
  let left = atLeast(0, used);
  return line4s.map((available) => {
    const claimed = Math.min(atLeast(0, available), left);
    left -= claimed;
    return claimed;
  });
}

/* Lines 1 to 4 of one form. */
export interface FormLines {
  line1?: number;
  line2?: number;
  line3: number;
  line4: number;
}

/* Lines 1 to 4 from the form's stated inputs. */
export function formLines(input: {
  qualified: boolean;
  passThroughCredit?: number;
  carryover: number;
}): FormLines {
  const line1 =
    input.passThroughCredit === undefined ? line1Of(input.qualified, TAX_YEAR) : undefined;
  const line2 =
    input.passThroughCredit === undefined ? undefined : line2Of(input.passThroughCredit);
  const line3 = line3Of(input.carryover);
  return { line1, line2, line3, line4: line4Of(line1, line2, line3) };
}
