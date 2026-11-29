import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form1118Figures } from "./figures.js";

export interface Form1118FilingInfo extends BaseFilingInfo {
  /* Every copy's lines; undefined when the form does not file or waits for an answer. */
  form1118?: Form1118Figures;
  /* The copy the evaluator fills: 0 is the summary copy (Part III and Schedule H). */
  form1118CopyIndex?: number;
}
