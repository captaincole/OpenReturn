/*
 * Schedule P (540NR) reads Part I the way Schedule P (540) does (the Schedule
 * P slots below, which Schedule P (540)'s resolver fills on every return), the
 * forms this return needs that the engine figures for Form 540 only (Form
 * 540NR's slot), and the stated California amounts of its own.
 */

import type { CaAmtCaliforniaAdjustmentName } from "../../../facts/index.js";
import type { Form540NRFilingInfo } from "../540nr/filingInfo.js";
import type { SchedulePFilingInfo } from "../schedule-p/filingInfo.js";

export interface ScheduleP540NRFilingInfo
  extends SchedulePFilingInfo, Pick<Form540NRFilingInfo, "formsNeededOnly540"> {
  /** Part I lines 2 and 15: a servicemember domiciled outside California is on this return (returnAnswers.ts). */
  caServicememberOutsideCa?: boolean;
  /** Part I line 2: that servicemember's military pay (ca_540nr.military_pay); undefined while not stated. */
  caMilitaryPay?: number;
  /** Part I line 19 and Part II line 28: the return owns a trade or business and the AMTI exclusion is not stated. */
  caAmtiExclusionWaits?: boolean;
  /** Part I line 7: the interest a portfolio royalty deducts on federal Schedule E. */
  royaltyInvestmentInterest?: number;
  /** Part II line 29d: the California part of the ISO spread (ca_540nr.amt_california_amount.iso_exercise_spread). */
  isoCaliforniaSpread?: number;
  /** Part II lines 29b, 29c, 29e to 29r: the stated California part of each Part I adjustment. */
  caAmtCaliforniaParts?: Partial<Record<CaAmtCaliforniaAdjustmentName, number>>;
  /** Part II line 27: the California part of the qualified taxpayer's business income. */
  caAmtiExclusionCaliforniaIncome?: number;
  /** Part II line 31: the AMT NOL carryover from California sources. */
  caAmtNolCaliforniaCarryover?: number;
  /** The residency decision (decisions.scope.ca_residency): full_year, part_year or non_resident. */
  caResidency?: string;
}
