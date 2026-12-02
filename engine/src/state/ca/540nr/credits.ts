/*
 * Form 540NR special credits: lines 50 to 63. The credit forms are figured
 * for Form 540 only (californiaForms.ts), so a line that takes one is a named
 * gap when the return needs it. Lines 51 to 55 and 61 take Schedule P
 * (540NR) Section B1 when the schedule files; without it they keep their
 * reason (the Form 540NR worksheets are not figured yet).
 */

import { isUnsupported } from "../../../lineAmount.js";
import { atLeast, numberOrBlank, sum, sumOrBlank } from "../../../money.js";
import { unsupported } from "../../../types.js";
import type { ScheduleP540NRFilingInfo } from "../schedule-p-540nr/filingInfo.js";
import { rentersCredit540NR } from "../schedule-p-540nr/sectionB1.js";
import type { Form540NRFilingInfo } from "./filingInfo.js";
import { gapFor, type Form540NRForm, type Form540NRLine } from "./form540NRBinding.js";

const SCHEDULE_P_540NR = "schedule-p-540nr";
const filesScheduleP540NR = (info: Form540NRFilingInfo) =>
  info.mustFile?.[SCHEDULE_P_540NR]?.value === true;

export const HOH_CREDITS =
  "Lines 51 to 55 claim the joint custody head of household, dependent parent and senior head of household credits; without Schedule P (540NR) the engine does not figure the Form 540NR worksheets for lines 51 to 55 yet.";
export const RENTERS_CREDIT =
  "The nonrefundable renter's credit needs the qualification record (rent paid on a California home for six months, the income limit, the months of residence); without Schedule P (540NR) the engine does not figure it on Form 540NR yet, as on Form 540 line 46.";

/*
 * Lines 51 to 54 with Schedule P (540NR): "If you need to complete Schedule P
 * (540NR) and you claim any of the credits on line 51 through line 53, do not
 * enter an amount on line 51 through line 53. Instead, enter the total amount
 * of these credits from Schedule P (540NR), Part III, Section B1, line 12
 * through line 14, on Form 540NR, line 55"
 * (ca-540nr-booklet-2025::sec::schedule-p-540nr::b01); "Do not complete Form
 * 540NR, line 51 through line 54" (ca-540nr-sched-p-inst-2025::sec::how-to-claim-your-credits::b01).
 */
export const householdCreditLineBeforeLine55 = (
  _: Form540NRForm,
  info: Form540NRFilingInfo,
): undefined | ReturnType<typeof unsupported> =>
  filesScheduleP540NR(info) ? undefined : unsupported(HOH_CREDITS);

const SECTION_B1_USED = [
  "schedule-p-540nr.2.part3.12_joint_custody_hoh_credit_used_col_b",
  "schedule-p-540nr.2.part3.13_dependent_parent_credit_used_col_b",
  "schedule-p-540nr.2.part3.14_senior_hoh_credit_used_col_b",
] as const;
const RENTERS_USED = "schedule-p-540nr.2.part3.15_renters_credit_used_col_b";
/* Section B1 runs from line 11 column (c): before it is known, no Section B1 line is. */
const LINE_11 = "schedule-p-540nr.2.part3.11_tax_balance_col_c";

/*
 * Line 55 with Schedule P (540NR): "Add the amounts from column (b) of line
 * 12, line 13, and line 14. Enter the total on Form 540NR, line 55"
 * (::how-to-claim-your-credits::b01). Blank with no credit taken; a column
 * (b) the engine cannot figure is the line's gap, not a credit of 0.
 */
export const line55CreditAmount: Form540NRLine<"1.line.55_credit_amount"> = (form, info) => {
  if (!filesScheduleP540NR(info)) return unsupported(HOH_CREDITS);
  if (numberOrBlank(form[LINE_11]) === undefined) return undefined;
  return sumOrBlank(...SECTION_B1_USED.map((used) => form[used]));
};

/*
 * Section B1 line 15's gap: a part-year resident within the income limit with
 * no renter's record (schedule-p-540nr/sectionB1.ts). A read of the gap field
 * gives no value, so the gap is asked of the same rule.
 */
function rentersCreditGap(form: Form540NRForm, info: Form540NRFilingInfo) {
  if (!filesScheduleP540NR(info)) return undefined;
  const credit = rentersCredit540NR(form, info as ScheduleP540NRFilingInfo);
  return isUnsupported(credit) ? credit : undefined;
}

/*
 * Line 61 with Schedule P (540NR): "Enter the total amount of nonrefundable
 * renter's credit from column (b), Section B1 on Form 540NR, line 61"
 * (::how-to-claim-your-credits::b01). Blank with no credit taken; line 15's
 * gap (a part-year resident within the income limit with no record) stays
 * the line's gap, as on Form 540 line 46.
 */
