import type { QbiFilingInfo } from "../qbi/filingInfo.js";

/* Parts I-IV read the shared QBI slots (federal/qbi). */
export interface Form8995AFilingInfo extends QbiFilingInfo {
  /* Line 29: the stated REIT/PTP loss carried from earlier years, positive (facts/kinds/qbiCarryforward.ts). */
  reitPtpLossCarryforward?: number;
  /* Zero-based copy index for returns with more than three Part I businesses; 0 when absent. */
  form8995ACopyIndex?: number;
}
