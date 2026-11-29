import type { InternationalBoycottReportValue } from "../../facts/kinds/internationalBoycott.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { OperationRow, RequestRow } from "./lines.js";

/* The report, read once from its fact, with its table rows (lines.ts). */
export interface Form5713Report {
  key: string;
  value: InternationalBoycottReportValue;
  /* Lines 8, 9 and 10, in the order recorded. */
  line8Rows: OperationRow[];
  line9Rows: OperationRow[];
  line10Rows: OperationRow[];
  /* Line 13b. */
  line13bRows: RequestRow[];
}

export interface Form5713FilingInfo extends BaseFilingInfo {
  /* Set when the form files with a well-formed fact. */
  form5713?: Form5713Report;
  /* Why no line can be filled: no fact, a malformed fact, or a spouse on a return that is not joint. */
  form5713Gap?: string;
}
