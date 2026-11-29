import type { BaseFilingInfo } from "../../filingInfo.js";
import type { PartnershipScheduleD } from "./lines.js";

export interface Form1065ScheduleDFilingInfo extends BaseFilingInfo {
  /* One copy for each partnership whose totals are stated; set only when the decision files the form. */
  form1065ScheduleDCopies?: PartnershipScheduleD[];
  /* Which partnership this copy is for (renderCopies sets it); absent means the first. */
  form1065ScheduleDCopyIndex?: number;
  /* Why every field is unsupported: the decision files the form, but no partnership totals are stated. */
  form1065ScheduleDGap?: string;
}
