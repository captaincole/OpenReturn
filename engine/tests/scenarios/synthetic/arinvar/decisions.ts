/* The made-up taxpayer's answers (README.md). */

import { makeForm8949BoxDecisionKey } from "../../../../src/facts/index.js";
import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { ARINVAR_SALES, ARINVAR_TAX_YEAR, ARINVAR_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: ARINVAR_USER_ID, taxYear: ARINVAR_TAX_YEAR, key, decision, rationale });

export const arinvarDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Gross income is over the single threshold."),
  dec("decisions.scope.filing_status", "single", "Never married."),
  dec("decisions.scope.must_file_ca_540", false, "Washington resident."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec(
    "decisions.scope.has_reportable_sales",
    true,
    "Five sales on a 1099-B and two private sales.",
  ),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions."),
  dec("decisions.scope.has_foreign_financial_account", false, "No foreign accounts."),
  dec("decisions.scope.has_foreign_trust", false, "No foreign trust."),
  dec(
    "decisions.scope.must_file_8997",
    false,
    "She held no qualified opportunity fund investment in 2025.",
  ),
  dec("decisions.refund.refund_full_overpayment_federal", true, "Refund any overpayment."),
  ...ARINVAR_SALES.map(({ box, trade }) =>
    dec(makeForm8949BoxDecisionKey(trade.tradeId), box, `The sale goes in ${box}.`),
  ),
];
