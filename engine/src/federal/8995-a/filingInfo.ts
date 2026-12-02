import type { QbiFilingInfo } from "../qbi/filingInfo.js";

/* Parts I-IV read the shared QBI slots (federal/qbi). */
export interface Form8995AFilingInfo extends QbiFilingInfo {
  /* Line 29: the stated REIT/PTP loss carried from earlier years, positive (facts/kinds/qbiCarryforward.ts). */
  reitPtpLossCarryforward?: number;
}
