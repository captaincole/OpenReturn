import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleACopy } from "./schedules.js";

export interface Form5713ScheduleAFilingInfo extends BaseFilingInfo {
  /* One per boycott, in the order the factor fact lists them; set when every amount is in. */
  form5713ScheduleACopies?: ScheduleACopy[];
  /* Why no line can be filled: no report, a malformed fact, or amounts that contradict the report. */
  form5713ScheduleAGap?: string;
  /* The copy the evaluator is filling (spec.ts copies). */
  form5713ScheduleACopyIndex?: number;
}
