/*
 * mierin — LOCKED expected values, drafted from the engine's
 * output on 2026-11-30 (scripts/draftExpected.ts).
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
  "form-8582": {
    engineFields: {
      // Line 1a — Rental real estate activities with active participation: activities with net inc
      "form-8582.0.line.1a_rental_net_income": 8000,
      // Line 1d — Combine lines 1a, 1b, and 1c
      "form-8582.0.line.1d_rental_combined": 8000,
      // Line 2a — All other passive activities: activities with net income (enter the amount from
      "form-8582.0.line.2a_other_net_income": 2000,
      // Line 2b — All other passive activities: activities with net loss (enter the amount from Pa
      "form-8582.0.line.2b_other_net_loss": 14300,
      // Line 2c — All other passive activities: prior years' unallowed losses (enter the amount fr
      "form-8582.0.line.2c_other_prior_unallowed": 4500,
      // Line 2d — Combine lines 2a, 2b, and 2c
      "form-8582.0.line.2d_other_combined": -16800,
      // Line 3 — Combine lines 1d and 2d and subtract any prior year unallowed CRD
      "form-8582.0.line.3_combined": -8800,
      // Line 10 — Add the income, if any, on lines 1a and 2a and enter the total
      "form-8582.0.line.10_income_lines_1a_2a": 10000,
      // Line 11 — Total losses allowed from all passive activities for 2025. Add lines 9 and 10
      "form-8582.0.line.11_total_losses_allowed": 10000,
      // Part IV Row 1 — (a) Current year net income (line 1a)
      "form-8582.0.part4.row_1_col_a_net_income": 8000,
      // Part IV Row 1 — (d) Overall gain
      "form-8582.0.part4.row_1_col_d_gain": 8000,
      // Part IV Total — (a) Current year net income (line 1a)
      "form-8582.0.part4.total_col_a_net_income": 8000,
      // Part V, row 1 — (b) Current year net loss (line 2b)
      "form-8582.1.part5.row_1_col_b_net_loss": 11300,
      // Part V, row 1 — (c) Prior years unallowed loss (line 2c)
      "form-8582.1.part5.row_1_col_c_unallowed_loss": 3000,
      // Part V, row 1 — (e) Overall loss
      "form-8582.1.part5.row_1_col_e_loss": 14300,
      // Part V, row 2 — (a) Current year net income (line 2a)
      "form-8582.1.part5.row_2_col_a_net_income": 2000,
      // Part V, row 2 — (b) Current year net loss (line 2b)
      "form-8582.1.part5.row_2_col_b_net_loss": 3000,
      // Part V, row 2 — (c) Prior years unallowed loss (line 2c)
      "form-8582.1.part5.row_2_col_c_unallowed_loss": 1500,
      // Part V, row 2 — (e) Overall loss
      "form-8582.1.part5.row_2_col_e_loss": 2500,
      // Part V total — (a) Current year net income (line 2a)
      "form-8582.1.part5.total_col_a_net_income": 2000,
      // Part V total — (b) Current year net loss (line 2b)
      "form-8582.1.part5.total_col_b_net_loss": 14300,
      // Part V total — (c) Prior years unallowed loss (line 2c)
      "form-8582.1.part5.total_col_c_unallowed_loss": 4500,
      // Part VII, row 1 — (a) Loss
      "form-8582.1.part7.row_1_col_a_loss": 14300,
      // Part VII, row 1 — (c) Unallowed loss
      "form-8582.1.part7.row_1_col_c_unallowed_loss": 7490,
      // Part VII, row 2 — (a) Loss
      "form-8582.1.part7.row_2_col_a_loss": 2500,
      // Part VII, row 2 — (c) Unallowed loss
      "form-8582.1.part7.row_2_col_c_unallowed_loss": 1310,
      // Part VII total — (a) Loss
      "form-8582.1.part7.total_col_a_loss": 16800,
      // Part VII total — (c) Unallowed loss
      "form-8582.1.part7.total_col_c_unallowed_loss": 8800,
      // Part IX, form or schedule 1 — Line 1a, column (a) — Net loss plus prior year unallowed los
      "form-8582.2.part9.block_1_line_1a_col_a": 12000,
      // Part IX, form or schedule 1 — Line 1c, column (b) — Subtract line 1b from line 1a. If zero
      "form-8582.2.part9.block_1_line_1c_col_b": 12000,
      // Part IX, form or schedule 1 — Line 1c, column (d) — Unallowed loss
      "form-8582.2.part9.block_1_col_d": 6285,
      // Part IX, form or schedule 1 — Line 1c, column (e) — Allowed loss
      "form-8582.2.part9.block_1_col_e": 5715,
      // Part IX, form or schedule 2 — Line 1a, column (a) — Net loss plus prior year unallowed los
      "form-8582.2.part9.block_2_line_1a_col_a": 1500,
      // Part IX, form or schedule 2 — Line 1c, column (b) — Subtract line 1b from line 1a. If zero
      "form-8582.2.part9.block_2_line_1c_col_b": 1500,
      // Part IX, form or schedule 2 — Line 1c, column (d) — Unallowed loss
      "form-8582.2.part9.block_2_col_d": 786,
      // Part IX, form or schedule 2 — Line 1c, column (e) — Allowed loss
      "form-8582.2.part9.block_2_col_e": 714,
      // Part IX, form or schedule 3 — Line 1a, column (a) — Net loss plus prior year unallowed los
      "form-8582.2.part9.block_3_line_1a_col_a": 800,
      // Part IX, form or schedule 3 — Line 1c, column (b) — Subtract line 1b from line 1a. If zero
      "form-8582.2.part9.block_3_line_1c_col_b": 800,
      // Part IX, form or schedule 3 — Line 1c, column (d) — Unallowed loss
      "form-8582.2.part9.block_3_col_d": 419,
      // Part IX, form or schedule 3 — Line 1c, column (e) — Allowed loss
      "form-8582.2.part9.block_3_col_e": 381,
      // Part IX — Total, column (b)
      "form-8582.2.part9.total_col_b": 14300,
      // Part IX — Total, column (d) — Unallowed loss
      "form-8582.2.part9.total_col_d": 7490,
      // Part IX — Total, column (e) — Allowed loss
      "form-8582.2.part9.total_col_e": 6810,
      // MANUAL EDIT: line 1b prints -0- with no income on the same form (part-ix-activities-with-losses-reported-on-two::b02).
      "form-8582.2.part9.block_1_line_1b_col_a": 0,
      "form-8582.2.part9.block_2_line_1b_col_a": 0,
      "form-8582.2.part9.block_3_line_1b_col_a": 0,
    },
    // MANUAL EDIT: the ratios and the form lines, checked by hand (README.md).
    renderedText: {
      "form-8582.1.part7.row_1_col_b_ratio": "0.85119",
      "form-8582.1.part7.row_2_col_b_ratio": "0.14881",
      "form-8582.1.part7.row_1_form_or_schedule": "See Part IX",
      "form-8582.2.part9.block_1_form_or_schedule": "Sch E, line 22",
      "form-8582.2.part9.block_2_form_or_schedule": "Form 4797, line 2",
      "form-8582.2.part9.block_3_form_or_schedule": "Form 4797, line 10",
      "form-8582.2.part9.block_1_col_c": "0.83916",
      "form-8582.2.part9.block_2_col_c": "0.10490",
      "form-8582.2.part9.block_3_col_c": "0.05594",
    },
  },
  // MANUAL EDIT: Schedule 1 line 4 takes Form 4797's allowed loss (4797/passiveLimit.ts), so lines 8 to 37 total (README.md).
  "form-1040": {
    engineFields: {
      "form-1040.line.1a": 142000,
      "form-1040.line.1z": 142000,
      "form-1040.line.8": 0,
      "form-1040.line.9": 142000,
      "form-1040.line.10": 0,
      "form-1040.line.11a": 142000,
      "form-1040.line.11b": 142000,
      "form-1040.line.12e": 15750,
      "form-1040.line.14": 15750,
      "form-1040.line.15": 126250,
      "form-1040.line.16": 23147,
      "form-1040.line.18": 23147,
      "form-1040.line.22": 23147,
      "form-1040.line.24": 23147,
      "form-1040.line.25a": 21500,
      "form-1040.line.25d": 21500,
      "form-1040.line.33": 21500,
      "form-1040.line.37": 1647,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 4 — Form 4797 line 18b, with the allowed passive losses
      "schedule-1.0.line.4": -785,
      // Line 5 — Schedule E line 41
      "schedule-1.0.line.5": 785,
      // Line 10 — lines 1 through 7 and 9: −785 + 785
      "schedule-1.0.line.10": 0,
    },
    renderedChecked: ["schedule-1.0.line.4_form_4797"],
  },
  // MANUAL EDIT: files by its fallback (a rental loss); line 1 is AGI less the standard deduction.
  "form-172": {
    engineFields: {
      "form-172.0.part1.1_agi_less_deductions": 126250,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 2 — Fair Rental Days (Property A)
      "schedule-e.0.line.2_fair_rental_days_a": 365,
      // Line 2 — Fair Rental Days (Property B)
      "schedule-e.0.line.2_fair_rental_days_b": 365,
      // Line 2 — Fair Rental Days (Property C)
      "schedule-e.0.line.2_fair_rental_days_c": 365,
      // Line 3 — Rents received (Property A)
      "schedule-e.0.line.3_rents_received_a": 30000,
      // Line 3 — Rents received (Property B)
      "schedule-e.0.line.3_rents_received_b": 14000,
      // Line 3 — Rents received (Property C)
      "schedule-e.0.line.3_rents_received_c": 12000,
      // Line 9 — Insurance (Property A)
      "schedule-e.0.line.9_insurance_a": 2000,
      // Line 9 — Insurance (Property B)
      "schedule-e.0.line.9_insurance_b": 1500,
      // Line 9 — Insurance (Property C)
      "schedule-e.0.line.9_insurance_c": 900,
      // Line 11 — Management fees (Property B)
      "schedule-e.0.line.11_management_fees_b": 4200,
      // Line 11 — Management fees (Property C)
      "schedule-e.0.line.11_management_fees_c": 3600,
      // Line 12 — Mortgage interest paid to banks, etc. (Property A)
      "schedule-e.0.line.12_mortgage_interest_a": 12000,
      // Line 12 — Mortgage interest paid to banks, etc. (Property B)
      "schedule-e.0.line.12_mortgage_interest_b": 9800,
      // Line 14 — Repairs (Property A)
      "schedule-e.0.line.14_repairs_a": 2500,
      // Line 16 — Taxes (Property A)
      "schedule-e.0.line.16_taxes_a": 4500,
      // Line 16 — Taxes (Property B)
      "schedule-e.0.line.16_taxes_b": 3500,
      // Line 16 — Taxes (Property C)
      "schedule-e.0.line.16_taxes_c": 2500,
      // Line 18 — Depreciation expense or depletion (Property A)
      "schedule-e.0.line.18_depreciation_or_depletion_a": 3000,
      // Line 18 — Depreciation expense or depletion (Property B)
      "schedule-e.0.line.18_depreciation_or_depletion_b": 4000,
      // Line 18 — Depreciation expense or depletion (Property C)
      "schedule-e.0.line.18_depreciation_or_depletion_c": 3000,
      // Line 20 — Total expenses. Add lines 5 through 19 (Property A)
      "schedule-e.0.line.20_total_expenses_a": 24000,
      // Line 20 — Total expenses. Add lines 5 through 19 (Property B)
      "schedule-e.0.line.20_total_expenses_b": 23000,
      // Line 20 — Total expenses. Add lines 5 through 19 (Property C)
      "schedule-e.0.line.20_total_expenses_c": 10000,
      // Line 21 — Subtract line 20 from line 3 (rents) and/or 4 (royalties) (Property A)
      "schedule-e.0.line.21_income_or_loss_a": 6000,
      // Line 21 — Subtract line 20 from line 3 (rents) and/or 4 (royalties) (Property B)
      "schedule-e.0.line.21_income_or_loss_b": -9000,
      // Line 21 — Subtract line 20 from line 3 (rents) and/or 4 (royalties) (Property C)
      "schedule-e.0.line.21_income_or_loss_c": 2000,
      // Line 22 — Deductible rental real estate loss after limitation, if any, on Form 8582 (Prope
      "schedule-e.0.line.22_deductible_loss_b": 5715,
      // Line 22 — Deductible rental real estate loss after limitation, if any, on Form 8582 (Prope
      "schedule-e.0.line.22_deductible_loss_c": 1500,
      // Line 23a — Total of all amounts reported on line 3 for all rental properties
      "schedule-e.0.line.23a_total_rents": 56000,
      // Line 23c — Total of all amounts reported on line 12 for all properties
      "schedule-e.0.line.23c_total_mortgage_interest": 21800,
      // Line 23d — Total of all amounts reported on line 18 for all properties
      "schedule-e.0.line.23d_total_depreciation": 10000,
      // Line 23e — Total of all amounts reported on line 20 for all properties
      "schedule-e.0.line.23e_total_expenses": 57000,
      // Line 24 — Income. Add positive amounts shown on line 21. Do not include any losses
      "schedule-e.0.line.24_income": 8000,
      // Line 25 — Losses. Add royalty losses from line 21 and rental real estate losses from line
      "schedule-e.0.line.25_losses": 7215,
      // Line 26 — Total rental real estate and royalty income or (loss). Combine lines 24 and 25
      "schedule-e.0.line.26_total_income_or_loss": 785,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 785,
    },
  },
  "form-4797": {
    engineFields: {
      // Line 2, row 1 — (d) Gross sales price
      "form-4797.0.line.2_row1_col_d": 500,
      // Line 2, row 1 — (e) Depreciation allowed or allowable since acquisition
      "form-4797.0.line.2_row1_col_e": 4000,
      // Line 2, row 1 — (f) Cost or other basis, plus improvements and expense of sale
      "form-4797.0.line.2_row1_col_f": 6000,
      // MANUAL EDIT: column (g) holds the allowed loss, Form 8582 Part IX column (e) (passiveLimit.ts).
      "form-4797.0.line.2_row1_col_g": -714,
      // Line 2, row 2 — (d) Gross sales price
      "form-4797.0.line.2_row2_col_d": 400,
      // Line 2, row 2 — (e) Depreciation allowed or allowable since acquisition
      "form-4797.0.line.2_row2_col_e": 3600,
      // Line 2, row 2 — (f) Cost or other basis, plus improvements and expense of sale
      "form-4797.0.line.2_row2_col_f": 7000,
      // MANUAL EDIT: the cottage's allowed loss, Form 8582 Part IX copy 2 column (e).
      "form-4797.0.line.2_row2_col_g": -1690,
      // Line 10, row 1 — (d) Gross sales price
      "form-4797.0.line.10_row1_col_d": 1200,
      // Line 10, row 1 — (e) Depreciation allowed or allowable since acquisition
      "form-4797.0.line.10_row1_col_e": 400,
      // Line 10, row 1 — (f) Cost or other basis, plus improvements and expense of sale
      "form-4797.0.line.10_row1_col_f": 2400,
      // MANUAL EDIT: the condo's allowed Part II loss, Form 8582 Part IX column (e).
      "form-4797.0.line.10_row1_col_g": -381,
      // Line 7 — lines 2 through 6: −714 − 1,690
      "form-4797.0.line.7_net_section_1231_gain_loss": -2404,
      // Line 11 — the loss from line 7 (the form prints the parentheses)
      "form-4797.0.line.11_loss_from_line_7": 2404,
      // Line 13 — Gain, if any, from line 31
      "form-4797.0.line.13_gain_from_line_31": 2000,
      // Line 17 — lines 10 through 16: −381 − 2,404 + 2,000
      "form-4797.0.line.17_ordinary_gain_loss_total": -785,
      // Line 18b — line 17 with no line 18a
      "form-4797.0.line.18b_redetermined_ordinary_gain_loss": -785,
      // Line 20 — Gross sales price — Property A
      "form-4797.1.line.20_gross_sales_price_col_a": 2600,
      // Line 21 — Cost or other basis plus expense of sale — Property A
      "form-4797.1.line.21_cost_basis_plus_expense_col_a": 3000,
      // Line 22 — Depreciation (or depletion) allowed or allowable — Property A
      "form-4797.1.line.22_depreciation_allowed_col_a": 2400,
      // Line 23 — Adjusted basis. Subtract line 22 from line 21 — Property A
      "form-4797.1.line.23_adjusted_basis_col_a": 600,
      // Line 24 — Total gain. Subtract line 23 from line 20 — Property A
      "form-4797.1.line.24_total_gain_col_a": 2000,
      // Line 25a — If section 1245 property: Depreciation allowed or allowable from line 22 — Prop
      "form-4797.1.line.25a_sec_1245_depreciation_col_a": 2400,
      // Line 25b — If section 1245 property: Enter the smaller of line 24 or 25a — Property A
      "form-4797.1.line.25b_sec_1245_smaller_amount_col_a": 2000,
      // Line 30 — Total gains for all properties. Add property columns A through D, line 24
      "form-4797.1.line.30_total_gains_all_properties": 2000,
      // Line 31 — Add property columns A through D, lines 25b, 26g, 27c, 28b, and 29b
      "form-4797.1.line.31_total_recapture_amounts": 2000,
    },
    // MANUAL EDIT: "PAL" to the left of each allowed loss (irs-8582-inst-2025::sec::how-to-report-allowed-losses::b05).
    renderedText: {
      "form-4797.0.line.2_row1_col_a": "PAL Condo furniture",
      "form-4797.0.line.2_row2_col_a": "PAL Cottage furniture",
      "form-4797.0.line.10_row1_col_a": "PAL Television",
    },
  },
};

export function mierinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
