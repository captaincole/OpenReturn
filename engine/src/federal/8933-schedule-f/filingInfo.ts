import type { BaseFilingInfo } from "../../filingInfo.js";
import type { FormCopy } from "../8933/cells.js";

export interface Form8933ScheduleFFilingInfo extends BaseFilingInfo {
  form8933ScheduleFCopies?: FormCopy[];
  /* The copy rendered (federal/index.ts). */
  form8933ScheduleFCopyIndex?: number;
}
