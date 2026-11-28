import type { BaseFilingInfo } from "../../filingInfo.js";
import type { FormCopy } from "../8933/cells.js";

export interface Form8933ScheduleDFilingInfo extends BaseFilingInfo {
  form8933ScheduleDCopies?: FormCopy[];
  /* The copy rendered (federal/index.ts). */
  form8933ScheduleDCopyIndex?: number;
}
