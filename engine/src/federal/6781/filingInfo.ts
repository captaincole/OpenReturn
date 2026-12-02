import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form6781Plan } from "./plan.js";

export interface Form6781FilingInfo extends BaseFilingInfo {
  // Every line of the form, while it files (plan.ts). Schedule D lines 4 and 11 read scheduleDLine4 and scheduleDLine11.
  form6781?: Form6781Plan;
}
