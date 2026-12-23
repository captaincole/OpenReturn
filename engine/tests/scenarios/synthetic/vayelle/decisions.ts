/* Synthetic: the Ostermeck family's answers are made up (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { VAYELLE_TAX_YEAR, VAYELLE_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: VAYELLE_USER_ID, taxYear: VAYELLE_TAX_YEAR, key, decision, rationale });

export const vayelleDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Wages are over the joint filing threshold."),
  dec("decisions.scope.filing_status", "married_filing_jointly", "Married all of 2025."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_reportable_sales", false, "No 1099-B."),
  dec("decisions.scope.has_foreign_financial_account", false, "No foreign accounts."),
  dec("decisions.scope.has_foreign_trust", false, "No foreign trust."),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions."),
  dec("decisions.scope.must_file_ca_540", false, "Washington residents all of 2025."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Yakima, Washington all of 2025."),
  dec("decisions.refund.refund_full_overpayment_federal", true, "Refund any overpayment."),
];
