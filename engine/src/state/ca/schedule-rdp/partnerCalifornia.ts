/*
 * A joint California return of registered domestic partners: Form 540 and
 * Schedule CA (540) compute it from this filing's own amounts and the other
 * partner's stated California amounts (facts/kinds/caRdpPartnerCalifornia.ts).
 * Before a line computes, the return must pass four checks, in this order:
 * the worksheet files, the California return is joint, no other California
 * form that figures from one person's facts files, and the partner's amounts
 * are stated.
 */

import type { RdpPartnerCaliforniaValue } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { PartAmount } from "../../../lineAmount.js";
import { roundDollars } from "../../../money.js";
import type { ScheduleRdpFilingInfo } from "./filingInfo.js";
import { filesScheduleRdp, isRdpFiling, partnerGapFormsFiling } from "./rdpFiling.js";

/* Schedule RDP decided not to file: Form 540 line 13 is already a gap (540/taxableIncome.ts). */
export const RDP_WITHOUT_WORKSHEET =
  "An RDP filing with Schedule RDP decided not to file: the couple's federal AGI (Form 540 line 13) is not figured, so this line is not either.";

/*
 * Married/RDP filing separately: each partner reports half of the community
 * income, which no fact holds (QUESTIONS.md, "Should we do this now", item 10).
 */
export const RDP_SEPARATE_RETURN =
  "An RDP filing as married/RDP filing separately: the separate return splits the partners' community income under California law, which the engine does not figure; only the header, the exemptions, line 13 and line 32 are figured.";

/* Schedule RDP files by the explicit decision while the California status is not an RDP status (a former RDP). */
export const RDP_WORKSHEET_WITHOUT_RDP_STATUS =
  "Schedule RDP files while the California filing status is neither married/RDP filing jointly nor separately (a former RDP): the California lines after line 13 are not figured for such a return yet.";

/* The other forms' amounts are gaps on an RDP filing (rdpFiling.ts, withRdpPartnerGaps). */
export const rdpOtherFormsGap = (formIds: readonly string[]): string =>
  `An RDP filing on which other California forms file (${formIds.join(", ")}): the engine figures them from this filing's facts alone, not the couple's, so the joint return's amounts that depend on them are not figured.`;

export type RdpJointReturn =
  | { kind: "not_rdp" }
  | { kind: "gap"; reason: string }
  | { kind: "waits" }
  | { kind: "ready"; partner: RdpPartnerCaliforniaValue };

/*
 * Schedule P (540) reads Form 540 and Schedule CA (540) and sends back only
 * the AMT (Form 540 line 61) and the credit limits (lines 40 to 48): the
 * lines before line 40, and Schedule CA, do not read it. It files whenever
 * the federal return itemizes (schedule-p/resolveInfo.ts).
 */
export const SCHEDULE_P = "schedule-p";

/*
 * Where an RDP filing's joint return stands; "not_rdp" on every other return.
 * `notRead` names the gapped forms that the asking line does not read.
 */
export function rdpJointReturn(
  info: BaseFilingInfo,
  notRead: readonly string[] = [],
): RdpJointReturn {
  if (!isRdpFiling(info)) return { kind: "not_rdp" };
  if (!filesScheduleRdp(info)) return { kind: "gap", reason: RDP_WITHOUT_WORKSHEET };
  const scope = (info as ScheduleRdpFilingInfo).scheduleRdp;
  if (info.californiaFilingStatus === "married_filing_separately") {
    return { kind: "gap", reason: RDP_SEPARATE_RETURN };
  }
  if (scope?.mode !== "joint") return { kind: "gap", reason: RDP_WORKSHEET_WITHOUT_RDP_STATUS };
  const others = partnerGapFormsFiling(info).filter((formId) => !notRead.includes(formId));
  if (others.length > 0) return { kind: "gap", reason: rdpOtherFormsGap(others) };
  return scope.partnerCalifornia
    ? { kind: "ready", partner: scope.partnerCalifornia }
    : { kind: "waits" };
}

/*
 * The partner's stated California amounts on a joint RDP filing; undefined on
 * every other return. The form's wrapper decides first whether the line
 * computes (rdpJointReturn).
 */
export function partnerCaliforniaOf(info: BaseFilingInfo): RdpPartnerCaliforniaValue | undefined {
  if (!isRdpFiling(info) || !filesScheduleRdp(info)) return undefined;
  const scope = (info as ScheduleRdpFilingInfo).scheduleRdp;
  return scope?.mode === "joint" ? scope.partnerCalifornia : undefined;
}

/* A stated amount as a part of a line: "none" when absent or 0, else whole dollars. */
export const statedPart = (amount: number | undefined): PartAmount =>
  amount === undefined || amount === 0 ? "none" : roundDollars(amount);

/* The partner's part of a Form 540 line: "none" on every return that is not a ready joint RDP filing. */
export const partnerPart = (
  info: BaseFilingInfo,
  pick: (partner: RdpPartnerCaliforniaValue) => number | undefined,
): PartAmount => {
  const partner = partnerCaliforniaOf(info);
  return partner === undefined ? "none" : statedPart(pick(partner));
};
