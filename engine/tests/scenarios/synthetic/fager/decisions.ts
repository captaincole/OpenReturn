/* The made-up taxpayer's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { FAGER_TAX_YEAR, FAGER_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: FAGER_USER_ID, taxYear: FAGER_TAX_YEAR, key, decision, rationale });

export const fagerDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income is over the single threshold."),
  dec(
    "decisions.scope.must_file_8997",
    false,
    "No qualified opportunity fund investment: the default answer to the Schedule D question.",
  ),
  dec("decisions.scope.filing_status", "single", "Not married at the end of 2025."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec(
    "decisions.scope.has_reportable_sales",
    false,
    "The only sale is the standing timber, on Form 4797: no sale for Form 8949.",
  ),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions above the standard."),
  dec("decisions.scope.must_file_ca_540", false, "Full-year Washington resident."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Olympia, WA all of 2025."),
  dec(
    "decisions.refund.refund_full_overpayment_federal",
    true,
    "Refund the whole overpayment; none applied to 2026.",
  ),
];
