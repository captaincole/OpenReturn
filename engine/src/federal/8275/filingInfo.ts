import type { DisclosureStatementFact } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";

export interface Form8275FilingInfo extends BaseFilingInfo {
  /*
   * One Form 8275 for each disclosure statement, in the order recorded: a
   * separate form for the items of each pass-through entity and for each
   * foreign entity (irs-8275-inst-2025::sec::how-to-file::b01).
   */
  form8275Statements?: DisclosureStatementFact[];
  /* Why the content lines are gaps: the decision files the form with no statement to print. */
  form8275Gap?: string;
  /* Which statement this copy is for (renderCopies sets it); absent means the first. */
  form8275CopyIndex?: number;
}
