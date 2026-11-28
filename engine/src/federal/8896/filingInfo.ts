import type { BaseFilingInfo } from "../../filingInfo.js";
import type { OwnCreditLines } from "./lines.js";

/* Line 7: whole dollars, or why the engine cannot place a credit. */
export type PassThroughLowSulfurCredits = { amount: number } | { gap: string };

export interface Form8896Figures {
  /* The return has a claimed facility of its own: lines 1 to 6 are figured (or have a gap). */
  ownCredit: boolean;
  /* Lines 1 to 6; undefined with no eligible facility of the taxpayer's own, or with a gap. */
  lines?: OwnCreditLines;
  /* Why lines 1 to 6 cannot be figured. */
  gap?: string;
  /* Line 7; undefined with no pass-through credit on the return. */
  line7?: PassThroughLowSulfurCredits;
}

export interface Form8896FilingInfo extends BaseFilingInfo {
  /* Undefined while Form 8896 does not file. */
  form8896?: Form8896Figures;
}
