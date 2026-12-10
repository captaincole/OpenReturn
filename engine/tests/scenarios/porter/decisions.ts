/* Decisions matching the filed 2025 federal return (README.md). */

import type { AIDecisionRow } from "../../../src/facts/rows.js";
import { decisionRow } from "../../helpers/fixtureBuilders.js";
import { PORTER_TAX_YEAR, PORTER_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({
    userId: PORTER_USER_ID,
    taxYear: PORTER_TAX_YEAR,
    key,
    decision,
    rationale,
  });

export const porterDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income exceeds the HOH filing threshold."),
  dec(
    "decisions.scope.filing_status",
    "head_of_household",
    "Filed as Head of Household with two dependents.",
  ),
  dec("decisions.scope.has_digital_assets", false, "Form 1040 digital assets question checked No."),
  dec(
    "decisions.scope.has_reportable_sales",
    false,
    "No Schedule D or Form 8949 sales on the return.",
  ),
  dec("decisions.scope.must_file_8997", false, "No qualified opportunity fund investments."),
  dec("decisions.scope.has_foreign_financial_account", false, "No foreign financial accounts."),
  dec("decisions.scope.has_foreign_trust", false, "No foreign trusts."),
  dec(
    "decisions.scope.must_file_schedule_a",
    true,
    "Itemized deductions beat the standard deduction.",
  ),
  dec(
    "decisions.itemize_vs_standard",
    "itemized",
    "Schedule A itemized deductions ($46,925) exceed the $23,625 HOH standard deduction.",
  ),
  dec(
    "decisions.scope.must_file_ca_540",
    false,
    "Federal-only verified scenario: the public disclosure includes the federal return only.",
  ),
  dec(
    "decisions.scope.ca_residency",
    "non_resident",
    "Federal-only scenario (no CA return checked).",
  ),
  dec(
    "decisions.refund.refund_full_overpayment_federal",
    true,
    "Form 1040 line 35a refunds the entire $4,950 overpayment.",
  ),
];
