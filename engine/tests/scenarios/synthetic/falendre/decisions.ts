/* The made-up taxpayer's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { FALENDRE_TAX_YEAR, FALENDRE_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: FALENDRE_USER_ID, taxYear: FALENDRE_TAX_YEAR, key, decision, rationale });

export const falendreDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Wages are over the single filing threshold."),
  dec("decisions.scope.filing_status", "single", "Not married at the end of 2025."),
  dec("decisions.scope.must_file_schedule_a", true, "She itemizes on Schedule A."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec(
    "decisions.scope.has_reportable_sales",
    false,
    "No sales of stock or other property in 2025.",
  ),
  dec(
    "decisions.itemize_vs_standard",
    "itemized",
    "Mortgage interest, property and sales taxes and gifts are more than the standard deduction.",
  ),
  dec(
    "decisions.itemized.elect_general_sales_tax",
    true,
    "Texas has no income tax: she deducts general sales taxes on line 5a.",
  ),
  dec("decisions.scope.must_file_ca_540", false, "Full-year Texas resident."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Dripping Springs, TX all of 2025."),
  dec(
    "decisions.refund.refund_full_overpayment_federal",
    true,
    "Refund the whole overpayment; none applied to 2026.",
  ),
];
