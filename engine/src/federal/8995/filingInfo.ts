import type { QbiFilingInfo } from "../qbi/filingInfo.js";

/* Form 8995 reads the shared QBI slots (federal/qbi). */
export interface Form8995FilingInfo extends QbiFilingInfo {
  /* Line 7: the stated REIT/PTP loss carried from the prior year, positive (facts/kinds/qbiCarryforward.ts). */
  form8995PriorYearReitPtpLoss?: number;
}
