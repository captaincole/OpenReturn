/*
 * Schedule CA (540) Part II, the totals: line 17 in each column, line 18,
 * line 26, line 28, line 29 (the Itemized Deductions Worksheet) and line 30.
 */

import type { FormAccessor, FormSpec } from "../../../defineForm.js";
import { numberOrBlank, sum, sumOrBlank } from "../../../money.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import { caItemizedLine29, gamblingLossesOnScheduleALine16 } from "./itemizedWorksheet.js";
import { standardOrItemized, type DeductionAnswers } from "./standardDeduction.js";
import type { ScheduleCa } from "./types.js";

type Bindings = FormSpec<ScheduleCa, ScheduleCaFilingInfo>["bindings"];
type Read = FormAccessor<ScheduleCa>;

/*
 * "Enter on line 1 through line 16 the same amounts you entered on your
 * federal Schedule A (Form 1040), line 1 through line 16"
 * (ca-540-sched-ca-inst-2025::sec::line-1-through-line-16::b01). While federal
 * Schedule A files and its line 17 is blank, a line of it waits for an answer
 * (a mortgage over the debt limit, Form 4684), so column A is not complete:
 * the totals wait with it. A gap on Schedule A passes on by itself (gapsOnRead.ts).
 */
export const scheduleAWaits = (
  form: { readonly [fieldId: string]: unknown },
  info: Pick<ScheduleCaFilingInfo, "mustFile">,
): boolean =>
  info.mustFile?.["schedule-a"]?.value === true &&
  typeof form["schedule-a.0.line.17_total_itemized_deductions"] !== "number";

const TOTALS_THAT_WAIT = new Set<string>([
  "5.page2.total_itemized_17_federal",
  "5.page2.total_itemized_18_combined",
  "5.page2.total_itemized_26",
  "5.page2.total_itemized_28",
  "5.page2.total_itemized_29",
  "5.page2.total_itemized_30_standard_or_itemized",
]);

/* The totals of Part II blank while federal Schedule A waits. */
export function waitsWithScheduleA(bindings: Bindings): Bindings {
  return Object.fromEntries(
    Object.entries(bindings).map(([key, bind]) => [
      key,
      !TOTALS_THAT_WAIT.has(key) || !bind
        ? bind
        : (form: Read, info: ScheduleCaFilingInfo) =>
            scheduleAWaits(form, info) ? undefined : bind(form, info),
    ]),
  ) as Bindings;
}

/* The answers of the return that files: Form 540's, or Form 540NR's when Schedule CA (540NR) runs these rules. */
export const deductionAnswers = (info: ScheduleCaFilingInfo): DeductionAnswers =>
  info.form540Answers ?? info.form540NRAnswers;

export const partIITotalBindings: Bindings = {
  // Line 17: "Add lines 4, 7, 10, 14, 15, and 16 in columns A, B, and C" (the form).
  "5.page2.total_itemized_17_federal": (form) =>
    sumOrBlank(
      form["4.page2.medical_line4_federal"],
      form["4.page2.taxes_7_federal"],
      form["4.page2.interest_10_federal"],
      form["5.page2.charity_14_federal"],
      form["5.page2.casualty_15_federal"],
      form["5.page2.other_deductions_16_federal"],
    ),
  "5.page2.total_itemized_17_subtractions": (form) =>
    sumOrBlank(
      form["4.page2.taxes_7_subtractions"],
      form["4.page2.interest_10_subtractions"],
      form["5.page2.charity_14_subtractions"],
      form["5.page2.casualty_15_subtractions"],
      form["5.page2.other_deductions_16_subtractions"],
    ),
  "5.page2.total_itemized_17_additions": (form) =>
    sumOrBlank(
      form["4.page2.medical_line4_additions"],
      form["4.page2.taxes_7_additions"],
      form["4.page2.interest_10_additions"],
      form["5.page2.charity_14_additions"],
      form["5.page2.casualty_15_additions"],
      form["5.page2.other_deductions_16_additions"],
    ),
  // Line 18: "Combine line 17 column A less column B plus column C" (the form).
  "5.page2.total_itemized_18_combined": (form) => {
    const colA = form["5.page2.total_itemized_17_federal"];
    const colB = form["5.page2.total_itemized_17_subtractions"];
    const colC = form["5.page2.total_itemized_17_additions"];
    if (colA === undefined && colB === undefined && colC === undefined) return undefined;
    return sum(colA, colB === undefined ? 0 : -colB, colC);
  },
  // Line 26: "Add line 18 and line 25" (the form).
  "5.page2.total_itemized_26": (form) =>
    sumOrBlank(form["5.page2.total_itemized_18_combined"], form["5.page2.job_expenses_25_net"]),
  // Line 28: "Combine line 26 and line 27" (the form). Line 27 may be negative.
  "5.page2.total_itemized_28": (form) =>
    sumOrBlank(form["5.page2.total_itemized_26"], form["5.page2.other_adjustments_27_amount"]),
  /*
   * MANUAL EDIT: line 28 when federal AGI is at or under the filing-status
   * threshold, else the Itemized Deductions Worksheet
   * (ca-540-sched-ca-inst-2025::sec::line-29-california-itemized-deductions::b02).
   * Form 540 line 13 is federal AGI, form-1040 line 11b.
   */
  "5.page2.total_itemized_29": (form, info) => {
    const line28 = form["5.page2.total_itemized_28"];
    if (typeof line28 !== "number" || !info.filingStatus) return undefined;
    const federalAgi = form["form-1040.line.11b"];
    if (typeof federalAgi !== "number") return undefined;
    return caItemizedLine29({
      line28,
      federalAgi,
      filingStatus: info.filingStatus,
      scheduleALine4: form["schedule-a.0.line.4_net_medical_dental"],
      scheduleALine9: form["schedule-a.0.line.9_investment_interest"],
      scheduleALine15: form["schedule-a.0.line.15_casualty_theft_loss"],
      scheduleALine16: form["schedule-a.0.line.16_other_itemized_deductions_amount"],
      gamblingLossesOnLine16: gamblingLossesOnScheduleALine16(
        info.gamblingLosses,
        form["schedule-1.0.line.8b"],
      ),
    });
  },
  /*
   * MANUAL EDIT: line 30, the larger of line 29 and the California standard
   * deduction; the Worksheet for Dependents' amount when someone can claim
   * the filer; line 29 on a separate return whose spouse itemizes
   * (standardDeduction.ts). Form 540 line 18 reads this field.
   */
  "5.page2.total_itemized_30_standard_or_itemized": (form, info) => {
    const status = info.californiaFilingStatus ?? info.filingStatus;
    if (!status) return undefined;
    const line29 = numberOrBlank(form["5.page2.total_itemized_29"]);
    return standardOrItemized(form, status, deductionAnswers(info), line29);
  },
};
