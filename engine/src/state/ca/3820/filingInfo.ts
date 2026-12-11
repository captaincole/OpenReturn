import type { CaHighRoadCannabisLicenseType } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { WorksheetIInput } from "./lines.js";

/* One Worksheet I row. A field is undefined while its answer waits. */
export interface HighRoadCompensationRow {
  factKey: string;
  employeeName?: string;
  /* The calendar year of the period; undefined while a date waits. */
  periodYear?: number;
  /* Columns (c) to (g); undefined while an amount waits. */
  input?: WorksheetIInput;
}

/* The schedule that deducts the qualified expenditures: Schedule C or Schedule F. */
export type HighRoadDeductedOn = "schedule_c" | "schedule_f";

/* The business's own form: Part I items A to E and Part II lines 1 to 3. */
export interface HighRoadOwnForm {
  /* The business fact's key; undefined when only a carryover puts the form on the return. */
  factKey?: string;
  licenseName?: string;
  licenseType?: CaHighRoadCannabisLicenseType;
  licenseNumber?: string;
  obtainedTcr?: boolean;
  tcrConfirmationNumber?: string;
  /* A TCR and the benefits a qualified taxpayer provides; undefined while an answer waits. */
  qualified?: boolean;
  /* Worksheet I, the rows of the business's full-time employees. */
  rows: HighRoadCompensationRow[];
  /* Lines 2 and 3 as stated, with cents; undefined while they wait. */
  safety?: number;
  /* Line 2 includes capitalized safety equipment requiring an FTB 3885A basis adjustment. */
  safetyIncludesCapitalized?: boolean;
  /* With it: the capitalized part of line 2, with cents; undefined while it waits. */
  safetyCapitalized?: number;
  workforce?: number;
  /* The business is a disregarded single member LLC. */
  throughSmllc: boolean;
  /* Where the expenditures were deducted, from the FTB 4197 activity; undefined while it waits. */
  deductedOn?: HighRoadDeductedOn;
  /* Line 8: the 2024 FTB 3820 line 11 of this form; undefined while it waits. */
  carryover?: number;
}

/* One form for one Schedule K-1. A field is undefined while its answer waits. */
export interface HighRoadPassThroughForm {
  factKey: string;
  entityName?: string;
  licenseNumber?: string;
  tcrConfirmationNumber?: string;
  /* Line 7, with cents. */
  credit?: number;
  /* Line 8. */
  carryover?: number;
  passive: boolean;
}

/*
 * FTB 3820 reads its inputs here. Schedule P (540) Section A2, Form 540 lines
 * 43 to 45, Schedule S line 2, Schedule CA (540) lines 3, 5 and 6 and FTB
 * 4197 read them through creditUsed.ts and deductionReduction.ts.
 */
export interface Form3820FilingInfo extends BaseFilingInfo {
  /* The business's own form; undefined when it does not file. */
  highRoadOwn?: HighRoadOwnForm;
  /* One form for each Schedule K-1, in the order recorded; empty when none. */
  highRoadPassThrough?: HighRoadPassThroughForm[];
  /* The copy being filled: the own form first, then one for each K-1; undefined is the first. */
  form3820CopyIndex?: number;
}
