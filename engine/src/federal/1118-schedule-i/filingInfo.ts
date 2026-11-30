import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleICopy } from "./figures.js";

export interface Form1118ScheduleIFilingInfo extends BaseFilingInfo {
  /* Every copy, one for each category with a Schedule I; undefined when the schedule does not file or waits for an answer. */
  form1118ScheduleI?: ScheduleICopy[];
  /* The copy the evaluator fills. */
  form1118ScheduleICopyIndex?: number;
}
