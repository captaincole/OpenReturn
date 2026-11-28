import type { Form4563FilingInfo } from "../4563/filingInfo.js";
import type { Form8936FilingInfo } from "../8936/filingInfo.js";

/*
 * One Schedule A for each vehicle in Form 8936's cleanVehicles, in that order
 * (the copies entry in federal/index.ts). Its lines read Form 8936 Part I, so
 * it reads Form 8936's slots and Form 4563's (line 1e).
 */
export interface Form8936ScheduleAFilingInfo extends Form8936FilingInfo, Form4563FilingInfo {
  /* The copy being printed: an index into cleanVehicles; absent is copy 0. */
  form8936ScheduleACopyIndex?: number;
}
