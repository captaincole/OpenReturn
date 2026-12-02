/* The made-up part-year resident's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { MALIND_TAX_YEAR, MALIND_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: MALIND_USER_ID, taxYear: MALIND_TAX_YEAR, key, decision, rationale });

export const malindDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income is over the single threshold."),
  dec(
    "decisions.scope.filing_status",
    "single",
    "Divorced in 2023; her son lived with her 180 days, not more than half the year.",
  ),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_reportable_sales", false, "No sales of stock or other property."),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions."),
  dec("decisions.scope.has_foreign_financial_account", false, "No foreign accounts."),
  dec("decisions.scope.has_foreign_trust", false, "No foreign trust."),
  dec(
    "decisions.scope.ca_residency",
    "part_year",
    "She says she lived in Fresno until August 31, 2025, then moved to Medford, Oregon for good.",
  ),
  dec(
    "decisions.scope.must_file_540nr",
    true,
    "A part-year resident with $45,500 of income from all sources: over the single chart amount for her age.",
  ),
  dec("decisions.scope.must_file_ca_540", false, "A part-year resident files Form 540NR."),
  dec("decisions.refund.refund_full_overpayment_federal", true, "Refund any federal overpayment."),
  dec(
    "decisions.refund.refund_full_overpayment_ca",
    false,
    "Apply $100 of the California overpayment to 2026.",
  ),
];
