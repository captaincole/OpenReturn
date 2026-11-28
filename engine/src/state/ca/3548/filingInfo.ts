import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { OwnCreditLines } from "./lines.js";

/* One line 5 entity. A field is undefined while its answer waits. */
export interface DisabledAccessPassThroughRow {
  factKey: string;
  entityName?: string;
  entityId?: string;
  /* As stated, with cents. */
  credit?: number;
  /* The credit came through a disregarded single member LLC (ca-3548-form-2025::sec::f-limitations::b02). */
  throughDisregardedSmllc: boolean;
}

/* The facility of the header: the first business's address, or the home address. */
export interface DisabledAccessFacility {
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
}

/*
 * FTB 3548 reads its inputs here. Schedule P (540), Form 540 lines 43 to 45,
 * Schedule S line 2 and Schedule CA (540) read the form's figures through
 * creditUsed.ts and resolveInfo.ts.
 */
export interface Form3548FilingInfo extends BaseFilingInfo {
  /* Undefined while FTB 3548 does not file. */
  form3548?: {
    /* Lines 1, 3 and 4; undefined with no expenditures of the taxpayer's own business, or while they wait. */
    own?: OwnCreditLines;
    /* The return has expenditures of the taxpayer's own business. */
    hasOwnExpenditures: boolean;
    /* Why lines 1 to 4 cannot be figured. */
    gap?: string;
    /* The own business is a disregarded single member LLC. */
    ownThroughSmllc: boolean;
    /* Line 5, one entry per entity with a credit above 0 or not stated yet. */
    passThroughRows: DisabledAccessPassThroughRow[];
    /* Line 7: the carryover from 2024; undefined while it waits. */
    carryover?: number;
    facility?: DisabledAccessFacility;
  };
}
