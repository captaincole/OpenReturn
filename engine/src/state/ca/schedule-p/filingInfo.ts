/*
 * Schedule P (540) reads the 540 and Schedule CA through the form accessor. The
 * adjustments and preferences the taxpayer states (not on any form) come through
 * these slots.
 */

import type {
  CaAmtAdjustmentName,
  CaAmtiExclusionFactValue,
  CaHouseholdCreditsFactValue,
  CaRentersCreditFactValue,
} from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { ScheduleSFilingInfo } from "../schedule-s/filingInfo.js";

/* Part III line 20 totals every Schedule S (otherStateCredits). */
export interface SchedulePFilingInfo
  extends BaseFilingInfo, Pick<ScheduleSFilingInfo, "otherStateCredits"> {
  /** Part I line 10: the incentive stock option spread (the Forms 3921, else amt.iso_exercise_spread). */
  isoExerciseSpread?: number;
  /** Forms 3921 are on file and the shares were sold in the year of exercise: line 10 is not handled. */
  isoSharesSoldInYear?: boolean;
  /** The federal return itemizes (decisions.itemize_vs_standard): who files on an RDP filing (rdpWhoFiles.ts). */
  itemizesFederally?: boolean;
  /** Part I line 7: last year's AMT FTB 3526 line 7 (investment_interest.ca_amt_disallowed_carryover). */
  caAmtDisallowedInterestCarryover?: number;
  /** Part I lines 4, 6, 8, 9, 11, 12 and 13a to 13l: the stated adjustments (ca_amt.adjustment.*). */
  caAmtAdjustments?: Partial<Record<CaAmtAdjustmentName, number>>;
  /** Part I line 17: the qualified taxpayer's receipts and business income (ca_amt.amti_exclusion). */
  caAmtiExclusion?: CaAmtiExclusionFactValue;
  /** Part I line 20: the AMT NOL carryover to 2025 (ca_amt.nol_carryover). */
  caAmtNolCarryover?: number;
  /**
   * Part II line 22: one of the three conditions under "Certain Children Under
   * Age 24" applies, the return is not joint and a parent is alive, so the
   * Exemption Worksheet lines 7 to 10 apply.
   */
  childExemptionLimited?: boolean;
  /** Part I line 13c waits: an installment sale in its spans of dates and no stated amount (installmentSales.ts). */
  installmentSalesWaits?: boolean;
  /** Part II line 22 waits: an answer the child's limit needs is missing. */
  childExemptionWaits?: boolean;
  /** Part III lines 12 to 14: the stated household credit answers (ca_household_credits.qualification). */
  caHouseholdCredits?: CaHouseholdCreditsFactValue;
  /** Part III line 15: the Nonrefundable Renter's Credit Qualification Record (ca_renters_credit.record). */
  caRentersCreditRecord?: CaRentersCreditFactValue;
  /** Renter's credit question 4: someone can claim the taxpayer (or, on a joint return, the spouse) as a dependent. */
  caRentersClaimable?: boolean;
}
