import type { OtherStateTaxItem } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";

/*
 * One Schedule S: the stated answers for one other state whose tax California
 * allows a credit for. A field is undefined while its answer waits.
 */
export interface OtherStateCreditInput {
  factKey: string;
  /* Line 7's abbreviation, upper case. */
  state: string;
  /* Part I rows. */
  items?: OtherStateTaxItem[];
  /* Line 7. */
  taxPaid?: number;
  /* Line 9. */
  otherStateAdjustedGrossIncome?: number;
  /*
   * An answer the copy needs is missing: the kind of tax (DC, NH, TN), or on a
   * separate California return whether the other state's return is joint and,
   * if it is, the spouse's California income.
   */
  answersMissing?: boolean;
  /*
   * A joint other-state return with separate California returns: the
   * spouse's/RDP's California AGI. Line 7 takes this return's share of the tax.
   */
  spouseCaliforniaIncome?: number;
}

/*
 * Schedule S reads Form 540 (line 2: tax; line 4: AGI) and Schedule G-1 through
 * the form accessor. Form 540 line 43 and Schedule P (540) line 20 read
 * `otherStateCredits` to total every copy.
 */
export interface ScheduleSFilingInfo extends BaseFilingInfo {
  /* One entry per Schedule S, in the order the facts were recorded. */
  otherStateCredits?: OtherStateCreditInput[];
  /* The copy being evaluated (0 is the first state). */
  scheduleSCopyIndex?: number;
}
