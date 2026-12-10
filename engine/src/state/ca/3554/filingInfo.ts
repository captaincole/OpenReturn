import type { CaNewEmploymentEmployee, CaNewEmploymentHeadCount } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";

/* The business that generates the credit, every answer stated (resolveInfo.ts). */
export interface NewEmploymentBusiness {
  owner: "taxpayer" | "spouse";
  tentativeCreditReservationForAll: boolean;
  sealIndustry: boolean;
  principalBusinessActivityCode: string;
  /* Six-digit NAICS code when line C is an excluded-industry PBA roll-up code (561300, 711100, 713200). */
  naicsCode?: string;
  /* Needed for an excluded or unresolved roll-up code, or a non-SEAL relocating business without offers. */
  priorYearGrossReceipts?: number;
  /* Sexually oriented business (R&TC 17053.73(b)(14)(C)(v)(I), (b)(18)(C)(i)); disqualified even as a small business. */
  sexuallyOrientedBusiness?: boolean;
  /* Relocated into a DGA without comparable written offers to previous-location employees (R&TC 17053.73(a)(4)). */
  relocatedToDgaWithoutComparableOffers?: boolean;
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
  /* A prior-year carryover on line 23 came from a disregarded single member LLC (R&TC 17039(g)(2)). */
  carryoverThroughSmllc?: boolean;
  /*
   * The tax on each disregarded LLC's income (ca_disregarded_entity.tax_on_income,
   * ../disregardedEntityCredit.ts); undefined while it waits, or when no credit
   * came through an LLC.
   */
  llcTaxes?: number[];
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
