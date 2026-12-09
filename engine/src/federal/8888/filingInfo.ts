import type { BaseFilingInfo } from "../../filingInfo.js";
import type { RefundAccount } from "./accounts.js";

export interface Form8888FilingInfo extends BaseFilingInfo {
  /*
   * Two or more refund deposit accounts are stated and Form 8379 does not file:
   * whoFilesByLines.ts then decides from Form 1040 line 35a.
   */
  form8888MayFile?: boolean;
  /*
   * The accounts that split the refund, in the order of their lines; undefined
   * while the form waits for an answer (an account missing or not usable).
   */
  form8888Accounts?: RefundAccount[];
}
