import type { BaseFilingInfo } from "../../filingInfo.js";
import type { FormCopy } from "../8933/cells.js";

export interface Form8933ScheduleCFilingInfo extends BaseFilingInfo {
  form8933ScheduleCCopies?: FormCopy[];
  /* The copy rendered (federal/index.ts). */
  form8933ScheduleCCopyIndex?: number;
}
