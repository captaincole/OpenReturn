/* The made-up part-year resident's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { MAYAM_TAX_YEAR, MAYAM_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: MAYAM_USER_ID, taxYear: MAYAM_TAX_YEAR, key, decision, rationale });

export const mayamDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income is over the single threshold."),
  dec("decisions.scope.filing_status", "single", "Divorced in 2022; not remarried."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_reportable_sales", false, "No sales of stock or other property."),
  dec("decisions.scope.must_file_schedule_a", false, "No itemized deductions to speak of."),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions."),
  dec("decisions.scope.has_foreign_financial_account", false, "No foreign accounts."),
  dec("decisions.scope.has_foreign_trust", false, "No foreign trust."),
  dec(
    "decisions.scope.ca_residency",
    "part_year",
    "She lived in Sacramento until July 31, 2025, then moved to Reno, Nevada for good.",
  ),
  dec(
    "decisions.scope.must_file_540nr",
    true,
    "A part-year resident with California wages and business income: gross income is over the single chart amount (Step 1).",
  ),
  dec("decisions.scope.must_file_ca_540", false, "A part-year resident files Form 540NR."),
  dec("decisions.refund.refund_full_overpayment_federal", true, "Refund any overpayment."),
  dec("decisions.refund.refund_full_overpayment_ca", true, "Refund any overpayment."),
];
