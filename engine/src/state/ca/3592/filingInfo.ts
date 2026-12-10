import type { CaCreditEntityIdType } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";

/* The CEFA certificate (lines 1a and 1b). A field is undefined while its answer waits. */
export interface CollegeAccessCertificate {
  /* As stated, with cents. */
  credit?: number;
  certificateNumber?: string;
  /* The contribution was made through a disregarded single member LLC (ca-3592-form-2025::sec::d-limitations::b01). */
  throughDisregardedSmllc: boolean;
}

/* One line 2 entity. A field is undefined while its answer waits. */
export interface CollegeAccessPassThroughRow {
  factKey: string;
  entityName?: string;
  entityIdType?: CaCreditEntityIdType;
  entityId?: string;
  /* As stated, with cents. */
  credit?: number;
  /* The credit came through a disregarded single member LLC. */
  throughDisregardedSmllc: boolean;
}

/* The stated inputs of FTB 3592, checked. */
export interface CollegeAccessInputs {
  /* Lines 1a and 1b; undefined when the taxpayer has no certificate of their own. */
  certificate?: CollegeAccessCertificate;
  /* Line 2, one entry per entity with a credit above 0 or not stated yet. */
  passThroughRows: CollegeAccessPassThroughRow[];
  /* Line 4: last year's carryover; undefined while it waits. */
  carryover?: number;
  /* The prior-year carryover came from a disregarded single member LLC (R&TC 17039(g)(2)). */
  carryoverThroughDisregardedSmllc: boolean;
  /*
   * The tax on each disregarded LLC's income (ca_disregarded_entity.tax_on_income,
   * ../disregardedEntityCredit.ts); undefined while it waits, or when no
   * credit came through an LLC.
   */
  llcTaxes?: number[];
  /* Schedule CA (540) line 11 column B; undefined while it waits or when it is not asked. */
  federalCashGiftDeducted?: number;
}

/*
 * FTB 3592 reads its inputs here. Form 540 lines 43 to 45, Schedule P (540)
 * Section B2, Schedule S line 2, FTB 3801-CR and FTB 3804-CR read the credit
 * through creditUsed.ts, and Schedule CA (540) line 11 column B reads the
 * deducted contribution.
 */
export interface Form3592FilingInfo extends BaseFilingInfo {
  /* Undefined when the form does not file. */
  collegeAccess?: CollegeAccessInputs;
}
