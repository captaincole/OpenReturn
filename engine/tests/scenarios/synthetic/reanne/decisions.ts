/* The made-up partners' answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { REANNE_TAX_YEAR, REANNE_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: REANNE_USER_ID, taxYear: REANNE_TAX_YEAR, key, decision, rationale });

export const reanneDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Wages are over the filing threshold."),
  dec(
    "decisions.scope.filing_status",
    "single",
    "Registered domestic partners file single for federal (FTB Pub. 737).",
  ),
  dec("decisions.scope.has_reportable_sales", false, "No sales of stock or property."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_foreign_financial_account", false, "No foreign accounts."),
  dec("decisions.scope.has_foreign_trust", false, "No foreign trust."),
  dec(
    "decisions.itemize_vs_standard",
    "standard",
    "Reanne's own itemized deductions are under the federal standard deduction.",
  ),
  dec(
    "decisions.scope.must_file_schedule_a",
    true,
    "The couple itemizes for California, which starts from Schedule A.",
  ),
  dec("decisions.scope.must_file_ca_540", true, "Full-year California residents."),
  dec("decisions.scope.ca_residency", "full_year", "Lived in Davis all of 2025."),
  dec("decisions.scope.mailing_same_as_principal_residence", true, "Mailing address is the home."),
  dec("decisions.scope.use_tax_zero_reason", "no_use_tax_owed", "No out-of-state purchases."),
  dec("decisions.refund.refund_full_overpayment_federal", true, "Refund any overpayment."),
  dec("decisions.refund.refund_full_overpayment_ca", true, "Refund any CA overpayment."),
];
