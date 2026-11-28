import type { ReportableTransactionFact } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";

export interface Form8886FilingInfo extends BaseFilingInfo {
  /*
   * One Form 8886 for each reportable transaction the return discloses, in the
   * order recorded: "Generally, you must file a separate Form 8886 for each
   * reportable transaction" (irs-8886-inst-2025::sec::purpose-of-form::b01).
   */
  form8886Transactions?: ReportableTransactionFact[];
  /* Why the content lines are gaps: the decision files the form with no transaction to print. */
  form8886Gap?: string;
  /* Which transaction this copy is for (renderCopies sets it); absent means the first. */
  form8886CopyIndex?: number;
}
