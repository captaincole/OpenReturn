import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleI1Copy } from "./copies.js";

export interface Form5471ScheduleI1FilingInfo extends BaseFilingInfo {
  /* One Schedule I-1 per Form 5471 copy that requires it (copies.ts); undefined when the form does not file. */
  form5471ScheduleI1?: ScheduleI1Copy[];
  /* The copy being printed: an index into form5471ScheduleI1 (the first when absent). */
  form5471ScheduleI1CopyIndex?: number;
}
