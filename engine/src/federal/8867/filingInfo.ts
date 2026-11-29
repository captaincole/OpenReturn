import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8862FilingInfo } from "../8862/filingInfo.js";
import type { Answers, Preparer } from "./lines.js";

/*
 * What the resolver settles from facts: the preparer's statements, and what
 * the return decides for the skips and the N/A boxes. A field of a stated
 * fact that is not stated or not well formed is undefined.
 */
export interface Form8867Figured {
  /* The header's preparer, as stated; undefined while no preparer fact is stated. */
  preparer?: Preparer;
  /* Lines 1 to 15, as stated; undefined while the fact is not stated. */
  answers?: Answers;
  /* Line 8: a Schedule C is on the return (irs-8867-inst-2025::sec::line-8::b01). */
  scheduleC: boolean;
  /* Lines 9b and 9c: EIC qualifying children; undefined while a child's test waits on an answer. */
  eicChildren?: number;
  /* Line 11: Schedule 8812 line 4's children; undefined while a dependent's answer is missing. */
  ctcChildren?: number;
  /* Line 7a: an earlier denial of the EIC, the CTC/ACTC/ODC or the AOTC is stated. */
  denialStated: boolean;
}

/*
 * Part I's boxes read the credits as the return figures them: Form 1040 line
 * 27a's outcome, Schedule 8812 and Form 8863 (Form8862FilingInfo carries all
 * three). Line 7a reads whether Form 8862 stays on the return.
 */
export interface Form8867FilingInfo extends BaseFilingInfo, Form8862FilingInfo {
  form8867?: Form8867Figured;
}
