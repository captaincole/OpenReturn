import type { CaCreditEntityIdType } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";

/* One credit agreement of the taxpayer's own (line 1a or 1b). A field is undefined while its answer waits. */
export interface CompetesAgreement {
  factKey: string;
  agreementNumber?: string;
  /* As stated, with cents. */
  creditEarned?: number;
  milestonesFromMoreThanOneYear?: boolean;
  throughDisregardedSmllc: boolean;
}

/* One line 4a entity. A field is undefined while its answer waits. */
export interface CompetesPassThroughRow {
  factKey: string;
  entityName?: string;
  entityIdType?: CaCreditEntityIdType;
  entityId?: string;
  agreementNumber?: string;
  yearEarned?: number;
  /* As stated, with cents. */
  credit?: number;
  throughDisregardedSmllc: boolean;
}

/* One carryover row (line 6 and Part IV), checked. */
export interface CompetesCarryover {
  agreementNumber: string;
  yearEarned: number;
  /* As stated, with cents; above 0. */
  amount: number;
  throughDisregardedSmllc: boolean;
}

/* Part III, checked: line 10b is at most line 10a. */
export interface CompetesRecapture {
  recaptured: number;
  previouslyUsed: number;
}

/* The stated inputs of FTB 3531, checked. */
export interface CompetesInputs {
  /* Lines 1a and 1b, one entry per agreement with a credit above 0 or not stated yet. */
  agreements: CompetesAgreement[];
  /* Line 4a, one entry per entity with a credit above 0 or not stated yet. */
  passThroughRows: CompetesPassThroughRow[];
  /* Line 6: the rows above 0; undefined while the answer waits. */
  carryovers?: CompetesCarryover[];
  /* Part III; undefined with no recapture or while it waits (recaptureWaits). */
  recapture?: CompetesRecapture;
  /* A recapture fact exists but is not complete: Form 540 line 64 waits for it. */
  recaptureWaits: boolean;
  /*
   * The answer prior_year.ca_business_credit_limitation_denied; undefined while
   * it waits or with no row earned before 2019. A false answer takes the rows
   * earned before 2019 out of the lists above (resolveInfo.ts).
   */
  creditLimitDenied?: boolean;
  /*
   * The tax on each disregarded LLC's income (ca_disregarded_entity.tax_on_income,
   * ../disregardedEntityCredit.ts); undefined while it waits, or when no
   * credit came through an LLC.
   */
  llcTaxes?: number[];
}

/*
 * FTB 3531 reads its inputs here. Form 540 lines 43 to 45 and 63, Schedule P
 * (540) Section B2, Schedule S line 2, FTB 3592, FTB 3835, FTB 3503, FTB
 * 3540, FTB 3801-CR and FTB 3804-CR read the credit through creditUsed.ts.
 */
export interface Form3531FilingInfo extends BaseFilingInfo {
  /* Undefined when the form does not file. */
  competes?: CompetesInputs;
}
