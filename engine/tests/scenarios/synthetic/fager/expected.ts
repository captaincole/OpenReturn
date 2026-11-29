/*
 * fager — LOCKED expected values, drafted from the engine's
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
  "form-t-timber": {
    engineFields: {
      // Line 4a — Amount paid: In cash
      "form-t-timber.0.part1.4a_amount_paid_cash": 150000,
      // Line 4b — Amount paid: In interest-bearing notes
      "form-t-timber.0.part1.4b_amount_paid_interest_notes": 60000,
      // Line 4c — Amount paid: In non-interest-bearing notes
      "form-t-timber.0.part1.4c_amount_paid_non_interest_notes": 10000,
      // Line 5a — Amount of other consideration
      "form-t-timber.0.part1.5a_other_consideration": 12000,
      // Line 6 — Legal expenses
      "form-t-timber.0.part1.6_legal_expenses": 2400,
      // Line 7 — Cruising, surveying, and other acquisition expenses
      "form-t-timber.0.part1.7_cruising_surveying_expenses": 3600,
      // Line 8 — Total cost or other basis of property. Add lines 4a through 7
      "form-t-timber.0.part1.8_total_cost_or_basis": 238000,
      // Line 9a — Forested land: Number of units (acres)
      "form-t-timber.0.part1.9a_forested_land_units": 70,
      // Line 9a — Forested land: Cost or other basis per unit
      "form-t-timber.0.part1.9a_forested_land_cost_per_unit": 1200,
      // Line 9a — Forested land: Total cost or other basis
      "form-t-timber.0.part1.9a_forested_land_total_basis": 84000,
      // Line 9b — Other unimproved land: Number of units (acres)
      "form-t-timber.0.part1.9b_other_unimproved_land_units": 8,
      // Line 9b — Other unimproved land: Cost or other basis per unit
      "form-t-timber.0.part1.9b_other_unimproved_land_cost_per_unit": 800,
      // Line 9b — Other unimproved land: Total cost or other basis
      "form-t-timber.0.part1.9b_other_unimproved_land_total_basis": 6400,
      // Line 9c — Improved land: Number of units (acres)
      "form-t-timber.0.part1.9c_improved_land_units": 2,
      // Line 9c — Improved land: Cost or other basis per unit
      "form-t-timber.0.part1.9c_improved_land_cost_per_unit": 4800,
      // Line 9c — Improved land: Total cost or other basis
      "form-t-timber.0.part1.9c_improved_land_total_basis": 9600,
      // Line 9d — Merchantable timber, row 1: Number of units
      "form-t-timber.0.part1.9d_merchantable_timber_1_units": 600,
      // Line 9d — Merchantable timber, row 1: Cost or other basis per unit
      "form-t-timber.0.part1.9d_merchantable_timber_1_cost_per_unit": 180,
      // Line 9d — Merchantable timber, row 1: Total cost or other basis
      "form-t-timber.0.part1.9d_merchantable_timber_1_total_basis": 108000,
      // Line 9d — Merchantable timber, row 2: Number of units
      "form-t-timber.0.part1.9d_merchantable_timber_2_units": 150,
      // Line 9d — Merchantable timber, row 2: Cost or other basis per unit
      "form-t-timber.0.part1.9d_merchantable_timber_2_cost_per_unit": 100,
      // Line 9d — Merchantable timber, row 2: Total cost or other basis
      "form-t-timber.0.part1.9d_merchantable_timber_2_total_basis": 15000,
      // Line 9e — Premerchantable timber, row 1: Number of units
      "form-t-timber.0.part1.9e_premerchantable_timber_1_units": 25,
      // Line 9e — Premerchantable timber, row 1: Cost or other basis per unit
      "form-t-timber.0.part1.9e_premerchantable_timber_1_cost_per_unit": 200,
      // Line 9e — Premerchantable timber, row 1: Total cost or other basis
      "form-t-timber.0.part1.9e_premerchantable_timber_1_total_basis": 5000,
      // Line 9f — Improvements, row 1: Number of units
      "form-t-timber.0.part1.9f_improvement_1_units": 1.2,
      // Line 9f — Improvements, row 1: Cost or other basis per unit
      "form-t-timber.0.part1.9f_improvement_1_cost_per_unit": 5000,
      // Line 9f — Improvements, row 1: Total cost or other basis
      "form-t-timber.0.part1.9f_improvement_1_total_basis": 6000,
      // Line 9g — Mineral rights: Number of units
      "form-t-timber.0.part1.9g_mineral_rights_units": 80,
      // Line 9g — Mineral rights: Cost or other basis per unit
      "form-t-timber.0.part1.9g_mineral_rights_cost_per_unit": 50,
      // Line 9g — Mineral rights: Total cost or other basis
      "form-t-timber.0.part1.9g_mineral_rights_total_basis": 4000,
      // Line 9h — Total cost or other basis (same amount as line 8). Add lines 9a through 9g
      "form-t-timber.0.part1.9h_total_cost_or_basis": 238000,
      // Line 2, column (b) — Cost or other basis of timber returnable through depletion at end of
      "form-t-timber.1.part2.2_estimated_timber_prior_year_col_b": 261000,
      // Line 4a — Addition for growth (number of years covered)
      "form-t-timber.1.part2.4a_growth_years_covered": 3,
      // Line 4b, column (b) — Transfers from premerchantable timber account
      "form-t-timber.1.part2.4b_premerchantable_transfers_col_b": 2500,
      // Line 4c, column (b) — Transfers from deferred reforestation account
      "form-t-timber.1.part2.4c_deferred_reforestation_transfers_col_b": 3000,
      // Line 5, column (b) — Timber acquired during tax year
      "form-t-timber.1.part2.5_timber_acquired_col_b": 123000,
      // Line 6, column (b) — Addition to capital during tax year
      "form-t-timber.1.part2.6_addition_to_capital_col_b": 1500,
      // Line 7, column (b) — Total at end of tax year, before depletion. Add lines 2 through 6
      "form-t-timber.1.part2.7_total_before_depletion_col_b": 391000,
      // Line 12, column (b) — Allowable as basis of sale. Multiply line 8 by line 11
      "form-t-timber.1.part2.12_basis_of_sale_col_b": 46000,
      // Line 14, column (b) — Allowable basis of loss plus any excess amount where decrease in FMV
      "form-t-timber.1.part2.14_basis_of_loss_col_b": 6500,
      // Line 15b — Total reductions during tax year: in column (b), add lines 10, 12, and 14
      "form-t-timber.1.part2.15b_total_reductions_col_b": 52500,
      // Line 16, column (b) — Net value at end of tax year. Subtract line 15b from line 7
      "form-t-timber.1.part2.16_net_quantity_and_value_col_b": 338500,
      // Line 4a — Amount received: In cash
      "form-t-timber.2.part3.4a_amount_received_cash": 140000,
      // Line 4b — Amount received: In interest-bearing notes
      "form-t-timber.2.part3.4b_amount_received_interest_notes": 20000,
      // Line 6 — Total amount received for property. Add lines 4a, 4b, 4c, and 5a
      "form-t-timber.2.part3.6_total_amount_received": 160000,
      // Line 7d — Merchantable timber, row 1: Cost or other basis per unit
      "form-t-timber.2.part3.7d_row1_merchantable_timber_basis_per_unit": 115,
      // Line 7d — Merchantable timber, row 1: Total cost or other basis
      "form-t-timber.2.part3.7d_row1_merchantable_timber_total_basis": 34500,
      // Line 7d — Merchantable timber, row 2: Cost or other basis per unit
      "form-t-timber.2.part3.7d_row2_merchantable_timber_basis_per_unit": 115,
      // Line 7d — Merchantable timber, row 2: Total cost or other basis
      "form-t-timber.2.part3.7d_row2_merchantable_timber_total_basis": 11500,
      // Line 7h — Total cost or other basis. Add lines 7a through 7g
      "form-t-timber.2.part3.7h_total_cost_or_basis": 46000,
      // Line 7i — Direct sale expenses (cruising, marking, selling)
      "form-t-timber.2.part3.7i_direct_sale_expenses": 4800,
      // Line 8 — Profit or loss. Subtract the sum of lines 7h and 7i from line 6
      "form-t-timber.2.part3.8_profit_or_loss": 109200,
      // Part IV, Line 1, row 1 — Total expenditures
      "form-t-timber.3.part4.1_row1_total_expenditures": 2700,
      // Part IV, Line 1, row 2 — Total expenditures
      "form-t-timber.3.part4.1_row2_total_expenditures": 5400,
      // Part IV, Line 1, row 3 — Total expenditures
      "form-t-timber.3.part4.1_row3_total_expenditures": 1500,
      // Part IV, Line 1, row 4 — Total expenditures
      "form-t-timber.3.part4.1_row4_total_expenditures": 3300,
      // Part IV, Line 2 — Total, total expenditures
      "form-t-timber.3.part4.2_total_expenditures": 12900,
      // Part IV, Line 3 — Total reforestation expenses
      "form-t-timber.3.part4.3_total_reforestation_expenses": 9600,
      // Part IV, Line 4a — Amount to be expensed under section 194(b)
      "form-t-timber.3.part4.4a_expensed_194b": 9600,
      // Part V, Line 2 — Balance at beginning of year, total cost or other basis (give amount of M
      "form-t-timber.3.part5.2_beginning_balance_total_cost": 256000,
      // Part V, Line 2 — Balance at beginning of year, average rate per acre
      "form-t-timber.3.part5.2_beginning_balance_avg_rate": 800,
      // Part V, Line 3 — Acquisitions during year, total cost or other basis (give amount of March
      "form-t-timber.3.part5.3_acquisitions_total_cost": 100000,
      // Part V, Line 3 — Acquisitions during year, average rate per acre
      "form-t-timber.3.part5.3_acquisitions_avg_rate": 1250,
      // Part V, Line 5 — Other changes, total cost or other basis (give amount of March 1, 1913 ap
      "form-t-timber.3.part5.5_other_changes_total_cost": -1600,
      // Part V, Line 5 — Other changes, average rate per acre
      "form-t-timber.3.part5.5_other_changes_avg_rate": 800,
      // Part V, Line 6 — Balance at end of year, total cost or other basis (give amount of March 1
      "form-t-timber.3.part5.6_ending_balance_total_cost": 354400,
      // Part V, Line 6 — Balance at end of year, average rate per acre
      "form-t-timber.3.part5.6_ending_balance_avg_rate": 890.45,
      // Part IV line 4b: every property is under the $10,000 limit, so nothing is amortized.
      "form-t-timber.3.part4.4b_amortized_194a": 0,
    },
    // Hand-checked: the text boxes (quantities, the unit rate) and the boxes that hold cents.
    renderedText: {
      "form-t-timber.0.header.tax_year_ending_month_day": "December 31",
      "form-t-timber.0.header.tax_year_ending_year": "25",
      "form-t-timber.0.header.name": "Fager Thornbury",
      "form-t-timber.0.header.identifying_number": "400-00-0117",
      "form-t-timber.0.part1.3b_date_acquired": "03/14/2025",
      "form-t-timber.0.part1.9a_forested_land_cost_per_unit": "1,200.00",
      "form-t-timber.0.part1.9f_improvement_1_units": "1.20",
      "form-t-timber.0.part1.9f_improvement_1_cost_per_unit": "5,000.00",
      "form-t-timber.0.part1.9g_mineral_rights_cost_per_unit": "50.00",
      "form-t-timber.1.part2.2_estimated_timber_prior_year_col_a": "2,430",
      "form-t-timber.1.part2.3_quantity_correction_col_a": "60",
      "form-t-timber.1.part2.4a_addition_for_growth_col_a": "90",
      "form-t-timber.1.part2.5_timber_acquired_col_a": "750",
      "form-t-timber.1.part2.7_total_before_depletion_col_a": "3,400",
      // Line 8: 391,000 ÷ 3,400.
      "form-t-timber.1.part2.8_unit_rate_col_b": "115.0000",
      "form-t-timber.1.part2.11_timber_sold_col_a": "400",
      "form-t-timber.1.part2.13_timber_lost_col_a": "40",
      "form-t-timber.1.part2.15a_total_reductions_col_a": "440",
      "form-t-timber.1.part2.16_net_quantity_and_value_col_a": "2,960",
      "form-t-timber.2.part3.3b_date_of_sale": "08/22/2025",
      "form-t-timber.2.part3.7d_row1_merchantable_timber_units": "300",
      "form-t-timber.2.part3.7d_row1_merchantable_timber_basis_per_unit": "115.00",
      "form-t-timber.3.part4.2_total_acres_treated": "64",
      "form-t-timber.3.part4.3_total_reforestation_acres": "42",
      "form-t-timber.3.part5.5_other_changes_acres": "-2",
      "form-t-timber.3.part5.6_ending_balance_acres": "398",
      "form-t-timber.3.part5.6_ending_balance_avg_rate": "890.45",
    },
    // No section 631(a) election, so none to revoke.
    renderedChecked: [
      "form-t-timber.1.part2.18a_631a_election_no",
      "form-t-timber.1.part2.18b_631a_revoke_no",
    ],
    // No timber cut: lines 9, 10 and 17 stay blank.
    renderedBlank: [
      "form-t-timber.1.part2.9_timber_cut_col_a",
      "form-t-timber.1.part2.10_depletion_current_year_col_b",
      "form-t-timber.1.part2.17_cut_timber_sold_as_logs",
      "form-t-timber.1.part2.18a_631a_election_yes",
    ],
  },
  "schedule-1": {
    engineFields: {
      // Line 24d — Reforestation amortization and expenses
      "schedule-1.1.line.24d": 9600,
      // Line 25 — Total other adjustments. Add lines 24a through 24z
      "schedule-1.1.line.25": 9600,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 9600,
    },
  },
  "form-4797": {
    engineFields: {
      // Line 2, row 1 — (d) Gross sales price
      "form-4797.0.line.2_row1_col_d": 160000,
      // Line 2, row 1 — (f) Cost or other basis, plus improvements and expense of sale
      "form-4797.0.line.2_row1_col_f": 50800,
      // Line 2, row 1 — (g) Gain or (loss). Subtract (f) from the sum of (d) and (e)
      "form-4797.0.line.2_row1_col_g": 109200,
      // Line 7 — Combine lines 2 through 6. Enter the gain or (loss) here and on the appropriate l
      "form-4797.0.line.7_net_section_1231_gain_loss": 109200,
    },
  },
  "schedule-d": {
    engineFields: {
      // Line 11 — Gain from Form 4797, Part I; long-term gain from Forms 2439 and 6252; and long-t
      "schedule-d.0.line.11_long_term_gain_other_forms": 109200,
      // Line 15 — Net long-term capital gain or (loss). Combine lines 8a through 14 in column (h)
      "schedule-d.0.line.15_net_long_term_gain_loss": 109200,
      // Line 16 — Combine lines 7 and 15 and enter the result
      "schedule-d.1.line.16_combined_gain_loss": 109200,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 82000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 82000,
      // Line 7a — Capital gain or (loss). Attach Schedule D if required
      "form-1040.line.7a": 109200,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 191200,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 9600,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 181600,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 181600,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 165850,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 23763,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 23763,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 23763,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 23763,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 9800,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 9800,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 9800,
      // Line 37 — Amount you owe
      "form-1040.line.37": 13963,
    },
  },
};

export function fagerExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
