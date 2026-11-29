import type { LifoElectionFact } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";

export interface Form970FilingInfo extends BaseFilingInfo {
  /*
   * One Form 970 for each LIFO election, in the order recorded: "File Form 970
   * (or a similar statement) with your tax return for the first tax year you
   * intend to use the LIFO method" (irs-970-form-2025::sec::when-to-file::b01).
   */
  form970Elections?: LifoElectionFact[];
  /* Why the content lines are gaps: the decision files the form with no election to print. */
  form970Gap?: string;
  /* Which election this copy is for (renderCopies sets it); absent means the first. */
  form970CopyIndex?: number;
}
