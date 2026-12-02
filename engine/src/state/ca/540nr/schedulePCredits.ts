/*
 * Form 540NR lines 55 and 61 when Schedule P (540NR) files: "If you need to
 * complete Schedule P (540NR) and you claim any of the credits on line 51
 * through line 53, do not enter an amount on line 51 through line 53.
 * Instead, enter the total amount of these credits from Schedule P (540NR),
 * Part III, Section B1, line 12 through line 14, on Form 540NR, line 55"
 * (ca-540nr-booklet-2025::sec::schedule-p-540nr::b01); "Add the amounts from
 * column (b) of line 12, line 13, and line 14. Enter the total on Form 540NR,
 * line 55 ... Enter the total amount of nonrefundable renter's credit from
 * column (b), Section B1 on Form 540NR, line 61"
 * (ca-540nr-sched-p-inst-2025::sec::how-to-claim-your-credits::b01).
 * Schedule P (540NR) figures the worksheets (schedule-p-540nr/sectionB1.ts);
 * these lines read its column (b), as Form 540 lines 43 to 46 read Schedule P
 * (540)'s.
 */

import { isUnsupported } from "../../../lineAmount.js";
import { numberOrBlank, sumOrBlank } from "../../../money.js";
import type { Unsupported } from "../../../types.js";
import type { ScheduleP540NRFilingInfo } from "../schedule-p-540nr/filingInfo.js";
import { rentersCredit540NR } from "../schedule-p-540nr/sectionB1.js";
import type { Form540NRFilingInfo } from "./filingInfo.js";
import type { Form540NRForm } from "./form540NRBinding.js";

/* A credit line: an amount, null with no credit, a gap, or undefined while it waits (householdCredits.ts). */
type CreditOutcome = number | null | Unsupported | undefined;

const SECTION_B1_USED = [
  "schedule-p-540nr.2.part3.12_joint_custody_hoh_credit_used_col_b",
  "schedule-p-540nr.2.part3.13_dependent_parent_credit_used_col_b",
  "schedule-p-540nr.2.part3.14_senior_hoh_credit_used_col_b",
] as const;
const RENTERS_USED = "schedule-p-540nr.2.part3.15_renters_credit_used_col_b";
/* Section B1 runs from line 11 column (c): before it is known, no Section B1 line is. */
const LINE_11 = "schedule-p-540nr.2.part3.11_tax_balance_col_c";

const asOutcome = (amount: number | undefined): CreditOutcome =>
  amount === undefined ? null : amount;

/* Line 55: the total of column (b) of Section B1 lines 12 to 14; blank with no credit taken. */
export function scheduleP540NRHouseholdCredits(form: Form540NRForm): CreditOutcome {
  if (numberOrBlank(form[LINE_11]) === undefined) return undefined;
  return asOutcome(sumOrBlank(...SECTION_B1_USED.map((used) => form[used])));
}

/*
 * Line 61: Section B1 line 15 column (b). Line 15's gap (a part-year resident
 * within the income limit with no record) stays the line's gap, as on Form
 * 540 line 46. A read of a gap field gives no value, so the gap is asked of
 * the same rule.
 */
export function scheduleP540NRRentersCredit(
  form: Form540NRForm,
  info: Form540NRFilingInfo,
): CreditOutcome {
  const credit = rentersCredit540NR(form, info as ScheduleP540NRFilingInfo);
  if (isUnsupported(credit)) return credit;
  if (numberOrBlank(form[LINE_11]) === undefined) return undefined;
  return asOutcome(numberOrBlank(form[RENTERS_USED]));
}
