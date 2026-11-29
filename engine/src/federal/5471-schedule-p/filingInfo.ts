import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form5471SchedulePTotals } from "./copies.js";

export interface Form5471SchedulePFilingInfo extends BaseFilingInfo {
  /* Every Schedule P; undefined with no Form 5471 copy that needs one. */
  form5471ScheduleP?: Form5471SchedulePTotals;
  /* The copy being printed: an index into form5471ScheduleP.copies (the first when absent). */
  form5471SchedulePCopyIndex?: number;
}
