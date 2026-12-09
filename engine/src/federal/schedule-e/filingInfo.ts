import type { RemicResidualInterestFact, RentalFactValue } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form1040FilingInfo } from "../1040/filingInfo.js";
import type { Form4797FilingInfo } from "../4797/filingInfo.js";
import type { Form4835FilingInfo } from "../4835/filingInfo.js";
import type { PassiveK1Activities } from "../8582/activities.js";
import type { PassThroughEntity } from "../passThrough/items.js";
import type { LimitContext } from "../passThrough/limits.js";

/* Part I has three columns per copy; more than three properties spill onto additional copies of page 1. */
export type PropertyColumn = "a" | "b" | "c";

/* One rental or royalty property on this return: a column on one Part I copy. */
export interface RentalProperty {
  factKey: string;
  column: PropertyColumn;
  /* Zero-based Schedule E Part I copy index (0 for the first three properties, 1 for 4–6, etc.); 0 when absent. */
  copyIndex?: number;
  value: RentalFactValue;
  /* Form 8582: a passive activity; undefined while an answer is missing. */
  passive?: boolean;
}

/*
 * Line 22 reads Form 8582's parts; the MFS caution reads living apart (the 1040
 * resolver fills it). MANUAL EDIT: lines 40 to 43 read Form 4835's amounts, and
 * line 43 each rental's Form 4797 gain or loss (totals.ts).
 */
export interface ScheduleEFilingInfo
  extends
    BaseFilingInfo,
    Pick<Form1040FilingInfo, "livedApartFromSpouseAllYear">,
    Pick<Form4797FilingInfo, "form4797Activities">,
    Pick<
      Form4835FilingInfo,
      "farmRentalInUse" | "farmRentalNet" | "farmRentalGross" | "farmRentalLine43"
    > {
  /* All Part I properties across copies, in fact order; undefined with no property. */
  rentalProperties?: RentalProperty[];
  /* Deprecated: always false now that >3 properties spill onto additional Part I copies. */
  rentalPropertiesOverflow?: boolean;
  /* The Schedule E copy being rendered; 0 (the primary copy holding totals and Parts II–V) when absent. */
  scheduleECopyIndex?: number;
  /* Line A. */
  rentalPaymentsRequire1099?: boolean;
  /* Line B. */
  rentalFiled1099s?: boolean;
  /* Line 43 and Form 8582: the taxpayer or spouse qualified as a real estate professional. */
  realEstateProfessional?: boolean;
  /* Part I is in use: a rental or royalty fact is on the return or waits (line 41 then waits on line 26). */
  partIInUse?: boolean;
  /*
   * Parts II and III: the K-1s on this return, in fact order (passThrough/items.ts).
   * Part II rows take the S corporations and partnerships; Part III the estates and trusts.
   */
  passThroughEntities?: PassThroughEntity[];
  /* What the loss limits read besides the items (passThrough/receipts.ts, limitContextOf). */
  passThroughLimitContext?: LimitContext;
  /*
   * Form 8582 Part V's K-1 rows (passThrough/form8582Rows.ts); line 22 and Form
   * 8582 read them with the properties. Undefined with no partnership K-1.
   */
  passiveK1Activities?: PassiveK1Activities;
  /*
   * Part IV: the REMIC residual interests on this return, in fact order; undefined
   * with none. Form 1040 line 15 and Form 6251 line 4 read their excess inclusion
   * (excessInclusion.ts).
   */
  remicResidualInterests?: RemicResidualInterestFact[];
}
