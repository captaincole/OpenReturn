import type { CfcStockOwner } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8992Lines } from "./lines.js";

/* Form 8992 as its bindings and the forms that receive line 5 read it. */
export interface Form8992Figures {
  /* Whose CFC stock it is: the U.S. shareholder of the header (Schedule A's). */
  shareholder: CfcStockOwner;
  lines: Form8992Lines;
}

export interface Form8992FilingInfo extends BaseFilingInfo {
  /* Undefined when the form does not file, or while Schedule A waits for an answer. */
  form8992Figures?: Form8992Figures;
  /* Why every line is unsupported. */
  form8992Gap?: string;
}
