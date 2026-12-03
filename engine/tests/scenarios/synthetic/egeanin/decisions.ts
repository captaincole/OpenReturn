/* The made-up taxpayer's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { EGEANIN_TAX_YEAR, EGEANIN_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: EGEANIN_USER_ID, taxYear: EGEANIN_TAX_YEAR, key, decision, rationale });

export const egeaninDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income is over the single threshold."),
  dec(
    "decisions.scope.must_file_8997",
    false,
    "No qualified opportunity fund investment: the default answer to the Schedule D question.",
  ),
  dec("decisions.scope.filing_status", "single", "Not married at the end of 2025."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_reportable_sales", false, "No 1099-B; the capital loss is on the K-1."),
  dec("decisions.scope.has_foreign_financial_account", false, "No foreign accounts."),
  dec("decisions.scope.has_foreign_trust", false, "No foreign trust."),
  dec("decisions.itemize_vs_standard", "standard", "The standard deduction is larger."),
  dec("decisions.scope.must_file_ca_540", true, "Full-year California resident."),
  dec("decisions.scope.ca_residency", "full_year", "Lived in Long Beach all of 2025."),
  dec(
    "decisions.scope.must_file_3801",
    false,
    "No passive loss: the rental has net income, the shipyard is not passive and there is no carryover.",
  ),
  dec(
    "decisions.scope.must_file_schedule_d_ca",
    false,
    "No California capital difference: the shipyard's K-1 capital loss is the same on its California Schedule K-1 (100S).",
  ),
  dec("decisions.scope.mailing_same_as_principal_residence", true, "Mailing address is the home."),
  dec("decisions.scope.use_tax_zero_reason", "no_use_tax_owed", "No out-of-state purchases."),
  dec("decisions.refund.refund_full_overpayment_federal", true, "Refund any overpayment."),
  dec("decisions.refund.refund_full_overpayment_ca", true, "Refund any CA overpayment."),
];
