import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleLPlan } from "./plan.js";

export interface Form1118ScheduleLFilingInfo extends BaseFilingInfo {
  /* The one Schedule L (plan.ts); undefined when the form does not file or has no fact. */
  form1118ScheduleL?: ScheduleLPlan;
}
