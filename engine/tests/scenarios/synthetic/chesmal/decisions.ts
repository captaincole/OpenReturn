/* The made-up couple's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { CHESMAL_TAX_YEAR, CHESMAL_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: CHESMAL_USER_ID, taxYear: CHESMAL_TAX_YEAR, key, decision, rationale });

export const chesmalDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Files to claim the earned income credits."),
  dec("decisions.scope.filing_status", "married_filing_jointly", "Married all of 2025."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_reportable_sales", false, "No sales."),
  dec("decisions.itemize_vs_standard", "standard", "Renters with no itemized deductions."),
  dec("decisions.scope.must_file_540_2ez", true, "One W-2 and a child: the short return fits."),
  dec("decisions.scope.ca_residency", "full_year", "Lived in Fresno all of 2025."),
  dec("decisions.scope.mailing_same_as_principal_residence", true, "Mailing address is the home."),
  dec("decisions.scope.use_tax_zero_reason", "no_use_tax_owed", "No out-of-state purchases."),
  dec("decisions.refund.refund_full_overpayment_federal", true, "Refund any federal overpayment."),
];
