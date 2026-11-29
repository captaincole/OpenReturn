import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleJFigures } from "./figures.js";

export interface Form1118ScheduleJFilingInfo extends BaseFilingInfo {
  /* Every cell; undefined when the schedule does not file or waits for an answer. */
  form1118ScheduleJ?: ScheduleJFigures;
}
