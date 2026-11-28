/*
 * FTB 3548, Disabled Access Credit for Eligible Small Businesses: the
 * arithmetic, pure. Written by hand from ca-3548-form-2025; the form and its
 * instructions publish no example with numbers (QUESTIONS.md).
 */

import { atLeast, roundDollars, sum } from "../../../money.js";

/* Line 2: "Maximum amount of eligible access expenditures", printed $250 (ca-3548-form-2025::sec::face-page-1::b01). */
export const MAXIMUM_EXPENDITURES = 250;

/* Line 4: "Multiply line 3 by 50% (.50)" (ca-3548-form-2025::sec::face-page-1::b01). */
export const CREDIT_RATE = 0.5;

/*
 * Line 6: "Add line 4 and line 5, but do not enter more than $125" (the form);
 * "The maximum credit per eligible small business per taxable year is $125"
 * (ca-3548-form-2025::sec::b-description::b01).
 */
export const CREDIT_LIMIT = 125;

/*
 * "there is a $5,000,000 limitation on the application of business credits"
 * for taxable years 2024 to 2026 (ca-3548-form-2025::sec::credit-limitation::b01).
 */
export const BUSINESS_CREDIT_LIMIT = 5_000_000;

/* "Use credit code 205 when you claim this credit" (ca-3548-form-2025::sec::line-9a::b01). */
export const DISABLED_ACCESS_CREDIT_CODE = "205";
/*
 * The Credit Table names code 205 "Disabled Access for Eligible Small
 * Businesses" (ca-540-sched-p-inst-2025::sec::credit-table::b01). The name box
 * of Form 540 line 43 and Schedule P (540) is short, so the line takes the
 * first words; the code names the credit (QUESTIONS.md).
 */
export const DISABLED_ACCESS_CREDIT_NAME = "Disabled Access";

/* Line 9b: "If you are not a corporation, enter 0" (the form). The engine figures individual returns only. */
export const ASSIGNED_CREDIT_OF_AN_INDIVIDUAL = 0;

/* Line 3: "Enter the smaller of line 1 or line 2" (the form). */
export const line3Of = (line1: number): number => Math.min(atLeast(0, line1), MAXIMUM_EXPENDITURES);

/* Line 4: "Multiply line 3 by 50% (.50)", to the nearest dollar. */
export const line4Of = (line3: number): number => roundDollars(line3 * CREDIT_RATE);

/*
 * Line 5: "add the amounts and enter the total"
 * (ca-3548-form-2025::sec::line-5-pass-through-disabled-access-credit::b01). The
 * stated K-1 credits keep their cents while adding; only the total is rounded.
 */
export const line5Of = (credits: readonly number[]): number => roundDollars(sum(...credits));

/* Line 6: "Add line 4 and line 5, but do not enter more than $125"; a blank line counts 0. */
export const line6Of = (line4: number | undefined, line5: number | undefined): number =>
  Math.min(sum(line4, line5), CREDIT_LIMIT);

/* Line 7: last year's line 10 in whole dollars. */
export const line7Of = (carryover: number): number => roundDollars(atLeast(0, carryover));

/* Line 8: "Add line 6 and line 7" (the form). */
export const line8Of = (line6: number, line7: number): number => line6 + line7;

/*
 * Line 10: "Add lines 9a, 9b, and 9c, subtract the result from line 8" (the
 * form). The credit the tax could not use carries over "until exhausted"
 * (ca-3548-form-2025::sec::h-carryover::b01; ::line-9c::b02, "Include any such
 * amounts here").
 */
export const line10Of = (line8: number, line9a: number, line9b: number, line9c: number): number =>
  atLeast(0, line8 - sum(line9a, line9b, line9c));

/* Lines 1 to 4 of the taxpayer's own expenditures, whole dollars. */
export interface OwnCreditLines {
  line1: number;
  line3: number;
  line4: number;
}

/* Lines 1, 3 and 4 from line 1 (the federal Form 8826 line 1 total, already rounded). */
export function ownCreditLines(line1: number): OwnCreditLines {
  const line3 = line3Of(line1);
  return { line1, line3, line4: line4Of(line3) };
}
