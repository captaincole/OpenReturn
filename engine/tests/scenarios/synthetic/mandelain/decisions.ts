/* The made-up taxpayer's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { MANDELAIN_TAX_YEAR, MANDELAIN_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({
    userId: MANDELAIN_USER_ID,
    taxYear: MANDELAIN_TAX_YEAR,
    key,
    decision,
    rationale,
  });

export const mandelainDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income is over the single threshold."),
  dec("decisions.scope.filing_status", "single", "Not married at the end of 2025."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_reportable_sales", false, "No sales of stock or other property."),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions."),
  dec("decisions.scope.must_file_ca_540", false, "Texas resident all of 2025."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Lubbock, TX all of 2025."),
  dec(
    "decisions.scope.must_file_1118",
    true,
    "Test fixture: the scenario fills the Form 1118 and Schedule J of Corvane Basin Fabrication Inc to check the schedule's lines. A real individual attaches Form 1118 only with a section 962 election (README.md).",
  ),
  dec(
    "decisions.refund.refund_full_overpayment_federal",
    true,
    "Refund the whole overpayment; none applied to 2026.",
  ),
];
