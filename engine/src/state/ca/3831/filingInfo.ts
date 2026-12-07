import type {
  CaHomelessHiringIndividual,
  CaHomelessHiringWagesDeductedOn,
} from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";

/* The business that employs the eligible individuals, every answer stated (resolveInfo.ts). */
export interface HomelessHiringBusiness {
  owner: "taxpayer" | "spouse";
  wagesDeductedOn: CaHomelessHiringWagesDeductedOn;
  throughDisregardedSmllc: boolean;
  paysAtLeast120PercentMinimumWage?: boolean;
  wagesSubjectToUicWithholding?: boolean;
  eligibleIndividuals: CaHomelessHiringIndividual[];
}

/* One line 2 entity. A field is undefined while its answer waits. */
export interface HomelessHiringPassThroughRow {
  factKey: string;
  entityName?: string;
  entityId?: string;
  entitySosFileNumber?: string;
  /* As stated, with cents. */
  credit?: number;
  throughDisregardedSmllc: boolean;
  fromPassiveActivity: boolean;
}

/* What FTB 3831 reads; undefined pieces wait for an answer. */
export interface HomelessHiringInputs {
  /* The business fact was recorded. */
  businessStated: boolean;
  /* The business with every answer; undefined while one waits or with no business. */
  business?: HomelessHiringBusiness;
  passThroughRows: HomelessHiringPassThroughRow[];
  carryover?: number;
}

/*
 * FTB 3831 reads its inputs here. Schedule P (540) Section A2, Form 540 lines
 * 43 to 45, Schedule S line 2 and Schedule CA (540) read the credit through
 * creditUsed.ts and deductionReduction.ts.
 */
export interface Form3831FilingInfo extends BaseFilingInfo {
  /* Undefined when the form does not file. */
  form3831?: HomelessHiringInputs;
}
