/*
 * Schedule P (540) Part III, Section B1 lines 12 to 15: columns (a) to (c) of
 * each line (sectionB1.ts). Section B1 has no column (d). The balance before
 * line 12 is line 11 column (c). A line with no credit taken is blank: "complete
 * column (a) through column (d) for each line on which you are taking a credit"
 * (ca-540-sched-p-inst-2025::sec::to-complete-part-iii::b01).
 */

import type { BindingFn, FormAccessor } from "../../../defineForm.js";
import type { Unsupported } from "../../../types.js";
import type { CreditRow } from "../3804-cr/lines.js";
import type { SchedulePFilingInfo } from "./filingInfo.js";
import { isGap, lastBalance } from "./gaps.js";
import { sectionB1Credits, sectionB1Rows, type SectionB1Line } from "./sectionB1.js";
import type { ScheduleP } from "./types.js";

type Bindings = Partial<{ [K in keyof ScheduleP]: BindingFn<ScheduleP, SchedulePFilingInfo, K> }>;
type Form = FormAccessor<ScheduleP>;

const column =
  (line: SectionB1Line, pick: (row: CreditRow) => number) =>
  (form: Form, info: SchedulePFilingInfo): number | Unsupported | undefined => {
    const credits = sectionB1Credits((fieldId) => form[fieldId], info);
    // A gap on line 11 is the gap of each line with a credit (law audit schedule-p-F6).
    const opening = lastBalance(form, ["2.part3.11_tax_balance_col_c"]);
    if (isGap(opening) && credits[line] !== null)
      return isGap(credits[line]) ? credits[line] : opening;
    const row = sectionB1Rows(credits, isGap(opening) ? undefined : opening)[line];
    if (row === null || row === undefined) return undefined;
    return isGap(row) ? row : pick(row);
  };

const available = (row: CreditRow) => row.available;
const used = (row: CreditRow) => row.used;
const balance = (row: CreditRow) => row.balance;

export const sectionB1Bindings: Bindings = {
  "2.part3.12_joint_custody_hoh_credit_amount_col_a": column(12, available),
  "2.part3.12_joint_custody_hoh_credit_used_col_b": column(12, used),
  "2.part3.12_joint_custody_hoh_tax_balance_col_c": column(12, balance),
  "2.part3.13_dependent_parent_credit_amount_col_a": column(13, available),
  "2.part3.13_dependent_parent_credit_used_col_b": column(13, used),
  "2.part3.13_dependent_parent_tax_balance_col_c": column(13, balance),
  "2.part3.14_senior_hoh_credit_amount_col_a": column(14, available),
  "2.part3.14_senior_hoh_credit_used_col_b": column(14, used),
  "2.part3.14_senior_hoh_tax_balance_col_c": column(14, balance),
  "2.part3.15_renters_credit_amount_col_a": column(15, available),
  "2.part3.15_renters_credit_used_col_b": column(15, used),
  "2.part3.15_renters_tax_balance_col_c": column(15, balance),
};
