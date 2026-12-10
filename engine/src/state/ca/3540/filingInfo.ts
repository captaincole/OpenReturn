import type { BaseFilingInfo } from "../../../filingInfo.js";

/* One Part I credit: its code and column (c). The carryover is undefined while it waits. */
export interface RepealedCreditRow {
  factKey: string;
  code: string;
  /* As stated; column (c) rounds it. */
  carryover?: number;
  /* True when this carryover came from a disregarded single member LLC (R&TC 17039(g)(2)). */
  throughDisregardedEntity?: boolean;
  /* Optional origination year stated for a finite-carryover credit. */
  originationYear?: number;
  /* Optional final carryover year stated when prior limitation years extended the period. */
  extendedThroughYear?: number;
  /* Its own period ended before 2025, and the answer on an earlier limitation waits (expiry.ts). */
  expiryWaits?: boolean;
}

/* One Part II line's stated inputs; a field is undefined while it waits. */
export interface FarmworkerHousingRecapture {
  totalCreditClaimed?: number;
  monthsOperated?: number;
}

export interface EnvironmentalCreditRecapture {
  totalCreditClaimed?: number;
  yearsRemaining?: number;
}

/*
 * FTB 3540 reads its inputs here. Schedule P (540) Sections A2 and B2, Form
 * 540 lines 43 to 45 and 63, Schedule S line 2, FTB 3801-CR and FTB 3804-CR
 * read them through creditUsed.ts.
 */
export interface Form3540FilingInfo extends BaseFilingInfo {
  /* Part I, one entry per code with a carryover above 0 or not stated yet, in the order of use; populated whenever a California return files (or FTB 3540 files) so Schedule P can apply Part I under the Schedule P exception. */
  repealedCredits?: RepealedCreditRow[];
  /*
   * The tax on each disregarded LLC's income (ca_disregarded_entity.tax_on_income,
   * ../disregardedEntityCredit.ts); undefined while it waits, or when no
   * carryover came through an LLC.
   */
  repealedLlcTaxes?: number[];
  /* A California passive orphan drug credit (FTB 3801-CR, code 185) is on the return too. */
  passiveOrphanDrugCredit?: boolean;
  /* Line 2a; undefined with no recapture. */
  farmworkerHousingRecapture?: FarmworkerHousingRecapture;
  /* Line 2b; undefined with no recapture. */
  environmentalCreditRecapture?: EnvironmentalCreditRecapture;
}
