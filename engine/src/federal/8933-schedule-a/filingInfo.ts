import type { BaseFilingInfo } from "../../filingInfo.js";
import type { FormCopy } from "../8933/cells.js";

export interface Form8933ScheduleAFilingInfo extends BaseFilingInfo {
  form8933ScheduleACopies?: FormCopy[];
  /* The copy rendered (federal/index.ts). */
  form8933ScheduleACopyIndex?: number;
}
