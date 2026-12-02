/* The made-up taxpayer's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { BEONIN_TAX_YEAR, BEONIN_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: BEONIN_USER_ID, taxYear: BEONIN_TAX_YEAR, key, decision, rationale });

export const beoninDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Wages are over the single filing threshold."),
  dec("decisions.scope.filing_status", "single", "Not married at the end of 2025."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec(
    "decisions.scope.has_reportable_sales",
    false,
    "No sales of stock in 2025; the bargain sale of the watercolor has no gain.",
  ),
  dec("decisions.scope.must_file_schedule_a", true, "She itemizes on Schedule A."),
  dec(
    "decisions.itemize_vs_standard",
    "itemized",
    "Property tax and the gifts are more than the standard deduction.",
  ),
  dec("decisions.scope.must_file_ca_540", false, "Full-year Texas resident."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Austin, TX all of 2025."),
  dec("decisions.refund.refund_full_overpayment_federal", true, "Refund any overpayment."),
];
