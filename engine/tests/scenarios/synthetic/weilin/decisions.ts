/* The made-up couple's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { WEILIN_TAX_YEAR, WEILIN_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: WEILIN_USER_ID, taxYear: WEILIN_TAX_YEAR, key, decision, rationale });

export const weilinDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income is over the joint threshold."),
  dec("decisions.scope.filing_status", "married_filing_jointly", "Married all year; file jointly."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_reportable_sales", false, "No sales of stock or other property."),
  dec("decisions.scope.has_foreign_financial_account", false, "Every account is at a U.S. bank."),
  dec("decisions.scope.has_foreign_trust", false, "No foreign trust."),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions above the standard."),
  dec("decisions.scope.must_file_ca_540", false, "Full-year Washington residents."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Seattle, WA all of 2025."),
  dec(
    "decisions.refund.refund_full_overpayment_federal",
    true,
    "Refund the whole overpayment; none applied to 2026.",
  ),
];
