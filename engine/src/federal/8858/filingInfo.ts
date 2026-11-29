import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8858Copy } from "./copies.js";

export interface Form8858FilingInfo extends BaseFilingInfo {
  /* Every Form 8858 of the return (copies.ts); undefined when the form does not file. */
  form8858Copies?: Form8858Copy[];
  /* Why no copy can be figured: the form files by decision with no entity fact, or a fact is malformed. */
  form8858Gap?: string;
  /* The copy being printed: an index into form8858Copies (the first when absent). */
  form8858CopyIndex?: number;
}
