import type { QbiFilingInfo } from "../qbi/filingInfo.js";

/*
 * The columns are Form 8995-A's Part I SSTBs; Form 8995-A's resolver fills the
 * QBI slots. Part II reads qualifiedPtpIncomeGap.
 */
export interface Form8995AScheduleAFilingInfo extends QbiFilingInfo {
  /* Why Part II (an SSTB that is a PTP) is a gap: a K-1 reports qualified PTP income. */
  qualifiedPtpIncomeGap?: string;
}
