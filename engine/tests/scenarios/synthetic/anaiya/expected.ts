/*
 * anaiya — LOCKED expected values, drafted from the engine's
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
  "form-4684": {
    engineFields: {
      // Line 2 — Cost or other basis of each property, column A
      "form-4684.0.line.2_cost_basis_col_a": 4000,
      // Line 2 — Cost or other basis of each property, column B
      "form-4684.0.line.2_cost_basis_col_b": 2500,
      // Line 3 — Insurance or other reimbursement (whether or not you filed a claim), column A
      "form-4684.0.line.3_reimbursement_col_a": 9000,
      // Line 3 — Insurance or other reimbursement (whether or not you filed a claim), column B
      "form-4684.0.line.3_reimbursement_col_b": 3100,
      // Line 4 — Gain from casualty or theft. If line 3 is more than line 2, enter the difference
      "form-4684.0.line.4_gain_col_a": 5000,
      // Line 4 — Gain from casualty or theft. If line 3 is more than line 2, enter the difference
      "form-4684.0.line.4_gain_col_b": 600,
      // Line 13 — Add the amounts on line 4 of all Forms 4684
      "form-4684.0.line.13_total_gains": 5600,
      // Line 14 — Add the amounts on line 12 of all Forms 4684
      "form-4684.0.line.14_total_losses": 4600,
      // Line 15 — If line 13 is more than line 14, enter the difference; if equal, enter -0-; if l
      "form-4684.0.line.15_net_gain_or_qualified_disaster_loss": 1000,
      // Line 28 — Casualty or theft loss. Add the amounts on line 27
      "form-4684.1.line.28_casualty_or_theft_loss": 56750,
      // Line 29 (held one year or less), row 1 — (b)(i) Losses from casualties or thefts: trade, b
      "form-4684.1.line.29_row1_col_b_i_business_loss": 6000,
      // Line 29 (held one year or less), row 1 — (b)(ii) Losses from casualties or thefts: income-
      "form-4684.1.line.29_row1_col_b_ii_income_producing_loss": 6500,
      // Line 30 — Totals. Add the amounts on line 29, column (b)(i)
      "form-4684.1.line.30_totals_col_b_i_business_loss": 6000,
      // Line 30 — Totals. Add the amounts on line 29, column (b)(ii)
      "form-4684.1.line.30_totals_col_b_ii_income_producing_loss": 6500,
      // Line 31 — Combine line 30, columns (b)(i) and (c). Enter the net gain or (loss) here
      "form-4684.1.line.31_net_short_term_gain_or_loss": -6000,
      // Line 32 — Enter the amount from line 30, column (b)(ii), here
      "form-4684.1.line.32_short_term_income_producing_loss": 6500,
      // Line 34 (held more than one year), row 1 — (b)(ii) Losses from casualties or thefts: incom
      "form-4684.1.line.34_row1_col_b_ii_income_producing_loss": 56750,
      // Line 34 (held more than one year), row 2 — (b)(i) Losses from casualties or thefts: trade,
      "form-4684.1.line.34_row2_col_b_i_business_loss": 6000,
      // Line 34 (held more than one year), row 2 — (c) Gains from casualties or thefts includible
      "form-4684.1.line.34_row2_col_c_gain": 72000,
      // Line 35 — Total losses. Add amounts on line 34, column (b)(i)
      "form-4684.1.line.35_total_losses_col_b_i_business": 6000,
      // Line 35 — Total losses. Add amounts on line 34, column (b)(ii)
      "form-4684.1.line.35_total_losses_col_b_ii_income_producing": 56750,
      // Line 36 — Total gains. Add lines 33 and 34, column (c)
      "form-4684.1.line.36_total_gains": 72000,
      // Line 37 — Add amounts on line 35, columns (b)(i) and (b)(ii)
      "form-4684.1.line.37_total_losses_line_35": 62750,
      // Line 39 — If the loss on line 37 is less than or equal to the gain on line 36, combine lin
      "form-4684.1.line.39_net_long_term_gain": 9250,
      // Line 40 — Initial investment
      "form-4684.2.line.40_initial_investment": 50000,
      // Line 41 — Subsequent investments
      "form-4684.2.line.41_subsequent_investments": 20000,
      // Line 42 — Income reported on your tax returns for tax years prior to the discovery year
      "form-4684.2.line.42_income_reported_prior_years": 8000,
      // Line 43 — Add lines 40, 41, and 42
      "form-4684.2.line.43_total_invested_and_reported": 78000,
      // Line 44 — Withdrawals for all years
      "form-4684.2.line.44_withdrawals_all_years": 13000,
      // Line 45 — Subtract line 44 from line 43. This is your total qualified investment
      "form-4684.2.line.45_total_qualified_investment": 65000,
      // Line 47 — Multiply line 46 by line 45
      "form-4684.2.line.47_line46_times_line45": 61750,
      // Line 48 — Actual recovery
      "form-4684.2.line.48_actual_recovery": 5000,
      // Line 50 — Add lines 48 and 49. This is your total recovery
      "form-4684.2.line.50_total_recovery": 5000,
      // Line 51 — Subtract line 50 from line 47. This is your deductible theft loss
      "form-4684.2.line.51_deductible_theft_loss": 56750,
    },
    // Copy 0 carries Part II, Section C (the one scheme) and Section D; copies 1 and 2 are in the golden PDF.
    renderedText: {
      "form-4684.1.line.29_row1_col_a_casualty_or_theft": "Warehouse fire",
      "form-4684.1.line.34_row1_col_a_casualty_or_theft": "Meridian Yield Partners LLC",
      "form-4684.1.line.34_row2_col_a_casualty_or_theft": "Warehouse fire",
      "form-4684.2.line.46_recovery_factor_whole": "0",
      "form-4684.2.line.46_recovery_factor_decimal": "95",
      "form-4684.2.part2.fraud_individual_or_entity_name": "Meridian Yield Partners LLC",
      "form-4684.2.part2.fraud_individual_or_entity_tin": "00-0009402",
      "form-4684.3.line.52_disaster_name_description": "Tornado (DR-9940)",
      "form-4684.3.line.53_disaster_loss_dates": "01/24/2026",
      "form-4684.3.line.54_damaged_property_address":
        "88 Palmetto Lane, Tampa, Hillsborough County, FL 33606",
    },
    renderedBlank: [
      // Lines 19–27 are skipped for a Section C loss (line-51::b01).
      "form-4684.1.line.20_cost_or_adjusted_basis_col_a",
      // No recapture, so line 33 is blank; line 37 is not more than line 36, so 38a and 38b are.
      "form-4684.1.line.33_gains_from_form_4797",
      "form-4684.1.line.38a_net_long_term_business_gain_or_loss",
      "form-4684.1.line.38b_long_term_income_producing_loss",
      // Page 2's header: "Do not enter name and identifying number if shown on other side."
      "form-4684.1.header.taxpayer_name",
      // Section D Part II goes only on an amended return.
      "form-4684.3.line.55_revoked_disaster_and_address",
    ],
  },
  "form-4797": {
    engineFields: {
      // Line 2, row 1 — (d) Gross sales price
      "form-4797.0.line.2_row1_col_d": 40000,
      // Line 2, row 1 — (f) Cost or other basis, plus improvements and expense of sale
      "form-4797.0.line.2_row1_col_f": 60000,
      // Line 2, row 1 — (g) Gain or (loss). Subtract (f) from the sum of (d) and (e)
      "form-4797.0.line.2_row1_col_g": -20000,
      // Line 3 — Gain, if any, from Form 4684, line 39
      "form-4797.0.line.3_gain_form_4684": 9250,
      // Line 7 — Combine lines 2 through 6. Enter the gain or (loss) here and on the appropriate l
      "form-4797.0.line.7_net_section_1231_gain_loss": -10750,
      // Line 11 — Loss, if any, from line 7
      "form-4797.0.line.11_loss_from_line_7": 10750,
      // Line 14 — Net gain or (loss) from Form 4684, lines 31 and 38a
      "form-4797.0.line.14_net_gain_loss_form_4684": -6000,
      // Line 17 — Combine lines 10 through 16
      "form-4797.0.line.17_ordinary_gain_loss_total": -16750,
      // Line 18a — If the loss on line 11 includes a loss from Form 4684, line 35, column (b)(ii),
      "form-4797.0.line.18a_loss_form_4684_income_producing": 10750,
      // Line 18b — Redetermine the gain or (loss) on line 17 excluding the loss, if any, on line 1
      "form-4797.0.line.18b_redetermined_ordinary_gain_loss": -6000,
    },
  },
  "schedule-d": {
    engineFields: {
      // Line 4 — Short-term gain from Form 6252 and short-term gain or (loss) from Forms 4684, 678
      "schedule-d.0.line.4_short_term_gain_other_forms": 600,
      // Line 7 — Net short-term capital gain or (loss). Combine lines 1a through 6 in column (h)
      "schedule-d.0.line.7_net_short_term_gain_loss": 600,
      // Line 11 — Gain from Form 4797, Part I; long-term gain from Forms 2439 and 6252; and long-t
      "schedule-d.0.line.11_long_term_gain_other_forms": 400,
      // Line 15 — Net long-term capital gain or (loss). Combine lines 8a through 14 in column (h)
      "schedule-d.0.line.15_net_long_term_gain_loss": 400,
      // Line 16 — Combine lines 7 and 15 and enter the result
      "schedule-d.1.line.16_combined_gain_loss": 1000,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 4 — Other gains or (losses)
      "schedule-1.0.line.4": -6000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": -6000,
    },
    // Form 4797 files (line 39's gain), so line 4 is its line 18b and the "4684" box stays empty.
    renderedChecked: ["schedule-1.0.line.4_form_4797"],
    renderedBlank: ["schedule-1.0.line.4_form_4684"],
  },
  "schedule-a": {
    engineFields: {
      // Line 2 — Enter amount from Form 1040 or 1040-SR, line 11b
      "schedule-a.0.line.2_agi_from_1040": 180000,
      // Line 3 — Multiply line 2 by 7.5% (0.075)
      "schedule-a.0.line.3_agi_multiplied": 13500,
      // Line 5b — State and local real estate taxes (see instructions)
      "schedule-a.0.line.5b_real_estate_taxes": 5600,
      // Line 5d — Add lines 5a through 5c
      "schedule-a.0.line.5d_total_state_local_taxes": 5600,
      // Line 5e — Enter the smaller of line 5d or $40,000 ($20,000 if married filing separately)
      "schedule-a.0.line.5e_salt_cap": 5600,
      // Line 7 — Add lines 5e and 6
      "schedule-a.0.line.7_total_taxes": 5600,
      // Line 8a — Home mortgage interest and points reported to you on Form 1098
      "schedule-a.0.line.8a_mortgage_interest_form1098": 14200,
      // Line 8e — Add lines 8a through 8c
      "schedule-a.0.line.8e_total_mortgage_interest_points": 14200,
      // Line 10 — Add lines 8e and 9
      "schedule-a.0.line.10_total_interest": 14200,
      // Line 11 — Gifts by cash or check
      "schedule-a.0.line.11_gifts_cash_check": 2500,
      // Line 14 — Add lines 11 through 13
      "schedule-a.0.line.14_total_gifts": 2500,
      // Line 16 — Other itemized deductions. List type and amount (amount field)
      "schedule-a.0.line.16_other_itemized_deductions_amount": 17250,
      // Line 17 — Total Itemized Deductions. Add the amounts in the far right column for lines 4 t
      "schedule-a.0.line.17_total_itemized_deductions": 39550,
    },
    renderedText: {
      "schedule-a.0.line.16_other_itemized_deductions_description":
        "Form 4684, lines 32 and 38b 6,500; Form 4797, line 18a 10,750",
    },
  },
  "form-172": {
    engineFields: {
      // Line 1 — For individuals, subtract your standard deduction or itemized deductions from you
      "form-172.0.part1.1_agi_less_deductions": 140450,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 185000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 185000,
      // Line 7a — Capital gain or (loss). Attach Schedule D if required
      "form-1040.line.7a": 1000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": -6000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 180000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 180000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 180000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 39550,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 39550,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 140450,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 26519,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 26519,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 26519,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 26519,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 31000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 31000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 31000,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 4481,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 4481,
    },
  },
};

export function anaiyaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
