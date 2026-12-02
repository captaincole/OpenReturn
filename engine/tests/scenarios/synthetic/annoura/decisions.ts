/* The made-up partners' answers (README.md). */

import { makeForm8949BoxDecisionKey } from "../../../../src/facts/index.js";
import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { ANNOURA_BOXES, ANNOURA_TAX_YEAR, ANNOURA_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: ANNOURA_USER_ID, taxYear: ANNOURA_TAX_YEAR, key, decision, rationale });

export const annouraDecisions: AIDecisionRow[] = [
  dec("decisions.scope.must_file_federal", true, "Wages are over the filing threshold."),
  dec(
    "decisions.scope.must_file_8997",
    false,
    "No qualified opportunity fund investment: the default answer to the Schedule D question.",
  ),
  dec(
    "decisions.scope.filing_status",
    "single",
    "Registered domestic partners file single for federal (FTB Pub. 737).",
  ),
  dec("decisions.scope.has_reportable_sales", true, "The 1099-B reports one sale."),
  dec("decisions.scope.has_digital_assets", false, "No digital asset activity."),
  dec("decisions.scope.has_foreign_financial_account", false, "No foreign accounts."),
  dec("decisions.scope.has_foreign_trust", false, "No foreign trust."),
  dec("decisions.itemize_vs_standard", "standard", "No itemized deductions."),
  dec("decisions.scope.must_file_ca_540", true, "Full-year California residents."),
  dec("decisions.scope.ca_residency", "full_year", "Lived in San Luis Obispo all of 2025."),
  dec("decisions.scope.mailing_same_as_principal_residence", true, "Mailing address is the home."),
  dec("decisions.scope.use_tax_zero_reason", "no_use_tax_owed", "No out-of-state purchases."),
  dec("decisions.refund.refund_full_overpayment_federal", true, "Refund any overpayment."),
  dec("decisions.refund.refund_full_overpayment_ca", true, "Refund any CA overpayment."),
  ...Object.entries(ANNOURA_BOXES).map(([tradeId, box]) =>
    dec(makeForm8949BoxDecisionKey(tradeId), box, `The broker reported this sale in ${box}.`),
  ),
];
