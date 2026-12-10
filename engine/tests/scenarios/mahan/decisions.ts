/* Decisions matching the filed 2025 federal return (README.md). */

import type { AIDecisionRow } from "../../../src/facts/rows.js";
import { decisionRow } from "../../helpers/fixtureBuilders.js";
import { MAHAN_TAX_YEAR, MAHAN_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({
    userId: MAHAN_USER_ID,
    taxYear: MAHAN_TAX_YEAR,
    key,
    decision,
    rationale,
  });

export const mahanDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income exceeds the MFJ filing threshold."),
  dec("decisions.scope.filing_status", "married_filing_jointly", "Filed Married Filing Jointly."),
  dec("decisions.scope.has_digital_assets", false, "Form 1040 digital assets question checked No."),
  dec(
    "decisions.scope.has_reportable_sales",
    false,
    "No Schedule D or Form 8949 sales on the return.",
  ),
  dec("decisions.scope.must_file_8997", false, "No qualified opportunity fund investments."),
  dec(
    "decisions.scope.has_foreign_financial_account",
    false,
    "Schedule B Part III line 7a checked No.",
  ),
  dec("decisions.scope.has_foreign_trust", false, "Schedule B Part III line 8 checked No."),
  dec(
    "decisions.scope.must_file_schedule_a",
    true,
    "Itemized deductions beat the standard deduction.",
  ),
  dec(
    "decisions.itemize_vs_standard",
    "itemized",
    "Schedule A itemized deductions ($65,292) exceed the $31,500 MFJ standard deduction.",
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
    false,
    "Form 1040 line 36 applies the entire $4,754 overpayment to 2026 estimated tax.",
  ),
];
