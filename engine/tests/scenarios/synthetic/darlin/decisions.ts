/* The made-up couple's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { DARLIN_TAX_YEAR, DARLIN_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: DARLIN_USER_ID, taxYear: DARLIN_TAX_YEAR, key, decision, rationale });

export const darlinDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Income is over the joint filing threshold."),
  dec("decisions.scope.filing_status", "married_filing_jointly", "Married all of 2025."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_reportable_sales", false, "No sales of investments or property."),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions above the standard."),
  dec("decisions.scope.must_file_ca_540", false, "Full-year Wyoming residents."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Sheridan, WY all of 2025."),
  dec(
    "decisions.refund.refund_full_overpayment_federal",
    true,
    "Refund the whole overpayment; none applied to 2026.",
  ),
];
