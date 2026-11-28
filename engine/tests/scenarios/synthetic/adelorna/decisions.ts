/* The made-up couple's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { ADELORNA_TAX_YEAR, ADELORNA_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: ADELORNA_USER_ID, taxYear: ADELORNA_TAX_YEAR, key, decision, rationale });

export const adelornaDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Income is over the joint filing threshold."),
  dec("decisions.scope.filing_status", "married_filing_jointly", "Married all of 2025."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec(
    "decisions.scope.has_reportable_sales",
    false,
    "No 1099-B; the fund paid distributions only.",
  ),
  dec("decisions.itemize_vs_standard", "standard", "Renters with no itemized deductions."),
  dec(
    "decisions.scope.must_file_540_2ez",
    true,
    "Wages, interest, dividends, a pension and fund distributions under $200,000; the short return fits.",
  ),
  dec("decisions.scope.ca_residency", "full_year", "Lived in Sacramento all of 2025."),
  dec("decisions.scope.mailing_same_as_principal_residence", true, "Mailing address is the home."),
  dec("decisions.refund.refund_full_overpayment_federal", true, "Refund any federal overpayment."),
];
