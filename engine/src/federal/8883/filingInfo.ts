import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8883Statement } from "./figures.js";

export interface Form8883FilingInfo extends BaseFilingInfo {
  /* One Form 8883 per section 338 fact, in the order recorded. */
  form8883Statements?: Form8883Statement[];
  /* Why no line can be figured: the form files by decision with no fact, or a fact is malformed. */
  form8883Gap?: string;
  /* Which copy this render prints (renderCopies sets it); absent means the first. */
  form8883CopyIndex?: number;
}
