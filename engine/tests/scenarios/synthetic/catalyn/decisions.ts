/* The made-up owner's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { CATALYN_TAX_YEAR, CATALYN_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: CATALYN_USER_ID, taxYear: CATALYN_TAX_YEAR, key, decision, rationale });

export const catalynDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Self-employment income is over $400."),
  dec("decisions.scope.filing_status", "single", "Not married at the end of 2025."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_reportable_sales", false, "No sales of stock or other property."),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions."),
  dec(
    "decisions.scope.has_foreign_financial_account",
    true,
    "Her studio's bank account in Halifax: she owns all of the studio.",
  ),
  dec("decisions.scope.has_foreign_trust", false, "No foreign trust."),
  dec("decisions.scope.must_file_ca_540", false, "Nevada resident."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Reno, Nevada all of 2025."),
  dec(
    "decisions.refund.refund_full_overpayment_federal",
    true,
    "Refund the whole overpayment; none applied to 2026.",
  ),
];
