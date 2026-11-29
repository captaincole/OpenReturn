import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleOTotals } from "./copies.js";

export interface Form5471ScheduleOFilingInfo extends BaseFilingInfo {
  /* Every corporation's Schedule O; undefined with no foreign corporation fact. */
  form5471ScheduleO?: ScheduleOTotals;
  /* The copy being printed: an index into form5471ScheduleO.copies (the first when absent). */
  form5471ScheduleOCopyIndex?: number;
}
