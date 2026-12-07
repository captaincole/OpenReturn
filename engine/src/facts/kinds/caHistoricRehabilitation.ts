/*
 * FTB 3835, the State Historic Rehabilitation Tax Credit: 20% or 25% of the
 * qualified rehabilitation expenditures of a certified historic structure,
 * or, for an individual, of a qualified residence, "allocated and certified by
 * the California Tax Credit Allocation Committee (CTCAC)"
 * (ca-3835-inst-2025::sec::important-information::b01). "You must receive a
 * tax credit allocation confirmation number from the CTCAC prior to claiming
 * the credit" (::important-information::b02). The CTCAC allocation is a
 * letter, not an FTB form, so its amount and number are stated answers.
 *
 * The facts state the credit, never the expenditures: the federal
 * rehabilitation credit (Form 3468 Part VII) states its own costs on its
 * property fact, so no cost is stated twice.
 *
 * Three inputs: the allocation behind this return's FTB 3835 (the header and
 * line 1 or line 2), last year's carryover for the same confirmation number
 * (line 3), and a recapture event (line 7).
 */

import type { CaCreditEntityIdType } from "./caCollegeAccessCredit.js";

/* The allocation one FTB 3835 reports: "a separate form FTB 3835 for each number" (::specific-line-instructions::b02). */
export interface CaHistoricRehabAllocationFactValue {
  /* "Tax credit allocation confirmation number" from the CTCAC, or as the Schedule K-1 reports it. */
  confirmationNumber: string;
  /*
   * Who generated the credit: the taxpayer or the spouse (their own CTCAC
   * allocation, line 1) or a pass-through entity (its Schedule K-1 (100S,
   * 541, 565 or 568), line 2).
   */
  generatedBy: "taxpayer" | "spouse" | "pass_through_entity";
  /* The entity's name, number type and number; only with generatedBy "pass_through_entity". */
  entityName?: string;
  entityIdType?: CaCreditEntityIdType;
  entityId?: string;
  /*
   * The 2025 credit: the CTCAC allocation (line 1) or the K-1 share (line
   * 2). 0 when the credit was first claimed on an earlier return: "The credit
   * must be claimed in the first taxable year in which the structure is placed
   * into service" (::important-information::b02); later years carry it (line 3).
   */
  currentYearCredit: number;
  /*
   * The structure is the taxpayer's qualified residence, "a taxpayer's
   * principal residence ... owned and occupied by an individual taxpayer"
   * (::b-definitions::b01). False: a certified historic structure.
   */
  qualifiedResidence: boolean;
  /*
   * Whether the taxpayer was already allowed a qualified residence State
   * Historic Rehabilitation Tax Credit in any of the nine preceding taxable
   * years (2022–2024 for TY 2025): the qualified residence credit is allowed
   * "once every ten taxable years" (ca-3835-inst-2025::sec::important-information::b02;
   * R&TC section 17053.91(a)(3)(A)). Asked only for an own qualified residence
   * allocation with a current-year credit above 0.
   */
  priorResidenceCreditInLastNineYears?: boolean;
  /*
   * The structure is used in a trade or business or held for rent (a
   * certified historic structure the taxpayer owns directly). Asked only for
   * an allocation of the taxpayer's own that is not a qualified residence.
   */
  businessOrRentalUse?: boolean;
  /* The credit came through a single member LLC that California disregards (::c-limitations::b01). */
  throughDisregardedSmllc?: boolean;
  /* The return has another confirmation number too, which needs its own FTB 3835. */
  hasOtherConfirmationNumbers?: boolean;
}

/* Line 7: an event that recaptures the credit (ca-3835-inst-2025::sec::line-7-credit-recapture::b01). */
export interface CaHistoricRehabRecaptureFactValue {
  /*
   * "residence_not_principal": the taxpayer did not use the qualified
   * residence as their principal residence within two years after the
   * rehabilitation. "disposition": the building was disposed of, or stopped
   * qualifying, the IRC section 50(a) rule the instructions name.
   */
  event: "residence_not_principal" | "disposition";
  /* The credit earlier returns took for this confirmation number (their line 5a), as stated. */
  creditAllowed: number;
  /* The day the structure was placed in service: YYYY-MM-DD. Needed for "disposition". */
  placedInService?: string;
  /* The day of the disposition or the day it stopped qualifying: YYYY-MM-DD. Needed for "disposition". */
  eventDate?: string;
}

export const CA_HISTORIC_REHAB_KEYS = {
  /* A CaHistoricRehabAllocationFactValue. Absent: no FTB 3835. */
  allocation: "ca_historic_rehab.allocation",
  /*
   * Line 3: "Enter the amount of credit carryover from prior years"
   * (::line-3-credit-carryover-from-prior-years::b01), last year's line 6 for
   * the same confirmation number, the part still inside its eight years
   * (::e-carryover::b01), before any current-year disposition recapture
   * adjustment under IRC section 50(a)(5). A number; 0 when none.
   */
  carryover: "prior_year.ca_historic_rehab_credit_carryover",
  /* A CaHistoricRehabRecaptureFactValue. Absent: no recapture event in 2025. */
  recapture: "ca_historic_rehab.recapture",
} as const;
