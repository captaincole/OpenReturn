import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8997Lines } from "./lines.js";

export interface Form8997FilingInfo extends BaseFilingInfo {
  /* The printed form; undefined when it does not file or with a gap. */
  form8997?: Form8997Lines;
  /* Why every line of the form is unsupported (a fact that cannot fill its rows). */
  form8997Gap?: string;
  /*
   * Schedule D's question, "Did you dispose of any investment(s) in a qualified
   * opportunity fund during the tax year?" Undefined when nothing answers it.
   */
  qofDisposal?: boolean;
  /*
   * Why Schedule D line 3 (short-term) or line 10 (long-term) cannot be figured:
   * the Form 8949 rows with code Z or Y that the engine does not print.
   */
  qofScheduleDGaps?: { shortTerm?: string; longTerm?: string };
}
