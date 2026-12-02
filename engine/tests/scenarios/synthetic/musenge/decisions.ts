/* The made-up couple's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { MUSENGE_TAX_YEAR, MUSENGE_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: MUSENGE_USER_ID, taxYear: MUSENGE_TAX_YEAR, key, decision, rationale });

export const musengeDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income is over the joint threshold."),
  dec(
    "decisions.scope.filing_status",
    "married_filing_jointly",
    "Married at the end of 2025, filing jointly.",
  ),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_reportable_sales", false, "No 1099-B or 1099-DA."),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions."),
  dec(
    "decisions.scope.must_file_8606",
    false,
    "Chanda never made a nondeductible IRA contribution: no basis, no Form 8606.",
  ),
  dec("decisions.scope.must_file_ca_540", false, "Full-year Nevada residents."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Henderson, NV all of 2025."),
  dec(
    "decisions.refund.refund_full_overpayment_federal",
    false,
    "Apply $1,000 of the overpayment to 2026 estimated tax; refund the rest.",
  ),
];
