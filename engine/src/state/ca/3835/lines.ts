/*
 * FTB 3835, State Historic Rehabilitation Tax Credit: the arithmetic, pure.
 * Written by hand from ca-3835-inst-2025 and the form face
 * (ca-3835-face-2025); no published example with numbers exists
 * (QUESTIONS.md). Amounts are whole dollars unless named.
 */

import { firstOfMonth, fullYearsBetween, recapturePercent } from "../../../federal/4255/lines.js";
import { atLeast, roundDollars, sum } from "../../../money.js";

/* "Use credit code 243" (ca-3835-inst-2025::sec::line-5a-credit-claimed::b01). */
export const HISTORIC_REHAB_CREDIT_CODE = "243";
/* The Credit Table's "State Historic Rehabilitation Tax", code 243 (ca-540-sched-p-inst-2025::sec::credit-table::b03), shortened like code 213's name. */
export const HISTORIC_REHAB_CREDIT_NAME = "State Historic Rehabilitation";

/*
 * "For individual taxpayers the credit will be allowed: In the amount equal
 * to or more than $5,000 but not exceeding $25,000"
 * (ca-3835-inst-2025::sec::important-information::b02): a qualified residence.
 */
export const RESIDENCE_CREDIT_MINIMUM = 5_000;
export const RESIDENCE_CREDIT_MAXIMUM = 25_000;

/*
 * "there is a $5,000,000 limitation on the application of business credits"
 * for taxable years 2024 to 2026 (ca-3835-inst-2025::sec::general-information::b01).
 */
export const BUSINESS_CREDIT_LIMIT = 5_000_000;

/* The limit can bind only when the tax the credits offset (Form 540 line 35) is above it. */
export const limitCanBind = (form540Line35: number): boolean =>
  form540Line35 > BUSINESS_CREDIT_LIMIT;

/* Line 5b: "If you are not a corporation, enter 0" (the form). The engine figures individual returns only. */
export const ASSIGNED_CREDIT_OF_AN_INDIVIDUAL = 0;

/*
 * Line 5c: "enter the amount of credit that would have otherwise been
 * available to reduce tax in this tax year but for the $5,000,000 credit
 * limitation" (ca-3835-inst-2025::sec::line-5c-credit-amount-to-be-elected-as-refundable-in-future-years::b01).
 * When the limit cannot bind, nothing is disallowed, so nothing is elected.
 */
export const ELECTED_REFUNDABLE_UNDER_THE_LIMIT = 0;

/* A qualified residence allocation inside the $5,000 to $25,000 range the instructions allow. */
export const residenceCreditInRange = (credit: number): boolean =>
  credit >= RESIDENCE_CREDIT_MINIMUM && credit <= RESIDENCE_CREDIT_MAXIMUM;

/* Lines 1 and 2: the stated credit in whole dollars. */
export const wholeCredit = (credit: number): number => roundDollars(credit);

/* Line 3: last year's line 6 in whole dollars. */
export const line3 = (carryover: number): number => roundDollars(carryover);

/* Line 4: "Add lines 1 through line 3" (the form). A blank line adds nothing. */
export const line4 = (
  line1: number | undefined,
  line2: number | undefined,
  line3Amount: number,
): number => sum(line1, line2, line3Amount);

/*
 * Line 5a without Schedule P (540): "the smaller of the amount in column (a)
 * or the amount in column (c) from the previous line"
 * (ca-540-sched-p-inst-2025::sec::column-a-through-column-d-instructions::b01).
 * "This credit can reduce regular tax below the tentative minimum tax"
 * (ca-3835-inst-2025::sec::c-limitations::b02), so no TMT floor applies.
 */
export const creditUsedUpToTax = (available: number, taxLeft: number): number =>
  Math.min(available, atLeast(0, taxLeft));

/*
 * Line 6: "Add lines 5a, 5b, and 5c, subtract the result from line 4" (the
 * form). "Credit limited by your tax liability ... can, however, be carried
 * over for future years. Include any such amounts here"
 * (ca-3835-inst-2025::sec::line-6-credit-carryover-available-for-future-years::b01).
 */
export const line6 = (
  line4Amount: number,
  line5a: number,
  line5b: number,
  line5c: number,
): number => atLeast(0, line4Amount - line5a - line5b - line5c);

/*
 * Line 7 for a qualified residence not used as the principal residence
 * within two years: "the credit can be recaptured"
 * (ca-3835-inst-2025::sec::line-7-credit-recapture::b01). The text names no
 * share, so the whole credit allowed is recaptured (QUESTIONS.md).
 */
export const residenceRecapture = (creditAllowed: number): number => roundDollars(creditAllowed);

/*
 * Line 7 for a building disposed of or that stopped qualifying: "refer to IRC
 * Section 50(a)" (::line-7-credit-recapture::b01). The recapture percentage
 * by full years since the building was placed in service, from the Form 4255
 * table of section 50(a) (irs-4255-inst-2025::sec::line-15::b01; "Don't enter
 * partial years", ::line-12::b01), times the credit allowed. The years count
 * from "the first day of the month in which the property was placed in
 * service" (irs-4255-inst-2025::sec::line-10::b01; Reg. 1.47-1(c)(1)(i),
 * cfr-26-2025::sec::s1.47-1::c-1), as Form 4255 does.
 */
export function dispositionRecapture(
  creditAllowed: number,
  placedInService: string,
  eventDate: string,
): number {
  const percent = recapturePercent(fullYearsBetween(firstOfMonth(placedInService), eventDate));
  return roundDollars((creditAllowed * percent) / 100);
}
