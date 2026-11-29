import type { GainRecognitionAgreementFact } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";

export interface Form8838FilingInfo extends BaseFilingInfo {
  /*
   * One Form 8838 for each gain recognition agreement on this return, in the
   * order recorded: item 5 names one transfer
   * (irs-8838-form-2025::sec::face-page-1::b03).
   */
  form8838Agreements?: GainRecognitionAgreementFact[];
  /* Why the content lines are gaps: the decision files the form with no agreement to print. */
  form8838Gap?: string;
  /* Which agreement this copy is for (renderCopies sets it); absent means the first. */
  form8838CopyIndex?: number;
}
