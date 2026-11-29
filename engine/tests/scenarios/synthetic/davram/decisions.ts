/* The made-up taxpayer's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { DAVRAM_TAX_YEAR, DAVRAM_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: DAVRAM_USER_ID, taxYear: DAVRAM_TAX_YEAR, key, decision, rationale });

export const davramDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income is over the single threshold."),
  dec("decisions.scope.filing_status", "single", "Not married at the end of 2025."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity of his own."),
  dec("decisions.scope.has_reportable_sales", false, "No sales of his own stock or property."),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions."),
  dec(
    "decisions.scope.must_file_1065_schedule_d",
    true,
    "Print the partnership's Schedule D (Form 1065) from its stated totals.",
  ),
  dec("decisions.scope.must_file_ca_540", false, "Full-year Washington resident."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Spokane, WA all of 2025."),
  dec(
    "decisions.refund.refund_full_overpayment_federal",
    true,
    "Refund the whole overpayment; none applied to 2026.",
  ),
];
