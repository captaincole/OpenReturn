import type { Form8995AScheduleCFilingInfo } from "../8995-a-schedule-c/filingInfo.js";
import type { QbiFilingInfo } from "../qbi/filingInfo.js";

/*
 * Form 8995 reads the shared QBI slots (federal/qbi). Line 3 also reads the
 * stated carryforward that Schedule C (Form 8995-A)'s resolver fills.
 */
export interface Form8995FilingInfo
  extends QbiFilingInfo, Pick<Form8995AScheduleCFilingInfo, "priorYearQbiLossCarryforward"> {
  /* Line 7: the stated REIT/PTP loss carried from the prior year, positive (facts/kinds/qbiCarryforward.ts). */
  form8995PriorYearReitPtpLoss?: number;
}
