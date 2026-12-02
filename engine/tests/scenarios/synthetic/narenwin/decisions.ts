/* The made-up filer's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { NARENWIN_TAX_YEAR, NARENWIN_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: NARENWIN_USER_ID, taxYear: NARENWIN_TAX_YEAR, key, decision, rationale });

export const narenwinDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income is over the single threshold."),
  dec("decisions.scope.filing_status", "single", "Unmarried all of 2025."),
  dec("decisions.scope.has_digital_assets", true, "She received staking rewards."),
  dec("decisions.scope.has_reportable_sales", false, "No 1099-B or 1099-DA."),
  dec("decisions.scope.has_foreign_financial_account", false, "No foreign accounts."),
  dec("decisions.scope.has_foreign_trust", false, "The family trust is a U.S. trust."),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions in 2025."),
  dec("decisions.scope.must_file_ca_540", false, "Washington resident all of 2025."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Spokane, Washington all of 2025."),
  dec(
    "decisions.refund.refund_full_overpayment_federal",
    true,
    "Refund any overpayment; none applied to 2026.",
  ),
];