export const line61RentersCredit: Form540NRLine<"2.line.61_renters_credit"> = (form, info) => {
  if (!filesScheduleP540NR(info)) return unsupported(RENTERS_CREDIT);
  const gap = rentersCreditGap(form, info);
  if (gap !== undefined) return gap;
  if (numberOrBlank(form[LINE_11]) === undefined) return undefined;
  return numberOrBlank(form[RENTERS_USED]);
};

/*
 * Line 50: FTB 3506's credit (ca-540nr-booklet-2025::sec::line-50-nonrefundable-child-and-dependent-care::b01).
 * A gap when the return needs FTB 3506; blank otherwise.
 */
export const line50ChildDependentCareCredit: Form540NRLine<
  "1.line.50_child_dependent_care_credit"
> = (_, info) => gapFor(info, "form-3506");

/*
 * Lines 58 to 60: the other special credits, by name and code, or Schedule P
 * (540NR) for more than two (ca-540nr-booklet-2025::sec::part-ii::b02). The
 * credit forms the engine has (FTB 3507, FTB 3510, FTB 3531, FTB 3541, FTB 3547, FTB
 * 3554, FTB 3801-CR, FTB 3804-CR, FTB 3814, FTB 3820, FTB 3821, FTB 3831, Schedule S) file with Form 540 only; the others have no facts. As
 * on Form 540 lines 43 to 45, the lines are a gap: a blank could hide a
 * credit. Schedule P (540NR) has rules, but each of its credit rows takes one
 * of these forms (schedule-p-540nr/partIII.ts), so line 60 stays a gap.
 */
const OTHER_CREDIT_FORMS = [
  "form-3507",
  "form-3531",
  "form-3510",
  "form-3540",
  "form-3541",
  "form-3547",
  "form-3554",
  "form-3801-cr",
  "form-3814",
  "form-3831",
  "form-3821",
  "form-3820",
  "form-3804-cr",
  "schedule-s",
];
const OTHER_CREDITS_GAP =
  "Lines 58 to 60 take the other special credits of the Credit Chart; the engine figures none of them on Form 540NR yet.";

function otherCreditsGap(info: Parameters<typeof gapFor>[0]) {
  return gapFor(info, ...OTHER_CREDIT_FORMS) ?? unsupported(OTHER_CREDITS_GAP);
}

export const line58CreditName: Form540NRLine<"2.line.58_credit_name"> = (_, info) =>
  otherCreditsGap(info);
export const line58CreditCode: Form540NRLine<"2.line.58_credit_code"> = (_, info) =>
  otherCreditsGap(info);
export const line58CreditAmount: Form540NRLine<"2.line.58_credit_amount"> = (_, info) =>
  otherCreditsGap(info);
export const line59CreditName: Form540NRLine<"2.line.59_credit_name"> = (_, info) =>
  otherCreditsGap(info);
export const line59CreditCode: Form540NRLine<"2.line.59_credit_code"> = (_, info) =>
  otherCreditsGap(info);
export const line59CreditAmount: Form540NRLine<"2.line.59_credit_amount"> = (_, info) =>
  otherCreditsGap(info);
export const line60SchedulePCredits: Form540NRLine<"2.line.60_schedule_p_credits"> = (_, info) =>
  gapFor(info, ...OTHER_CREDIT_FORMS) ?? unsupported(OTHER_CREDITS_GAP);

/*
 * The credit forms a credit line takes. With one of them needed the credits
 * are not known, so lines 62 and 63 carry its gap.
 */
const CREDIT_FORMS = ["form-3506", ...OTHER_CREDIT_FORMS];

const CREDIT_LINES = [
  "1.line.50_child_dependent_care_credit",
  "1.line.55_credit_amount",
  "2.line.58_credit_amount",
  "2.line.59_credit_amount",
  "2.line.60_schedule_p_credits",
  "2.line.61_renters_credit",
] as const;

// Line 62: "Add line 50 and line 55 through line 61. These are your total credits" (the form).
// Line 61's gap is the total's gap: the credit is not known, not 0.
export const line62TotalCredits: Form540NRLine<"2.line.62_total_credits"> = (form, info) =>
  gapFor(info, ...CREDIT_FORMS) ??
  rentersCreditGap(form, info) ??
  sumOrBlank(...CREDIT_LINES.map((line) => form[line]));

// Line 63: "Subtract line 62 from line 42. If less than zero, enter 0" (::line-63::b01).
export const line63TaxAfterCredits: Form540NRLine<"2.line.63_tax_after_credits"> = (form, info) => {
  const gap = gapFor(info, ...CREDIT_FORMS) ?? rentersCreditGap(form, info);
  if (gap) return gap;
  const tax = form["1.line.42_tax_before_special_credits"];
  if (typeof tax !== "number") return undefined;
  return atLeast(0, tax - sum(form["2.line.62_total_credits"]));
};
