import type { BaseFilingInfo } from "../../../filingInfo.js";

/* The SIC code, items B to H and Worksheet I, Section A, as stated; a field is undefined while it waits. */
export interface MeaBusiness {
  sicCode?: string;
  businessName?: string;
  businessAddress?: string;
  meaName?: string;
  /* True: a sole proprietor who completes items E to H; false: an investor (items A to D). */
  operatesBusiness: boolean;
  principalBusinessActivityCode?: string;
  employees?: number;
  grossReceipts?: number;
  totalAssets?: number;
  /* Worksheet I, Section A line 4 (FTB 3808 line 2); undefined when no Section A is stated. */
  apportionment?: number;
  throughDisregardedEntity: boolean;
}

/*
 * FTB 3808 reads its inputs here. Schedule P (540), Form 540 lines 43 to 45
 * and Schedule S line 2 read the form's credit through creditUsed.ts.
 */
export interface Form3808FilingInfo extends BaseFilingInfo {
  /* The business; undefined while it waits or when the form does not file. */
  meaBusiness?: MeaBusiness;
  /* Worksheet I, Section B line 14; undefined while a row or Section A waits. */
  meaBusinessIncome?: number;
  /*
   * Schedule Z line 6B column (b): as stated, less the part the taxpayer
   * states ran out before 2025 (decision ca-1); undefined while it or its
   * parts wait.
   */
  meaHiringCarryover?: number;
  /* The part of meaHiringCarryover whose period ends with 2025. */
  meaHiringEndsIn2025?: number;
}
