import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form5471ScheduleETotals } from "./copies.js";

export interface Form5471ScheduleEFilingInfo extends BaseFilingInfo {
  /* Every printed Schedule E (copies.ts); undefined with no foreign corporation fact. */
  form5471ScheduleE?: Form5471ScheduleETotals;
  /* The copy being printed: an index into form5471ScheduleE.copies (the first when absent). */
  form5471ScheduleECopyIndex?: number;
}
