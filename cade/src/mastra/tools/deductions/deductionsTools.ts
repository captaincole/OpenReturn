import { withIdTokensAll } from "../../redact/withIdTokens";
import { recordAssumptions } from "../core/assumptions";
import { dismissRequestedAction } from "../core/dismissRequestedAction";
import { requestDocumentUploadFor } from "../core/requestDocument";
import { recordTaxFacts } from "../core/taxFacts";
import { ingest1098 } from "../ingest/ingest1098";
import {
  answerLifeQuestions,
  closeDeductions,
  getDeductions,
  recordNamedExpenses,
} from "./deductions";

/*
 * The tools of the deductions conversation: its agent's, and its eval's (evals/deductions).
 * Each behind the ID-token boundary (redact/withIdTokens.ts).
 */
export const deductionsTools = withIdTokensAll({
  getDeductions,
  answerLifeQuestions,
  recordNamedExpenses,
  recordTaxFacts,
  recordAssumptions,
  ingest1098,
  requestDocumentUpload: requestDocumentUploadFor("deductions"),
  dismissRequestedAction,
  closeDeductions,
});
