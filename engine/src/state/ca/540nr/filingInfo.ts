/*
 * Form 540NR reads most of its values the way Form 540 does (the Form 540
 * slots below), and a few of its own.
 */

import type { Form540Answers, Form540FilingInfo } from "../540/filingInfo.js";
import type { SchedulePFilingInfo } from "../schedule-p/filingInfo.js";
import type { Form540NROtherTaxInputs } from "./otherTaxAnswers.js";

export interface Form540NRFilingInfo
  extends Form540FilingInfo, Pick<SchedulePFilingInfo, "caHouseholdCredits"> {
  /*
   * The California forms this return needs that the engine figures for Form 540
   * only (californiaForms.ts); a line that takes one is a named gap. Undefined
   * when Form 540NR does not file.
   */
  formsNeededOnly540?: string[];
  /* Line 12: W-2 box 16 of the W-2s whose box 15 names California or no state. */
  w2CaliforniaWages?: number;
  /* Line 81: W-2 box 17 of the same W-2s, plus the other forms' California withholding. */
  californiaTaxWithheld?: number;
  /*
   * The stated answers Form 540 reads (540/answers.ts), for the same lines of
   * Form 540NR: the header answers, line 6, the renter's credit record, lines
   * 83, 102 and 122, the contributions, the refund accounts, Sides 5 and 6.
   * fromForm540.ts hands them to each Form 540 method. Undefined when Form
   * 540NR does not file.
   */
  form540NRAnswers?: Form540Answers;
  /* Line 73's NQDC tax and section 453A interest inputs (otherTaxAnswers.ts); undefined when Form 540NR does not file. */
  form540NROtherTaxes?: Form540NROtherTaxInputs;
}
