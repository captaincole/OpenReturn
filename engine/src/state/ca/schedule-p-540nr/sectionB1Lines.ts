/*
 * Schedule P (540NR) Part III, Section B1, 2025: the household credits a
 * nonresident or part-year resident prorates. Pure functions on whole
 * dollars; the bindings (sectionB1.ts) read the lines and call them. The
 * renter's credit by months is Form 540NR's rule (540nr/lines.ts).
 *
 * Lines 12 to 14 print "Credit from Form 540NR ___ X Credit Percentage ___ ="
 * (ca-540nr-sched-p-face-2025::sec::face-part-iii::b02), and "Enter the lesser of
 * the prorated credit or the maximum allowed for the credit from the worksheet
 * for line 55 in the instructions of the Form 540NR"
 * (ca-540nr-sched-p-inst-2025::sec::section-b1-instructions::b01).
 */

import { caShare, custodyWorksheetLine3, prorated } from "../540nr/lines.js";
import {
  HOUSEHOLD_CREDIT_CAP,
  jointCustodyCredit,
  SENIOR_HOUSEHOLD_CREDIT_CAP,
  seniorHouseholdCredit,
} from "../schedule-p/lines.js";

export { HOUSEHOLD_CREDIT_CAP, SENIOR_HOUSEHOLD_CREDIT_CAP };

/*
 * The joint custody head of household worksheet of Form 540NR, also the
 * dependent parent credit's: "1. Subtract line 11 from line 31 on Form 540NR
 * ... 2. Enter the amount from Form 540NR, line 41 3. Add line 1 and line 2 4.
 * Credit percentage — 30% 5. ... the result or $610, whichever is less"
 * (ca-540nr-booklet-2025::sec::line-51-credit-for-joint-custody-head-of-household::b02);
 * above the AGI limit, line n of the AGI Limitation Worksheet takes the place
 * of line 11 (::b01). `exemptionCredits` is line 11 or line n. Line 1 is not
 * taken below 0, as Form 540 line 33 is not.
 */
export function jointCustodyCredit540NR(
  line31: number,
  exemptionCredits: number,
  line41: number,
): number {
  return jointCustodyCredit(custodyWorksheetLine3(line31, exemptionCredits, line41));
}

/*
 * The senior head of household worksheet of Form 540NR: "1. Enter the amount
 * from Form 540NR, line 19 2. Credit percentage — 2% 3. ... the result or
 * $1,860, whichever is less", for AGI not over $98,652
 * (ca-540nr-booklet-2025::sec::line-53-credit-for-senior-head-of-household-code-163::b01, ::b02).
 */
export function seniorHouseholdCredit540NR(line19: number, agi: number): number {
  return seniorHouseholdCredit(line19, agi);
}

/*
 * The credit percentage: "Enter the percentage amount from line 38 here and on
 * Form 540NR, line 54. If more than 1, enter 1.0000"
 * (ca-540nr-booklet-2025::sec::part-i::b01). Line 38 divides line 35 by line
 * 19, four places (540nr/lines.ts, caShare, already capped at 1).
 */
export function householdCreditPercentage(line35: number, line19: number): number {
  return caShare(line35, line19);
}

/*
 * Column (a) of lines 12 to 14: the credit times the percentage, "the lesser
 * of the amount from line 3 or $610" ($1,860 for the senior credit)
 * (ca-540nr-booklet-2025::sec::part-ii::b01, lines 3 and 4, 7 and 8, 11 and 12).
 */
export function proratedHouseholdCredit(credit: number, percentage: number, cap: number): number {
  return Math.min(prorated(credit, percentage), cap);
}
