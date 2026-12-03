/*
 * FTB 3592, College Access Tax Credit: the arithmetic, pure. Written by hand
 * from ca-3592-form-2025; no published example with numbers exists
 * (QUESTIONS.md).
 */

import { atLeast, roundDollars, sum } from "../../../money.js";

/*
 * "The total of all business credits including the carryover of any business
 * credit for the taxable year may not reduce the 'net tax' ... by more than
 * $5,000,000" for taxable years 2024 to 2026 (ca-3592-form-2025::sec::credit-limitation::b01).
 */
export const BUSINESS_CREDIT_LIMIT = 5_000_000;

/*
 * The limit can bind only when the tax the business credits offset is above
 * it: no credit takes the tax below 0. Form 540 line 35 is that tax.
 */
export const limitCanBind = (form540Line35: number): boolean =>
  form540Line35 > BUSINESS_CREDIT_LIMIT;

/* "Use credit code 235 when you claim this credit" (ca-3592-form-2025::sec::line-6a::b01). */
export const COLLEGE_ACCESS_CREDIT_CODE = "235";
/* The Credit Table's name for code 235 (ca-540-sched-p-inst-2025::sec::credit-table::b01). */
export const COLLEGE_ACCESS_CREDIT_NAME = "College Access Tax";

/* Line 6b: "If you are not a corporation, enter -0-" (the form). The engine figures individual returns only. */
export const ASSIGNED_CREDIT_OF_AN_INDIVIDUAL = 0;

/*
 * Line 6c: "enter the amount of credit that would have otherwise been
 * available to reduce tax in this tax year but for the $5,000,000 credit
 * limitation" (ca-3592-form-2025::sec::line-6c::b01). When the limit cannot
 * bind, nothing is disallowed, so nothing can be elected.
 */
export const ELECTED_REFUNDABLE_UNDER_THE_LIMIT = 0;

/*
 * Schedule CA (540) line 11: "California limits the amount of your deduction
 * to 50% of your federal AGI" (ca-540-sched-ca-inst-2025::sec::line-11-gifts-by-cash-or-check::b01).
 */
export const CA_CONTRIBUTION_LIMIT_RATE = 0.5;

/* Line 1a: the certified credit in whole dollars (ca-3592-form-2025::sec::line-1a::b01). */
export const line1a = (credit: number): number => roundDollars(credit);

/*
 * Line 2: "add the amounts and enter the total on line 2"
 * (ca-3592-form-2025::sec::line-2-pass-through-college-access-tax-credit::b01).
 * The cents are kept while adding and only the total is rounded (AGENTS.md, document sums).
 */
export const line2 = (credits: readonly number[]): number => roundDollars(sum(...credits));

/* Line 3: "Add line 1a and line 2" (the form). A skipped line 1a adds nothing. */
export const line3 = (line1aAmount: number | undefined, line2Amount: number): number =>
  sum(line1aAmount, line2Amount);

/* Line 4: last year's line 7 in whole dollars (the form, "Credit carryover from prior year(s)"). */
export const line4 = (carryover: number): number => roundDollars(carryover);

/* Line 5: "Add line 3 and line 4" (the form). */
export const line5 = (line3Amount: number, line4Amount: number): number =>
  line3Amount + line4Amount;

/*
 * The credit used without Schedule P (540): "the smaller of the amount in
 * column (a) or the amount in column (c) from the previous line"
 * (ca-540-sched-p-inst-2025::sec::column-a-through-column-d-instructions::b01).
 * The credit "can reduce regular tax below the tentative minimum tax"
 * (ca-3592-form-2025::sec::d-limitations::b02), so no TMT floor applies.
 */
export const creditUsedUpToTax = (available: number, taxLeft: number): number =>
  Math.min(available, atLeast(0, taxLeft));

/*
 * Line 7: "Add lines 6a, 6b, and 6c, subtract the result from line 5" (the
 * form). The credit the tax could not use carries over ("Include any such
 * amounts here", ca-3592-form-2025::sec::line-7::b01; ::f-carryover::b01).
 */
export const line7 = (
  line5Amount: number,
  line6a: number,
  line6b: number,
  line6c: number,
): number => atLeast(0, line5Amount - line6a - line6b - line6c);

/*
 * Schedule CA (540) line 11 column B, the College Access part: the stated
 * contribution in the federal cash gifts, never more than Schedule A line 11
 * holds (the DECISION in schedule-ca/collegeAccessGift.ts).
 */
export const deductedContribution = (stated: number, federalLine11: number): number =>
  roundDollars(Math.min(atLeast(0, stated), atLeast(0, federalLine11)));

/*
 * The 50% limit cannot change the deduction when the gifts left after the
 * College Access contribution are at most 50% of federal AGI.
 */
export const caContributionLimitCanBind = (
  federalLine14: number,
  collegeAccessPart: number,
  federalAgi: number,
): boolean => federalLine14 - collegeAccessPart > CA_CONTRIBUTION_LIMIT_RATE * federalAgi;
