import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8594Statement } from "./figures.js";

export interface Form8594FilingInfo extends BaseFilingInfo {
  /* One Form 8594 per acquisition fact, in the order recorded. */
  form8594Statements?: Form8594Statement[];
  /* Why no line can be figured: the form files by decision with no fact, or a fact is malformed. */
  form8594Gap?: string;
  /* Which copy this render prints (renderCopies sets it); absent means the first. */
  form8594CopyIndex?: number;
}
