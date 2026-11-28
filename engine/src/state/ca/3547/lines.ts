/*
 * FTB 3547, Donated Agricultural Products Transportation Credit: the
 * arithmetic, pure. Written by hand from ca-3547-form-2025; no published
 * example with numbers exists (QUESTIONS.md).
 */

import { atLeast, roundDollars, sum } from "../../../money.js";

/*
 * "a credit of 50% of the eligible transportation costs"
 * (ca-3547-form-2025::sec::b-description::b01); line 2: "Multiply line 1 by
 * 50% (.50)" (the form).
 */
export const CREDIT_RATE = 0.5;

/* "$.14 (fourteen cents) per mile" (ca-3547-form-2025::sec::d-definitions::b01, ::line-1::b01). */
export const MILEAGE_RATE = 0.14;

/*
 * "The total of all business credits including the carryover of any business
 * credit for the taxable year may not reduce the 'net tax' ... by more than
 * $5,000,000" for taxable years 2024 to 2026 (ca-3547-form-2025::sec::credit-limitation::b01).
 */
export const BUSINESS_CREDIT_LIMIT = 5_000_000;

/* "Use credit code 204 when you claim this credit" (ca-3547-form-2025::sec::line-7a::b01). */
export const AG_TRANSPORT_CREDIT_CODE = "204";

/*
 * The Credit Table's name for code 204 is "Donated Agricultural Products
 * Transportation" (ca-540-sched-p-inst-2025::sec::credit-table::b01). It does
 * not fit the printed name boxes of Form 540 lines 43 and 44 and Schedule P
 * (540) Section A2, so the name is shortened; the code names the credit, as
 * for "Prior Year AMT" (540/credits.ts).
 */
export const AG_TRANSPORT_CREDIT_NAME = "Donated Ag Transportation";

/* Line 7b: "If you are not a corporation, enter -0-" (the form). The engine figures individual returns only. */
export const ASSIGNED_CREDIT_OF_AN_INDIVIDUAL = 0;

/*
 * Line 1 for the mileage method: "multiply the total miles connected with
 * transporting the donated agricultural product by $.14 (fourteen cents)"
 * (ca-3547-form-2025::sec::line-1::b01), in whole dollars.
 */
export const mileageCosts = (miles: number): number =>
  roundDollars(atLeast(0, miles) * MILEAGE_RATE);

/* Line 1 for the actual method: "the actual transportation costs paid or incurred" (::line-1::b01), in whole dollars. */
export const actualCosts = (costs: number): number => roundDollars(atLeast(0, costs));

/* Line 2: "Multiply line 1 by 50% (.50)" (the form), from the whole-dollar line 1. */
export const line2 = (line1: number): number => roundDollars(line1 * CREDIT_RATE);

/*
 * Line 3: "If you received more than one pass-through credit ... add the
 * amounts and enter the total" (ca-3547-form-2025::sec::line-3-pass-through-donated-agricultural-products-transportation::b01).
 * The cents are kept while adding and only the total is rounded (CLAUDE.md, document sums).
 */
export const line3 = (credits: readonly number[]): number => roundDollars(sum(...credits));

/* Line 4: "Add line 2 and line 3" (the form). */
export const line4 = (line2Amount: number, line3Amount: number): number =>
  line2Amount + line3Amount;

/* Line 5: last year's line 8 in whole dollars ("Credit carryover from a prior year", the form). */
export const line5 = (carryover: number): number => roundDollars(atLeast(0, carryover));

/* Line 6: "Add line 4 and line 5" (the form). */
export const line6 = (line4Amount: number, line5Amount: number): number =>
  line4Amount + line5Amount;

/*
 * Line 8: "Add lines 7a, 7b, and line 7c, subtract the result from line 6"
 * (the form). The credit the tax could not use stays in it: "If the available
 * credit exceeds the current year tax liability, the unused credit may be
 * carried over to succeeding years until exhausted"
 * (ca-3547-form-2025::sec::g-carryover::b01), and "Credit limited by your tax
 * liability ... can, however, be carried over for future years. Include any
 * such amounts here" (::d-definitions::b04, the line 8 instruction).
 */
export const line8 = (line6Amount: number, claimed: number, assigned: number, refundable: number) =>
  atLeast(0, line6Amount - claimed - assigned - refundable);
