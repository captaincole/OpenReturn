/* The made-up couple's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { JARNA_TAX_YEAR, JARNA_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: JARNA_USER_ID, taxYear: JARNA_TAX_YEAR, key, decision, rationale });

export const jarnaDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Wages are over the joint filing threshold."),
  dec("decisions.scope.filing_status", "married_filing_jointly", "Married all of 2025."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_reportable_sales", false, "No 1099-B."),
  dec("decisions.scope.has_foreign_financial_account", false, "No foreign accounts."),
  dec("decisions.scope.has_foreign_trust", false, "No foreign trust."),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions."),
  dec("decisions.scope.must_file_ca_540", true, "Full-year California residents."),
  dec("decisions.scope.ca_residency", "full_year", "Lived in San Francisco all of 2025."),
  dec(
    "decisions.scope.mailing_same_as_principal_residence",
    false,
    "Mail goes to a private mailbox, not the flat.",
  ),
  dec("decisions.refund.refund_full_overpayment_federal", true, "Refund any overpayment."),
  dec(
    "decisions.refund.refund_full_overpayment_ca",
    false,
    "Apply $200 of the California overpayment to 2026.",
  ),
];
