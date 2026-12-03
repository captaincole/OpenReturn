/*
 * A made-up single walnut grower in Yuba City, California (README.md), born in
 * 1934, whose cannery pension paid out in 2025. She is a farmer for FTB 5805F
 * (two-thirds of her gross income is from farming), underpaid her one
 * estimated tax payment, and asks to waive part of the penalty: FTB 5805F
 * Parts I and II and Form 540 line 113 with its FTB 5805F box. UNVERIFIED: no
 * answer key; the expected values are engine output checked by hand.
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { zerahDecisions } from "./decisions.js";
import { zerahExpected } from "./expected.js";
import { ZERAH_TAX_YEAR, ZERAH_USER_ID, zerahFacts } from "./facts.js";

/* Every form the engine files for these facts, upstreams first. */
const FORM_IDS = [
  "schedule-f",
  "schedule-se",
  "schedule-1",
  "schedule-b",
  "schedule-1-a",
  "form-8995-a",
  "form-8960",
  "schedule-2",
  "form-1040",
  "schedule-ca",
  "schedule-g-1",
  "form-540",
  "form-5805f",
];

/*
 * Schedule CA line 6 column B is a gap: the orchard deducts depreciation, and
 * California's can differ (README.md). Every line below reads it, so the
 * engine leaves each one blank behind the gap (gapsOnRead.ts). The hand-checked values hold
 * when California's depreciation is the federal amount.
 */
const LINE_6B_GAP =
  "Reads the gap on Schedule CA line 6 column B (farm depreciation): the value holds when California's depreciation is the federal amount.";
const READS_LINE_6B = [
  "schedule-ca.2.line.b10_subtractions",
  "schedule-ca.3.line.c27_subtractions",
  "form-540.line.14_ca_adjustments_subtractions",
  "form-540.line.15_ca_agi_before_additions",
  "form-540.line.16_ca_adjustments_additions",
  "form-540.line.17_ca_agi",
  "form-540.line.19_taxable_income",
  "form-540.line.31_tax_from_rate_schedule",
  "form-540.line.31_tax_amount",
  "form-540.line.33_tax_after_exemption_credits",
  "form-540.line.35_total_tax_after_credits",
  "form-540.line.48_tax_after_credits",
  "form-540.line.64_total_tax",
  "form-540.line.97_overpaid_tax",
  "form-540.line.99_overpaid_tax_available",
  "form-540.line.100_tax_due",
  "form-540.line.111_amount_you_owe",
  "form-540.line.113_underpayment_estimated_tax",
  "form-540.line.114_total_amount_due",
  "form-540.line.115_refund_or_no_amount_due",
  "form-5805f.0.line.1_current_year_tax_after_credits",
  "form-5805f.0.line.2_current_year_lump_sum_tax",
  "form-5805f.0.line.3_current_year_tax_less_lump_sum",
  "form-5805f.0.line.4_two_thirds_of_current_year_tax",
  "form-5805f.0.line.5_current_year_withholding",
  "form-5805f.0.line.6_current_year_tax_less_withholding",
  "form-5805f.0.line.7_prior_year_tax_after_credits",
  "form-5805f.0.line.8_prior_year_lump_sum_tax",
  "form-5805f.0.line.9_prior_year_tax_less_lump_sum",
  "form-5805f.0.line.10_required_annual_payment",
  "form-5805f.0.line.11_withholding_and_estimated_payments",
  "form-5805f.0.line.12_underpayment",
  "form-5805f.0.line.13_date_underpayment_paid",
  "form-5805f.0.line.14_number_of_days",
  "form-5805f.0.line.15_penalty",
  "form-5805f.0.line.16_waiver_request_checkbox",
  "form-5805f.0.line.16_waiver_amount",
  "form-5805f.0.line.16_waiver_explanation_row1",
  "form-5805f.0.line.16_waiver_explanation_row2",
];

export const zerahScenario: Scenario = {
  name: "zerah",
  description:
    "Single Yuba City walnut grower born in 1934 with a lump-sum pension: FTB 5805F Parts I and II with a partial waiver, Schedule G-1 tax on line 2, and Form 540 line 113 with its FTB 5805F box.",
  taxYear: ZERAH_TAX_YEAR,
  userId: ZERAH_USER_ID,
  verification: "unverified",
  knownMismatches: Object.fromEntries(READS_LINE_6B.map((fieldId) => [fieldId, LINE_6B_GAP])),
  facts: zerahFacts,
  decisions: zerahDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: zerahExpected(formId),
    goldenPdfPath: lockedGoldenPath("zerah", formId),
  })),
};
