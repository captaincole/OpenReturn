/*
 * couladin — LOCKED expected values, drafted from the engine's
 * output on 2026-11-29 (scripts/draftExpected.ts).
 *
 * UNVERIFIED: no CPA return or filed-return check stands behind these
 * values. They are engine output, checked by hand, so a failure means
 * "the engine changed", not "the engine is wrong".
 *
 * Edit by hand. Change a value only after you verify it against the form
 * instructions or a filed return (scripts/compareFiled).
 */

import type { ExpectedResults } from "../../../types.js";

const EXPECTED: Record<string, Partial<ExpectedResults>> = {
  "form-926": {
    engineFields: {
      // Section A, Cash, column (c) — Fair market value on date of transfer
      "form-926.1.part3_section_a.cash_col_c": 150000,
      // Section B, Row 1 (Stock and securities), column (c) — Fair market value on date of transfe
      "form-926.1.part3_section_b.row_1_col_c": 400000,
      // Section B, Row 1 (Stock and securities), column (d) — Cost or other basis
      "form-926.1.part3_section_b.row_1_col_d": 90000,
      // Section B, Row 1, column (e): the gain recognition agreement defers the share gain (stated 0)
      "form-926.1.part3_section_b.row_1_col_e": 0,
      // Section B, Row 4 (Other property), column (c) — Fair market value on date of transfer
      "form-926.1.part3_section_b.row_4_col_c": 85000,
      // Section B, Row 4 (Other property), column (d) — Cost or other basis
      "form-926.1.part3_section_b.row_4_col_d": 25000,
      // Section B, Row 4 (Other property), column (e) — Gain recognized on transfer
      "form-926.1.part3_section_b.row_4_col_e": 60000,
      // Section B, Row 5 (Other property), column (c) — Fair market value on date of transfer
      "form-926.1.part3_section_b.row_5_col_c": 30000,
      // Section B, Row 5 (Other property), column (d) — Cost or other basis
      "form-926.1.part3_section_b.row_5_col_d": 18000,
      // Section B, Row 5 (Other property), column (e) — Gain recognized on transfer
      "form-926.1.part3_section_b.row_5_col_e": 12000,
      // Section B, Row 10 (Property with built-in loss), column (c) — Fair market value on date of
      "form-926.1.part3_section_b.row_10_col_c": 20000,
      // Section B, Row 10 (Property with built-in loss), column (d) — Cost or other basis
      "form-926.1.part3_section_b.row_10_col_d": 32000,
      // Section B, Totals, column (c) — Fair market value on date of transfer
      "form-926.1.part3_section_b.total_col_c": 535000,
      // Section B, Totals, column (d) — Cost or other basis
      "form-926.1.part3_section_b.total_col_d": 165000,
      // Section B, Totals, column (e) — Gain recognized on transfer
      "form-926.1.part3_section_b.total_col_e": 72000,
      // Section C, Row 1 (Property described in sec. 367(d)(4)), column (d) — Arm's length price o
      "form-926.1.part3_section_c.row_1_col_d": 500000,
      // Section C, Row 1, column (e) — Cost or other basis
      "form-926.1.part3_section_c.row_1_col_e": 15000,
      // Section C, Row 1 (Property described in sec. 367(d)(4)), column (f) — Income inclusion for
      "form-926.1.part3_section_c.row_1_col_f": 26000,
      // Section C, Row 2 (Property described in sec. 367(d)(4)), column (d) — Arm's length price o
      "form-926.1.part3_section_c.row_2_col_d": 120000,
      // Section C, Row 2, column (e) — Cost or other basis
      "form-926.1.part3_section_c.row_2_col_e": 0,
      // Section C, Row 2 (Property described in sec. 367(d)(4)), column (f) — Income inclusion for
      "form-926.1.part3_section_c.row_2_col_f": 6000,
      // Section C, Totals, column (d) — Arm's length price on date of transfer
      "form-926.1.part3_section_c.total_col_d": 620000,
      // Section C, Totals, column (e) — Cost or other basis
      "form-926.1.part3_section_c.total_col_e": 15000,
      // Section C, Totals, column (f) — Income inclusion for year of transfer
      "form-926.1.part3_section_c.total_col_f": 32000,
      // Line 14d — Total estimated anticipated income or cost reduction attributable to the intang
      "form-926.2.part3.14d_income_beyond_20_years": 180000,
    },
    // The text lines and boxes, checked by hand against the rendered PDF (README.md).
    renderedText: {
      "form-926.0.header.name_of_transferor": "Couladin Varrowmere",
      "form-926.0.header.identifying_number": "400-00-0926",
      "form-926.0.part2.4_transferee_name": "Brightwater Optik GmbH",
      "form-926.0.part2.5b_reference_id_number": "BRIGHTWATER2025",
      "form-926.0.part2.6_transferee_address": "Hafenstrasse 12, 20457 Hamburg, Germany",
      "form-926.0.part2.7_country_code": "GM",
      "form-926.0.part2.8_foreign_law_characterization": "Corporation (GmbH)",
      "form-926.1.part3_section_a.cash_col_a": "03/18/2025",
      "form-926.1.part3_section_b.row_1_col_b": "2,000 sh Halvenmark Ltd",
      "form-926.1.part3_section_b.row_4_col_b": "Optical test bench",
      "form-926.1.part3_section_b.row_5_col_b": "Precision lathe",
      "form-926.1.part3_section_b.row_10_col_a": "03/18/2025",
      "form-926.1.part3_section_b.row_10_col_b": "Spectrometer",
      "form-926.1.part3_section_c.row_1_col_c": "25",
      "form-926.1.part3_section_c.row_2_col_b": "Trade name Varrow Optics",
      "form-926.1.part3_section_c.row_2_col_c": "indefinite",
      "form-926.2.part3.supplemental_row_3":
        "Line 11, issuer of 2,000 sh Halvenmark Ltd: Halvenmark Sensors Ltd, an English maker of infrared sensors (common shares)",
      "form-926.2.part3.supplemental_row_9":
        "Line 14d: sales after year 20 from the company's plan, at the same royalty rates",
      "form-926.2.part4.16a_interest_before": "0",
      "form-926.2.part4.16b_interest_after": "8",
      "form-926.2.part4.17_nonrecognition_type": "Section 351",
    },
    renderedChecked: [
      "form-926.0.part1.1_specified_10pct_not_cfc_yes",
      "form-926.0.part1.9_transferee_is_cfc_no",
      "form-926.1.part3_section_a.10_cash_only_property_no",
      "form-926.1.part3_section_b.11_gain_recognition_agreement_yes",
      "form-926.1.part3_section_b.12a_foreign_branch_assets_no",
      "form-926.1.part3_section_b.13_property_367d4_yes",
      "form-926.2.part3.14a_intangible_over_20_years_yes",
      "form-926.2.part3.14b_indefinite_useful_life_yes",
      /*
       * Line 14c Yes is unsupported because the engine does not write the mandatory
       * separate attached statement under 26 CFR 1.367(d)-1(c)(3)(ii) (926-F19).
       */
      "form-926.2.part3.15_platform_contribution_no",
      "form-926.2.part4.18a_gain_904f3_no",
      "form-926.2.part4.18b_gain_904f5f_no",
      "form-926.2.part4.18c_recapture_1503d_no",
      "form-926.2.part4.18d_exchange_gain_987_no",
      "form-926.2.part4.19_entity_classification_change_no",
      "form-926.2.part4.20a_367e2_distribution_no",
      "form-926.2.part4.21_355_distribution_cfc_no",
    ],
    renderedBlank: [
      "form-926.0.part1.3a_partnership_name",
      "form-926.0.part2.5a_identifying_number",
      "form-926.1.part3_section_b.row_2_col_b",
      "form-926.1.part3_section_b.row_3_col_c",
      "form-926.1.part3_section_b.12d_transferred_loss_amount",
      "form-926.2.part4.20b_gain_loss_recognized",
    ],
  },
  "form-8838": {
    // Form 8838 has no amounts; the agreement names the same transfer as Form 926 line 11.
    renderedText: {
      "form-8838.0.header.consenting_taxpayer_names": "Couladin Varrowmere",
      "form-8838.0.line.1_assess_by_year": "2033",
      "form-8838.0.line.5a_date_of_transfer": "03/18/2025",
      "form-8838.0.line.5c_transferee_name_id_1": "Brightwater Optik GmbH",
    },
  },
  "form-4797": {
    engineFields: {
      // Line 13 — Gain, if any, from line 31
      "form-4797.0.line.13_gain_from_line_31": 72000,
      // Line 17 — Combine lines 10 through 16
      "form-4797.0.line.17_ordinary_gain_loss_total": 72000,
      // Line 18b — Redetermine the gain or (loss) on line 17 excluding the loss, if any, on line 1
      "form-4797.0.line.18b_redetermined_ordinary_gain_loss": 72000,
      // Line 20 — Gross sales price — Property A
      "form-4797.1.line.20_gross_sales_price_col_a": 85000,
      // Line 20 — Gross sales price — Property B
      "form-4797.1.line.20_gross_sales_price_col_b": 30000,
      // Line 21 — Cost or other basis plus expense of sale — Property A
      "form-4797.1.line.21_cost_basis_plus_expense_col_a": 100000,
      // Line 21 — Cost or other basis plus expense of sale — Property B
      "form-4797.1.line.21_cost_basis_plus_expense_col_b": 40000,
      // Line 22 — Depreciation (or depletion) allowed or allowable — Property A
      "form-4797.1.line.22_depreciation_allowed_col_a": 75000,
      // Line 22 — Depreciation (or depletion) allowed or allowable — Property B
      "form-4797.1.line.22_depreciation_allowed_col_b": 22000,
      // Line 23 — Adjusted basis. Subtract line 22 from line 21 — Property A
      "form-4797.1.line.23_adjusted_basis_col_a": 25000,
      // Line 23 — Adjusted basis. Subtract line 22 from line 21 — Property B
      "form-4797.1.line.23_adjusted_basis_col_b": 18000,
      // Line 24 — Total gain. Subtract line 23 from line 20 — Property A
      "form-4797.1.line.24_total_gain_col_a": 60000,
      // Line 24 — Total gain. Subtract line 23 from line 20 — Property B
      "form-4797.1.line.24_total_gain_col_b": 12000,
      // Line 25a — If section 1245 property: Depreciation allowed or allowable from line 22 — Prop
      "form-4797.1.line.25a_sec_1245_depreciation_col_a": 75000,
      // Line 25a — If section 1245 property: Depreciation allowed or allowable from line 22 — Prop
      "form-4797.1.line.25a_sec_1245_depreciation_col_b": 22000,
      // Line 25b — If section 1245 property: Enter the smaller of line 24 or 25a — Property A
      "form-4797.1.line.25b_sec_1245_smaller_amount_col_a": 60000,
      // Line 25b — If section 1245 property: Enter the smaller of line 24 or 25a — Property B
      "form-4797.1.line.25b_sec_1245_smaller_amount_col_b": 12000,
      // Line 30 — Total gains for all properties. Add property columns A through D, line 24
      "form-4797.1.line.30_total_gains_all_properties": 72000,
      // Line 31 — Add property columns A through D, lines 25b, 26g, 27c, 28b, and 29b
      "form-4797.1.line.31_total_recapture_amounts": 72000,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 4 — Other gains or (losses)
      "schedule-1.0.line.4": 72000,
      // Line 8z — Other income amount
      "schedule-1.0.line.8z": 32000,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 32000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 104000,
    },
  },
  // Wages over $200,000: the 0.9% Additional Medicare Tax, all of it withheld.
  "form-8959": {
    engineFields: {
      "form-8959.0.line.1_medicare_wages_tips": 310000,
      "form-8959.0.line.6_excess_medicare_wages": 110000,
      "form-8959.0.line.7_additional_medicare_tax_wages": 990,
      "form-8959.0.line.18_total_additional_medicare_tax": 990,
      "form-8959.0.line.19_medicare_tax_withheld": 5485,
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 4495,
      "form-8959.0.line.24_total_additional_medicare_tax_withholding": 990,
    },
  },
  // The equipment gain on Form 4797 is net investment income (line 5a); MAGI is over $200,000.
  "form-8960": {
    engineFields: {
      "form-8960.0.line.5a": 72000,
      "form-8960.0.line.8": 72000,
      "form-8960.0.line.12": 72000,
      "form-8960.0.line.13": 414000,
      "form-8960.0.line.15": 214000,
      "form-8960.0.line.16": 72000,
      "form-8960.0.line.17": 2736,
    },
  },
  "schedule-2": {
    engineFields: {
      "schedule-2.0.line.11_additional_medicare_tax": 990,
      "schedule-2.0.line.12_net_investment_income_tax": 2736,
      "schedule-2.1.line.21_total_other_taxes": 3726,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 310000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 310000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 104000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 414000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 414000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 414000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 398250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 108935,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 108935,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 108935,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 3726,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 112661,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 68000,
      // Line 25c — Federal income tax withheld from other forms (see instructions)
      "form-1040.line.25c": 990,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 68990,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 68990,
      // Line 37 — Amount you owe
      "form-1040.line.37": 43671,
    },
  },
};

export function couladinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
