import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8283Copy } from "./copies.js";

export interface Form8283FilingInfo extends BaseFilingInfo {
  /* The return's Forms 8283: each one's Section A rows and Section B page (copies.ts buildCopies). */
  form8283Copies?: Form8283Copy[];
  /* Which form this copy is (renderCopies sets it); absent means the first. */
  form8283CopyIndex?: number;
}
