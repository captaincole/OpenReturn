import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form5471Totals } from "./corporations.js";

export interface Form5471FilingInfo extends BaseFilingInfo {
  /* Every foreign corporation's Form 5471; undefined with no foreign corporation fact. */
  form5471?: Form5471Totals;
  /* The copy being printed: an index into form5471.copies (the first when absent). */
  form5471CopyIndex?: number;
}
