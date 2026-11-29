import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form5471ScheduleRTotals } from "./distributions.js";

export interface Form5471ScheduleRFilingInfo extends BaseFilingInfo {
  /* Every Schedule R page; undefined with no foreign corporation fact. */
  form5471ScheduleR?: Form5471ScheduleRTotals;
  /* The page being printed: an index into form5471ScheduleR.pages (the first when absent). */
  form5471ScheduleRPageIndex?: number;
}
