/*
 * Line 61, the nonrefundable renter's credit: "If you paid rent for at least
 * six months in 2025 on your principal residence located in California you
 * may qualify ... Complete the Nonrefundable Renter's Credit Qualification
 * Record included in this booklet"
 * (ca-540nr-booklet-2025::sec::line-61-nonrefundable-renter-s-credit::b01).
 * The record's answers are the renter's credit fact
 * (facts/kinds/caRentersCredit.ts) with the months of question 11; the engine
 * answers question 2 (line 17), question 4 (line 6) and question 8 (the
 * filing status). The arithmetic is in lines.ts. No record stated, no credit
 * and nothing asked, as on Form 540 line 46 (decision schedule-p-2,
 * schedule-p/sectionB1.ts).
 */

import { numberOrBlank } from "../../../money.js";
import { unsupported } from "../../../types.js";
import { claimableOnReturn } from "../540/lines.js";
import type { Form540NRFilingInfo } from "./filingInfo.js";
import type { Form540NRForm, Form540NRLine } from "./form540NRBinding.js";
import { filesSchedulePNR, type CreditOutcome } from "./householdCredits.js";
import { nonresidentRentersCredit } from "./lines.js";

/*
 * "If you are a Form 540NR filer and are claiming additional special credits
 * in addition to this credit, see the Special Credits and Nonrefundable
 * Credits section" (::nonrefundable-renter-s-credit-qualification-record::b01):
 * with Schedule P (540NR) completed, its Section B1 line 15 holds the credit.
 */
const SCHEDULE_P_540NR_RENTERS = unsupported(
  "Schedule P (540NR) is completed: line 61 takes its Section B1 line 15, which the engine does not figure on Schedule P (540NR) yet.",
);

export function line61Outcome(form: Form540NRForm, info: Form540NRFilingInfo): CreditOutcome {
  const answers = info.form540NRAnswers;
  const record = answers?.rentersRecord;
  if (record === undefined) return null;
  if (filesSchedulePNR(info)) return SCHEDULE_P_540NR_RENTERS;
  const status = info.californiaFilingStatus;
  const line17 = numberOrBlank(form["1.line.17_agi_all_sources"]);
  if (status === undefined || line17 === undefined) return undefined;
  const joint = status === "married_filing_jointly";
  const outcome = nonresidentRentersCredit({
    status,
    line17,
    claimable: claimableOnReturn(answers, joint),
    record,
  });
  if (outcome === "waiting") return undefined;
  return outcome === "none" || outcome <= 0 ? null : outcome;
}

export const line61RentersCredit: Form540NRLine<"2.line.61_renters_credit"> = (form, info) => {
  const outcome = line61Outcome(form, info);
  return outcome === null ? undefined : outcome;
};
