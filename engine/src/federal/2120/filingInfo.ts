import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form2120Copy } from "./lines.js";

export interface Form2120FilingInfo extends BaseFilingInfo {
  /* One copy for each qualifying relative claimed under a multiple support agreement. */
  form2120Copies?: Form2120Copy[];
  /* Which relative this copy is for (renderCopies sets it); absent means the first. */
  form2120CopyIndex?: number;
}
