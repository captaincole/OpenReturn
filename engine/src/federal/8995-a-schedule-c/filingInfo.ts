import type { BaseFilingInfo } from "../../filingInfo.js";
import type { QbiFilingInfo } from "../qbi/filingInfo.js";

/*
 * The rows are Form 8995-A's Part I businesses; its resolver fills these slots.
 * A rental row reads its Schedule E property (passive, type, prior-year loss).
 */
export interface Form8995AScheduleCFilingInfo
  extends
    BaseFilingInfo,
    Pick<QbiFilingInfo, "qbiBusinesses" | "qbiScheduleSEFiled" | "rentalProperties" | "form461"> {
  /*
   * Line 2's stated part: last year's Schedule C (Form 8995-A) line 6 or Form
   * 8995 line 16, a positive amount (facts/kinds/qbiLossCarryforward.ts).
   * Undefined when none is stated.
   */
  priorYearQbiLossCarryforward?: number;
}
