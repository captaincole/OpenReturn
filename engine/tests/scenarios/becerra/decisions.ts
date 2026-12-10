/* Decisions matching the filed 2025 federal return (README.md). */

import type { AIDecisionRow } from "../../../src/facts/rows.js";
import { decisionRow } from "../../helpers/fixtureBuilders.js";
import { BECERRA_FORM_8949_BOX_KEY, BECERRA_TAX_YEAR, BECERRA_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({
    userId: BECERRA_USER_ID,
    taxYear: BECERRA_TAX_YEAR,
    key,
    decision,
    rationale,
  });

export const becerraDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income exceeds the MFJ filing threshold."),
  dec("decisions.scope.filing_status", "married_filing_jointly", "Filed Married Filing Jointly."),
  dec("decisions.scope.has_digital_assets", false, "Form 1040 digital assets question checked No."),
  dec(
    "decisions.scope.has_reportable_sales",
    true,
    "Form 1099-S personal residence sale reported on Form 8949 Part II Box F with code L.",
  ),
  dec(
    BECERRA_FORM_8949_BOX_KEY,
    "partII.boxF",
    "Long-term real estate sale not reported on Form 1099-B (Form 1099-S -> Form 8949 Part II Box F).",
  ),
  dec("decisions.scope.must_file_8997", false, "No qualified opportunity fund investments."),
  dec(
    "decisions.scope.has_foreign_financial_account",
    false,
    "Schedule B Part III line 7a checked No.",
  ),
  dec("decisions.scope.has_foreign_trust", false, "Schedule B Part III line 8 checked No."),
  dec(
    "decisions.itemize_vs_standard",
    "standard",
    "Claimed the $34,700 MFJ standard deduction (both spouses age 65 or older).",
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
    "Return has a balance due ($7,110).",
  ),
];
