import type { BaseFilingInfo } from "../../filingInfo.js";
import type { FormCopy } from "./cells.js";

export interface Form8933FilingInfo extends BaseFilingInfo {
  /* Undefined while Form 8933 does not file, or files with no copy (a blank form). */
  form8933Copies?: FormCopy[];
  /* The copy rendered (federal/index.ts). */
  form8933CopyIndex?: number;
}
