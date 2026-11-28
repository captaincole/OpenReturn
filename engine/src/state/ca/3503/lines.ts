/*
 * FTB 3503, Natural Heritage Preservation Credit: the arithmetic, pure.
 * Written by hand from ca-3503-form-2025; no published example with numbers
 * exists (QUESTIONS.md).
 */

import { atLeast, roundDollars, sum } from "../../../money.js";

/*
 * "a nonrefundable credit ... in an amount equal to 55% of the fair market
 * value of a qualified contribution that has been approved for acceptance by
 * the Wildlife Conservation Board" (ca-3503-form-2025::sec::general-information::b01);
 * line 2: "Multiply the amount on line 1 by 55% (.55)" (::face-part-ii::b01).
 */
export const CREDIT_RATE = 0.55;

/*
 * "The Natural Heritage Preservation Credit is available for qualified
 * contributions made on or after January 1, 2021, and no later than June 30,
 * 2026" (ca-3503-form-2025::sec::d-limitations::b01). The whole of 2025 is in
 * that window, so a 2025 contribution qualifies by its date; one accepted in
 * another year belongs to that year's form.
 */
export const TAX_YEAR = 2025;

/*
 * "For taxable years beginning on or after January 1, 2024, and before
 * January 1, 2027, there is a $5,000,000 limitation on the application of
 * business credits" (ca-3503-form-2025::sec::credit-limitation::b01). The
 * credits cannot take more than the net tax, so the limit can bind only when
 * Form 540 line 35 is above it.
 */
export const BUSINESS_CREDIT_LIMIT = 5_000_000;
export const limitCanBind = (form540Line35: number): boolean =>
  form540Line35 > BUSINESS_CREDIT_LIMIT;

/* "Use credit code 213 when you claim this credit" (ca-3503-form-2025::sec::line-7a::b01). */
export const NATURAL_HERITAGE_CREDIT_CODE = "213";
/* The Credit Table's name for code 213 (ca-540-sched-p-inst-2025::sec::credit-table::b02). */
export const NATURAL_HERITAGE_CREDIT_NAME = "Natural Heritage Preservation";

/* Line 7b: "If you are not a corporation, enter 0" (the form). The engine figures individual returns only. */
export const ASSIGNED_CREDIT_OF_AN_INDIVIDUAL = 0;

/*
 * Line 7c when the $5,000,000 limit cannot bind: nothing is disallowed by it,
 * so nothing can be elected refundable ("Do not include credit limited by your
 * tax", ca-3503-form-2025::sec::line-7c::b01).
 */
export const NOTHING_ELECTED_REFUNDABLE = 0;

/* Line 1: the approved fair market value from Part I, in whole dollars (::specific-line-instructions::b01). */
export const line1 = (fairMarketValue: number): number => roundDollars(fairMarketValue);

/* Line 2: "Multiply the amount on line 1 by 55% (.55)" (the form). */
export const line2 = (fairMarketValue: number): number =>
  roundDollars(line1(fairMarketValue) * CREDIT_RATE);

/*
 * Line 3: "add the amounts and enter the total on line 3"
 * (ca-3503-form-2025::sec::part-ii-available-credit::b01). The cents are kept
 * while adding and only the total is rounded (CLAUDE.md, document sums).
 */
export const line3 = (credits: readonly number[]): number => roundDollars(sum(...credits));

/* Line 4: "Add line 2 and line 3" (the form); a blank line 2 adds nothing. */
export const line4 = (currentCredit: number | undefined, passThrough: number): number =>
  sum(currentCredit, passThrough);

/* Line 5: last year's line 8 in whole dollars (ca-3503-form-2025::sec::line-5::b01). */
export const line5 = (carryover: number): number => roundDollars(carryover);

/* Line 6: "Add line 4 and line 5" (the form). */
export const line6 = (line4Total: number, carryover: number): number =>
  line4Total + line5(carryover);

/*
 * Line 7a: the credit used, no more than line 6: "This amount may be less than
 * the amount on line 6 if your credit is limited by your tax liability"
 * (ca-3503-form-2025::sec::line-7a::b01). Column (b) of Schedule P (540) is
 * "the smaller of the amount in column (a) or the amount in column (c) from the
 * previous line" (ca-540-sched-p-inst-2025::sec::column-a-through-column-d-instructions::b01).
 */
export const line7a = (available: number, taxLeft: number): number =>
  Math.min(available, atLeast(0, taxLeft));

/*
 * Line 8: "Add lines 7a, 7b, and 7c, subtract the result from line 6" (the
 * form). The credit the tax could not use carries over: "If the available
 * credit exceeds the current year tax liability, the unused credit may be
 * carried over" (ca-3503-form-2025::sec::f-carryover::b01; ::line-8::b01).
 */
export const line8 = (
  available: number,
  claimed: number,
  assigned: number,
  electedRefundable: number,
): number => atLeast(0, available - sum(claimed, assigned, electedRefundable));
