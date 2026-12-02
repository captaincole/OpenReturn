/* The made-up couple's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { MEZAR_TAX_YEAR, MEZAR_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: MEZAR_USER_ID, taxYear: MEZAR_TAX_YEAR, key, decision, rationale });

export const mezarDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Income is over the joint filing threshold."),
  dec("decisions.scope.filing_status", "married_filing_jointly", "Married in 2025."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_reportable_sales", false, "No 1099-B."),
  dec("decisions.itemize_vs_standard", "standard", "Mortgage interest is small; standard."),
  dec(
    "decisions.scope.must_file_540_2ez",
    true,
    "Wages and interest under $200,000, no dependents; the short return fits.",
  ),
  dec("decisions.scope.ca_residency", "full_year", "Lived in Carmichael all of 2025."),
  dec(
    "decisions.scope.mailing_same_as_principal_residence",
    false,
    "Mail goes to a mail center in Sacramento; they live in Carmichael.",
  ),
  dec(
    "decisions.scope.must_file_schedule_x",
    true,
    "This return amends the original 2025 Form 540 2EZ to add withholding.",
  ),
  dec("decisions.refund.refund_full_overpayment_federal", true, "Refund any federal overpayment."),
];
