import type { RegulationDisclosureFact } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";

export interface Form8275RFilingInfo extends BaseFilingInfo {
  /*
   * One Form 8275-R for each regulation disclosure fact, in the order recorded:
   * a separate form for the items of each pass-through entity and of each
   * foreign entity (irs-8275r-inst-2025::sec::how-to-file::b01).
   */
  form8275RDisclosures?: RegulationDisclosureFact[];
  /* Why the content lines are gaps: the decision files the form with no disclosure to print. */
  form8275RGap?: string;
  /* Which disclosure this copy is for (renderCopies sets it); absent means the first. */
  form8275RCopyIndex?: number;
}
