/* The made-up former resident's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { ISHARA_TAX_YEAR, ISHARA_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: ISHARA_USER_ID, taxYear: ISHARA_TAX_YEAR, key, decision, rationale });

export const isharaDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income is over the single threshold."),
  dec("decisions.scope.filing_status", "single", "Unmarried all of 2025."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_reportable_sales", false, "No 1099-B or 1099-DA."),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions."),
  dec("decisions.scope.must_file_ca_540", false, "Lived in Houston, TX all of 2025."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Houston, TX all of 2025."),
  dec(
    "decisions.scope.must_file_8854",
    true,
    "Deferred tax on her 2021 Form 8854, with an eligible deferred compensation item and a nongrantor trust.",
  ),
  dec(
    "decisions.refund.refund_full_overpayment_federal",
    true,
    "Refund the whole overpayment; none applied to 2026.",
  ),
];
