/*
 * Line 46, the nonrefundable renter's credit: "If you paid rent for at least
 * six months in 2025 on your principal residence located in California, you
 * may qualify ... Complete the Nonrefundable Renter's Credit Qualification
 * Record" (ca-540-inst-2025::sec::line-46-nonrefundable-renter-s-credit::b01).
 * The record's answers are a fact (facts/kinds/caRentersCredit.ts); the
 * engine answers question 1 (Form 540 is the full-year resident's return),
 * question 2 (line 17), question 4 (line 6) and question 8 (the filing
 * status). The arithmetic is in lines.ts.
 */

import { numberOrBlank } from "../../../money.js";
import { rentersCreditOnReturn } from "../schedule-p/sectionB1.js";
import type { Form540FilingInfo } from "./filingInfo.js";
import type { Form540Form, Form540Line } from "./form540Binding.js";
import { claimableOnReturn, rentersCredit, type RentersCreditOutcome } from "./lines.js";

type ReadField = (fieldId: string) => unknown;
type RentersCreditInfo = Pick<Form540FilingInfo, "californiaFilingStatus" | "form540Answers">;

function rentersCreditOutcomeOf(
  caAgi: number | undefined,
  info: RentersCreditInfo,
): RentersCreditOutcome | undefined {
  const record = info.form540Answers?.rentersRecord;
  const status = info.californiaFilingStatus;
  if (record === undefined || status === undefined) return undefined;
  if (caAgi === undefined) return "waiting";
  const joint = status === "married_filing_jointly";
  return rentersCredit({
    status,
    caAgi,
    claimable: claimableOnReturn(info.form540Answers, joint),
    record,
  });
}

/*
 * The record's outcome; undefined when no record is stated: the credit is
 * claimed by completing the record, and the engine cannot know line 17 before
 * the return is figured, so it does not ask every filer (QUESTIONS.md).
 */
export function rentersCreditOutcome(
  form: Form540Form,
  info: Form540FilingInfo,
): RentersCreditOutcome | undefined {
  return rentersCreditOutcomeOf(numberOrBlank(form["line.17_ca_agi"]), info);
}

/* The credit waits for an answer of the record: lines 47 and 48 wait with it. */
export const rentersCreditWaits = (form: Form540Form, info: Form540FilingInfo): boolean =>
  rentersCreditOutcome(form, info) === "waiting";

/* Same waiting check for readers outside Form 540 (full field ids; law audit 3521-F6). */
export const rentersCreditWaitsOnReturn = (read: ReadField, info: RentersCreditInfo): boolean =>
  rentersCreditOutcomeOf(numberOrBlank(read("form-540.line.17_ca_agi")), info) === "waiting";

/*
 * Line 46. With Schedule P (540) completed: its Section B1 line 15 column (b),
 * "Enter the total amount of nonrefundable renter's credit from column (b),
 * Section B1 on Form 540, line 46"
 * (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01;
 * schedule-p/sectionB1.ts). Without it: the record's amount, blank with no
 * credit or while an answer waits.
 *
 * With no record at all the line is blank and nothing is asked. The line's
 * text makes the record depend on a fact only the taxpayer knows: "If you paid
 * rent for at least six months in 2025 on your principal residence located in
 * California, you may qualify to claim the nonrefundable renter's credit ...
 * Complete the Nonrefundable Renter's Credit Qualification Record"
 * (ca-540-inst-2025::sec::line-46-nonrefundable-renter-s-credit::b01). A
 * filer who did not pay rent has no record to complete, and no text asks the
 * record of every filer. A record that is started is asked until each
 * question it reaches is answered (answers.ts). Schedule P (540) line 15
 * follows the same rule, so line 46 is blank with no record on either path
 * (decision schedule-p-2, schedule-p/sectionB1.ts).
 */
export const line46RentersCredit: Form540Line<"line.46_renters_credit"> = (form, info) => {
  if (info.mustFile?.["schedule-p"]?.value === true) {
    return rentersCreditOnReturn((fieldId) => form[fieldId], info);
  }
  const outcome = rentersCreditOutcome(form, info);
  return typeof outcome === "number" && outcome > 0 ? outcome : undefined;
};
