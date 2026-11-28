import type { BaseFilingInfo } from "../../filingInfo.js";
import type { FormCopy } from "../8933/cells.js";

export interface Form8933ScheduleEFilingInfo extends BaseFilingInfo {
  form8933ScheduleECopies?: FormCopy[];
  /* The copy rendered (federal/index.ts). */
  form8933ScheduleECopyIndex?: number;
}
