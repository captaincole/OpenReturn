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
  /** Part III line 15: the record's full months as a California resident who rented (ca_renters_credit.months_resident_and_renting). */
  caRentersCaliforniaMonths?: number;
}
