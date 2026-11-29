import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleG1Totals } from "./arrangements.js";

export interface Form5471ScheduleG1FilingInfo extends BaseFilingInfo {
  /* Every Schedule G-1; undefined when no Form 5471 asks for one. */
  form5471ScheduleG1?: ScheduleG1Totals;
  /* The copy being printed: an index into form5471ScheduleG1.copies (the first when absent). */
  form5471ScheduleG1CopyIndex?: number;
}
