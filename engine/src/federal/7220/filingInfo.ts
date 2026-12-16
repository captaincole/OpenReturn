import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form7220Copy } from "./copies.js";

export interface Form7220FilingInfo extends BaseFilingInfo {
  /* Every Form 7220 of the return (copies.ts); undefined while the form does not file. */
  form7220Copies?: Form7220Copy[];
  /* The copy rendered: the facilities in the order recorded, each followed by its attached copies. */
  form7220CopyIndex?: number;
}
