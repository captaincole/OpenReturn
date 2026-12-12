import type { CaLambraIncomeLine, CaLambraNolCarryover } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";

/* Items B to H and Worksheet I, Section A, as stated; a field is undefined while it waits. */
export interface LambraBusiness {
  businessName?: string;
  businessAddress?: string;
  lambraName?: string;
  /* True: a sole proprietor who completes items E to H; false: an investor (items A to D). */
  operatesBusiness: boolean;
  principalBusinessActivityCode?: string;
  employees?: number;
  grossReceipts?: number;
  totalAssets?: number;
  /* Worksheet I, Section A line 4 (FTB 3807 line 2); undefined when no Section A is stated. */
  apportionment?: number;
  /* True when the business is a disregarded business entity (SMLLC), triggering R&TC § 17039(g)(2). */
  throughDisregardedEntity?: boolean;
}

/* One Worksheet I, Section B row with its column (b) settled. */
export interface LambraIncomeRow {
  line: CaLambraIncomeLine;
  amount: number;
  percentage: number;
}

/*
 * FTB 3807 reads its inputs here. Schedule P (540), Form 540 lines 43 to 45,
 * Schedule S line 2 and Schedule CA (540) line 9b3 read the form's lines
 * through the form accessor (creditUsed.ts).
 */
export interface Form3807FilingInfo extends BaseFilingInfo {
  /* The business; undefined while it waits or when the form does not file. */
  lambraBusiness?: LambraBusiness;
  /*
   * True when two or more LAMBRA businesses carry a credit or an NOL (the
   * stated count, ca_lambra.businesses_with_carryover): separate forms.
   */
  lambraMultipleBusinesses?: boolean;
  /* Worksheet I, Section B line 14; undefined while a row or Section A waits. */
  lambraBusinessIncome?: number;
  /*
   * Schedule Z line 8B column (b): as stated, less the part the taxpayer
   * states ran out (decision 3807-1); undefined while it waits.
   */
  lambraHiringCarryover?: number;
  /* The part of lambraHiringCarryover whose period ends with 2025. */
  lambraHiringEndsIn2025?: number;
  /* Earliest origination year of the hiring credit carryover, as stated. */
  lambraHiringCreditOriginationYear?: number;
  /*
   * Schedule Z line 9B column (b): as stated, 0 when its period ran out with
   * no extension, or less the part that ran out past an extension (decision
   * 3807-1); undefined while it waits.
   */
  lambraSalesUseCarryover?: number;
  /* The part of lambraSalesUseCarryover whose extended period ends with 2025. */
  lambraSalesUseEndsIn2025?: number;
  /*
   * Worksheet II lines 8a to 8m: as stated, without the losses from before
   * 2008 when their period ran out with no extension (decision 3807-1), and
   * without a loss the taxpayer designated another category in a year that
   * another NOL carryover shares (decision 3807-2); undefined while it waits.
   */
  lambraNolCarryovers?: CaLambraNolCarryover[];
  /*
   * The tax on each disregarded LLC's income (ca_disregarded_entity.tax_on_income,
   * ../disregardedEntityCredit.ts); undefined while it waits, or when the
   * business is not a disregarded entity with a credit carryover.
   */
  lambraLlcTaxes?: number[];
}
