import type {
  RdpAdjustmentLine,
  RdpPartnerCaliforniaValue,
  RdpPartnerReturnValue,
} from "../../../facts/index.js";
import type { Schedule1FilingInfo } from "../../../federal/schedule-1/filingInfo.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { RdpMode } from "./lines.js";

/* What the worksheet reads besides this filing's own computed lines (resolveInfo.ts). */
export interface ScheduleRdpScope {
  mode: RdpMode;
  /* The other partner's own federal return (facts/kinds/caRdp.ts); joint only. */
  partner?: RdpPartnerReturnValue;
  /* The column C adjustments the couple states. */
  stated: Partial<Record<RdpAdjustmentLine, number>>;
  /* The stated lines this filing must answer; column D waits for each. */
  required: RdpAdjustmentLine[];
  /*
   * The other partner's California amounts (facts/kinds/caRdpPartnerCalifornia.ts);
   * joint only, and only when complete. Form 540 and Schedule CA (540) wait
   * without it.
   */
  partnerCalifornia?: RdpPartnerCaliforniaValue;
  /*
   * A separate return with no Form 8958: whether this filing's federal return
   * already reports its half of the couple's community income
   * (facts/kinds/caRdp.ts, RDP_COMMUNITY_INCOME_SPLIT_KEY). Absent when Form
   * 8958 files or the return is joint.
   */
  communityIncome?: "split" | "not_split" | "waits";
}

/*
 * Line 21 for the couple starts from this filing's 1098-E interest and its own
 * line 21 gaps (federal/schedule-1/studentLoanInterest.ts).
 */
export interface ScheduleRdpFilingInfo
  extends
    BaseFilingInfo,
    Pick<
      Schedule1FilingInfo,
      "studentLoanInterestPaid" | "studentLoanBox2Checked" | "studentLoanClaimedAsDependent"
    > {
  /* Set while the worksheet files. */
  scheduleRdp?: ScheduleRdpScope;
}
