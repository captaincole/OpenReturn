import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleHCopy } from "./corporations.js";

export interface Form5471ScheduleHFilingInfo extends BaseFilingInfo {
  /* Every separate Schedule H of the return (corporations.ts); undefined with none. */
  form5471ScheduleH?: ScheduleHCopy[];
  /* The copy being printed: an index into form5471ScheduleH (the first when absent). */
  form5471ScheduleHCopyIndex?: number;
}
