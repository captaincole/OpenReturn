import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form5471ScheduleQTotals } from "./copies.js";

export interface Form5471ScheduleQFilingInfo extends BaseFilingInfo {
  /* Every Schedule Q of the return; undefined when no corporation's Form 5471 completes one. */
  form5471ScheduleQ?: Form5471ScheduleQTotals;
  /* The copy being printed: an index into form5471ScheduleQ.copies (the first when absent). */
  form5471ScheduleQCopyIndex?: number;
}
