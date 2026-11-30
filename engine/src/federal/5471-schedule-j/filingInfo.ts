import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form5471ScheduleJTotals } from "./copies.js";

export interface Form5471ScheduleJFilingInfo extends BaseFilingInfo {
  /* Every Schedule J: one per separate category of each corporation that completes it, and the TOTAL ones. */
  form5471ScheduleJ?: Form5471ScheduleJTotals;
  /* The copy being printed: an index into form5471ScheduleJ.copies (the first when absent). */
  form5471ScheduleJCopyIndex?: number;
}
