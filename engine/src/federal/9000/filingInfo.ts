import type { BaseFilingInfo } from "../../filingInfo.js";
import type { MediaFiler } from "./lines.js";

export interface Form9000FilingInfo extends BaseFilingInfo {
  /* One copy per person who asks, the taxpayer first; empty when nobody asks. */
  form9000Filers?: MediaFiler[];
  /* Which person this copy is for (renderCopies sets it); absent means the first. */
  form9000CopyIndex?: number;
}
