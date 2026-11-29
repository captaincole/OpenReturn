import type { CaNewEmploymentEmployee, CaNewEmploymentHeadCount } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";

/* The business that generates the credit, every answer stated (resolveInfo.ts). */
export interface NewEmploymentBusiness {
  owner: "taxpayer" | "spouse";
  tentativeCreditReservationForAll: boolean;
  sealIndustry: boolean;
  principalBusinessActivityCode: string;
  /* Needed only for an excluded code; undefined otherwise. */
  priorYearGrossReceipts?: number;
  throughDisregardedSmllc: boolean;
  baseYear: string;
  firstCommencedInCaliforniaThisYear: boolean;
  /* Undefined when the business first commenced in California in 2025. */
  baseYearHeadCount?: CaNewEmploymentHeadCount;
  currentYearHeadCount: CaNewEmploymentHeadCount;
  qualifiedEmployees: CaNewEmploymentEmployee[];
}

/* One line 22 entity. A field is undefined while its answer waits. */
export interface NewEmploymentPassThroughRow {
  factKey: string;
  entityName?: string;
  entityId?: string;
  entitySosFileNumber?: string;
  /* As stated, with cents. */
  credit?: number;
  throughDisregardedSmllc: boolean;
}

/* What FTB 3554 reads; undefined pieces wait for an answer. */
export interface NewEmploymentInputs {
  /* The business fact was recorded. */
  businessStated: boolean;
  /* The business with every answer; undefined while one waits or with no business. */
  business?: NewEmploymentBusiness;
  passThroughRows: NewEmploymentPassThroughRow[];
  carryover?: number;
  recapture?: number;
}

/*
 * FTB 3554 reads its inputs here. Schedule P (540) Section A2, Form 540 lines
 * 43 to 45 and 63 and Schedule S line 2 read the credit through creditUsed.ts.
 */
export interface Form3554FilingInfo extends BaseFilingInfo {
  /* Undefined when the form does not file. */
  form3554?: NewEmploymentInputs;
}
