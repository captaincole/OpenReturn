import type { BaseFilingInfo } from "../../filingInfo.js";
import type { FormTFigures } from "./figures.js";
import type { Line24dReceipt } from "./reforestation.js";

export interface FormTTimberFilingInfo extends BaseFilingInfo {
  /* Every part of the form; undefined with no timber fact. */
  formT?: FormTFigures;
  /* The copy a binding fills (copies.ts); 0 on the first. */
  formTCopyIndex?: number;
  /* Schedule 1 line 24d from the Part IV properties held for investment. */
  formTLine24d?: Line24dReceipt;
}
