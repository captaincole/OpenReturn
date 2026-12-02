/* The made-up taxpayer's answers (README.md). */

import { makeForm8949BoxDecisionKey } from "../../../../src/facts/index.js";
import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { JONAN_SALES, JONAN_TAX_YEAR, JONAN_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: JONAN_USER_ID, taxYear: JONAN_TAX_YEAR, key, decision, rationale });

export const jonanDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income is over the single threshold."),
  dec(
    "decisions.scope.must_file_8997",
    false,
    "No qualified opportunity fund investment: the default answer to the Schedule D question.",
  ),
  dec("decisions.scope.filing_status", "single", "Not married at the end of 2025."),
  dec("decisions.scope.has_digital_assets", true, "He sold digital assets in 2025."),
  dec("decisions.scope.has_reportable_sales", true, "He sold stock and digital assets."),
  ...JONAN_SALES.map(({ box, source, trade }) =>
    dec(makeForm8949BoxDecisionKey(trade.tradeId), box, `The box that ${source} names.`),
  ),
  dec("decisions.itemize_vs_standard", "standard", "The standard deduction is larger."),
  dec("decisions.scope.must_file_ca_540", false, "Texas resident."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Austin, Texas all of 2025."),
  dec(
    "decisions.refund.refund_full_overpayment_federal",
    true,
    "Refund the whole overpayment; none applied to 2026.",
  ),
];
