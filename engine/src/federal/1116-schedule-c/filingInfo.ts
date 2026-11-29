import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleCCopy } from "./plan.js";

export interface Form1116ScheduleCFilingInfo extends BaseFilingInfo {
  /* One Schedule C for each category (plan.ts); empty or absent when the form does not file. */
  form1116ScheduleC?: ScheduleCCopy[];
  /* The copy being rendered; 0 when absent. */
  form1116ScheduleCCopyIndex?: number;
}
