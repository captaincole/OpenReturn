import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8873Copy } from "./figures.js";

export interface Form8873FilingInfo extends BaseFilingInfo {
  /* One Form 8873 for each fact, in the order recorded; undefined when the form does not file. */
  form8873Copies?: Form8873Copy[];
  /* The copy a printed form shows (spec.ts copies); absent is the first. */
  form8873CopyIndex?: number;
}
