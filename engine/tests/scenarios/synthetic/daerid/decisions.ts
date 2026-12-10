/* The made-up couple's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { DAERID_TAX_YEAR, DAERID_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: DAERID_USER_ID, taxYear: DAERID_TAX_YEAR, key, decision, rationale });

export const daeridDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income is over the joint threshold."),
  dec("decisions.scope.filing_status", "married_filing_jointly", "Married all of 2025."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_reportable_sales", false, "No 1099-B or 1099-DA."),
  dec("decisions.scope.must_file_8997", false, "No qualified opportunity fund investment."),
  dec(
    "decisions.itemize_vs_standard",
    "standard",
    "No mortgage; property tax is under the standard deduction.",
  ),
  dec("decisions.scope.must_file_ca_540", false, "Full-year Washington residents."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Washington all of 2025."),
  dec(
    "decisions.refund.refund_full_overpayment_federal",
    true,
    "Refund the whole overpayment; none applied to 2026.",
  ),
];
