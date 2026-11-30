import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleKCopy } from "./figures.js";

export interface Form1118ScheduleKFilingInfo extends BaseFilingInfo {
  /* Every copy, one for each category, in the order of Form 1118's copies; undefined when the form does not file or waits. */
  form1118ScheduleK?: { copies: ScheduleKCopy[] };
  /* The copy the evaluator fills. */
  form1118ScheduleKCopyIndex?: number;
}
