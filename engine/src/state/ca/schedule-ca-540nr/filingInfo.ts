/*
 * Schedule CA (540NR) runs Schedule CA (540)'s column A to C rules, so it
 * reads that schedule's slots, and Form 540NR's list of the forms figured for
 * Form 540 only. Its own slots: the Part I answers and the column E amounts.
 */

import type { CaResidencyFactValue, CaStatedAmountLine } from "../../../facts/index.js";
import type { Schedule1FilingInfo } from "../../../federal/schedule-1/filingInfo.js";
import type { Form540NRFilingInfo } from "../540nr/filingInfo.js";
import type { ScheduleCaFilingInfo } from "../schedule-ca/filingInfo.js";
import type { ScheduleD540NRFilingInfo } from "../schedule-d-540nr/filingInfo.js";
import type { ScheduleP540NRFilingInfo } from "../schedule-p-540nr/filingInfo.js";
import type { ScheduleRCaFilingInfo } from "../schedule-r-ca/filingInfo.js";

export interface ScheduleCa540NRFilingInfo
  extends
    ScheduleCaFilingInfo,
    Pick<Form540NRFilingInfo, "formsNeededOnly540" | "caResidencyStatus">,
    // Line 7a columns B and C: Schedule D (540NR) lines 12a and 12b, and its gap.
    Pick<ScheduleD540NRFilingInfo, "scheduleD540NRFigures">,
    // Column E of lines 3 and 5: Schedule R line 18b transfer, gaps and reconciliation (decision schedule-r-ca-3).
    Pick<ScheduleRCaFilingInfo, "scheduleRCaColumnE">,
    // Line 1a column B and the AGI limits: a servicemember domiciled outside California and the pay (militaryPay.ts).
    Pick<ScheduleP540NRFilingInfo, "caServicememberOutsideCa" | "caMilitaryPay">,
    // Line 21 column C: the worksheet's interest paid (militaryPay.ts).
    Pick<Schedule1FilingInfo, "studentLoanInterestPaid"> {
  /* Part I: each person's stated residency answers (facts/kinds/caResidency.ts). */
  caResidencyTaxpayer?: CaResidencyFactValue;
  caResidencySpouse?: CaResidencyFactValue;
  /* Column E: the stated California amount of each line (facts/kinds/caCaliforniaAmounts.ts). */
  californiaAmounts?: Partial<Record<CaStatedAmountLine, number>>;
  /*
   * The lines whose column E the form asks for: a document or schedule on the
   * return feeds the line (resolveInfo.ts). Another line with a column D amount
   * and no stated amount is a gap.
   */
  californiaAmountLinesAsked?: CaStatedAmountLine[];
}
