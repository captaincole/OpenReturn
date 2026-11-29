import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8866Plan } from "./plan.js";

/*
 * The Form 8866 of the return (plan.ts) and the copy being printed. Schedule 2
 * line 17n reads the plan's net interest owed (results.ts).
 */
export interface Form8866FilingInfo extends BaseFilingInfo {
  /* Undefined when the form does not file, or files by decision with no look-back fact yet. */
  form8866?: Form8866Plan;
  form8866CopyIndex?: number;
}
