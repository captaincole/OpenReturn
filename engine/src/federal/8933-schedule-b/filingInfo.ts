import type { BaseFilingInfo } from "../../filingInfo.js";
import type { FormCopy } from "../8933/cells.js";

export interface Form8933ScheduleBFilingInfo extends BaseFilingInfo {
  form8933ScheduleBCopies?: FormCopy[];
  /* The copy rendered (federal/index.ts). */
  form8933ScheduleBCopyIndex?: number;
}
