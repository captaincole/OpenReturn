import type { UsviIncomeAllocationFactValue } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8689PartI } from "./lines.js";

export interface Form8689FilingInfo extends BaseFilingInfo {
  /* The return's answers when Form 8689 files with them; undefined otherwise (resolveInfo.ts). */
  form8689Answers?: UsviIncomeAllocationFactValue;
  /* Part I, lines 1 to 16, from the answers. */
  form8689PartI?: Form8689PartI;
}
