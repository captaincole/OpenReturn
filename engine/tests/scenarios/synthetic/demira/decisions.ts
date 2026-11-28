/* The answers for the made-up couple's return (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { DEMIRA_TAX_YEAR, DEMIRA_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: DEMIRA_USER_ID, taxYear: DEMIRA_TAX_YEAR, key, decision, rationale });

export const demiraDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income is over the joint threshold."),
  dec(
    "decisions.scope.filing_status",
    "married_filing_jointly",
    "Both spouses died in 2025, married until death: a final joint return.",
  ),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_reportable_sales", false, "No 1099-B or 1099-DA."),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions."),
  dec("decisions.scope.must_file_ca_540", false, "Full-year Washington residents."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Spokane, WA all of 2025."),
  dec(
    "decisions.refund.refund_full_overpayment_federal",
    true,
    "Refund the whole overpayment; none applied to 2026.",
  ),
];
