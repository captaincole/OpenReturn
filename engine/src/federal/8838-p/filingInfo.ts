import type { Section721cContributionFact } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { LineOne } from "./lines.js";

/* One Form 8838-P: one contribution that files this year. */
export interface Form8838PCopy {
  contribution: Section721cContributionFact;
  /* Line 1 on this year's form; absent while an answer the dates need is missing. */
  lineOne?: LineOne;
}

export interface Form8838PFilingInfo extends BaseFilingInfo {
  /*
   * One Form 8838-P for each contribution that files this year, in the order
   * recorded: line 5a holds one date of contribution, and line 1 speaks of
   * "the contribution described on line 5" (irs-8838p-form-2025::sec::face-page-1::b01).
   */
  form8838PCopies?: Form8838PCopy[];
  /* Why the content lines are gaps: the decision files the form with no contribution to print. */
  form8838PGap?: string;
  /* Which contribution this copy is for (renderCopies sets it); absent means the first. */
  form8838PCopyIndex?: number;
}
