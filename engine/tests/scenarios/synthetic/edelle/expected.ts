/*
 * edelle — LOCKED expected values, drafted from the engine's
 * output on 2026-11-28 (scripts/draftExpected.ts).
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
  "form-7220": {
    engineFields: {
      // The first of the four Forms 7220 (fourplex unit 1). Part II row 1 — (d) workers, (e) hours, (f) wages, (g) fringe benefits, (h) (f) + (g)
      "form-7220.1.part2.row1_col_d": 6,
      "form-7220.1.part2.row1_col_e": 1200,
      "form-7220.1.part2.row1_col_f": 42000,
      "form-7220.1.part2.row1_col_g": 8400,
      "form-7220.1.part2.row1_col_h": 50400,
      // Part II line 20 — the totals of the one row
      "form-7220.1.part2.line20_col_d": 6,
      "form-7220.1.part2.line20_col_e": 1200,
      "form-7220.1.part2.line20_col_f": 42000,
      "form-7220.1.part2.line20_col_g": 8400,
      "form-7220.1.part2.line20_col_h": 50400,
    },
  },
  "form-8908": {
    engineFields: {
      // Line D — Complete Part II and list the person or business (certifier) you used to secure a
      "form-8908.0.header.d_number_of_certifiers": 3,
      // Line E — Enter the total number of home certifications reported in Part II, column (c). Th
      "form-8908.0.header.e_total_home_certifications": 8,
      // Line 1a — Enter the total number of qualified new energy efficient homes eligible to parti
      "form-8908.0.line.1a_single_family_homes_not_zero_energy": 1,
      // Line 1b — Multiply line 1a by $2,500
      "form-8908.0.line.1b_single_family_credit": 2500,
      // Line 3a — Enter the total number of qualified new energy efficient homes eligible to parti
      "form-8908.0.line.3a_multifamily_wage_not_zero_energy": 2,
      // Line 3b — Multiply line 3a by $2,500
      "form-8908.0.line.3b_multifamily_wage_credit": 5000,
      // Line 4a — Enter the total number of qualified new energy efficient homes eligible to parti
      "form-8908.0.line.4a_multifamily_wage_zero_energy": 2,
      // Line 4b — Multiply line 4a by $5,000
      "form-8908.0.line.4b_multifamily_wage_zero_energy_credit": 10000,
      // Line 5a — Enter the total number of qualified new energy efficient homes eligible to parti
      "form-8908.0.line.5a_multifamily_no_wage_not_zero_energy": 1,
      // Line 5b — Multiply line 5a by $500
      "form-8908.0.line.5b_multifamily_no_wage_credit": 500,
      // Line 6a — Enter the total number of qualified new energy efficient homes eligible to parti
      "form-8908.1.line.6a_multifamily_zero_energy_homes": 2,
      // Line 6b — Multiply line 6a by $1,000
      "form-8908.1.line.6b_multiply_line_6a_by_1000": 2000,
      // Line 7 — Energy efficient home credit from partnerships and S corporations
      "form-8908.1.line.7_credit_from_partnerships_s_corps": 7500,
      // Line 8 — Add lines 1b, 2b, 3b, 4b, 5b, 6b, and 7
      "form-8908.1.line.8_total_energy_efficient_home_credit": 27500,
      // Row 1 — (c) Number of your homes certified by this certifier
      "form-8908.1.part2.row1_homes_certified": 3,
      // Row 2 — (c) Number of your homes certified by this certifier
      "form-8908.1.part2.row2_homes_certified": 4,
      // Row 3 — (c) Number of your homes certified by this certifier
      "form-8908.1.part2.row3_homes_certified": 1,
      // Row 3 — (d) Number of certifications that were modified from the original certification
      "form-8908.1.part2.row3_modified_certifications": 1,
    },
  },
  "form-4562": {
    engineFields: {
      // Line 19i (Residential rental property, row 1) — (c) Basis for depreciation (business/inves
      "form-4562.0.line.19i_row1_basis": 357500,
      // Line 19i (Residential rental property, row 1) — (g) Depreciation deduction
      "form-4562.0.line.19i_row1_deduction": 10292,
      // Line 22 — Total. Add amounts from line 12, lines 14 through 17, lines 19 and 20 in column
      "form-4562.1.line.22_total": 10292,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 2 — Fair Rental Days (Property A)
      "schedule-e.0.line.2_fair_rental_days_a": 306,
      // Line 2 — Fair Rental Days (Property B)
      "schedule-e.0.line.2_fair_rental_days_b": 245,
      // Line 2 — Fair Rental Days (Property C)
      "schedule-e.0.line.2_fair_rental_days_c": 153,
      // Line 3 — Rents received (Property A)
      "schedule-e.0.line.3_rents_received_a": 26000,
      // Line 3 — Rents received (Property B)
      "schedule-e.0.line.3_rents_received_b": 60800,
      // Line 3 — Rents received (Property C)
      "schedule-e.0.line.3_rents_received_c": 25500,
      // Line 9 — Insurance (Property A)
      "schedule-e.0.line.9_insurance_a": 1800,
      // Line 9 — Insurance (Property B)
      "schedule-e.0.line.9_insurance_b": 4400,
      // Line 9 — Insurance (Property C)
      "schedule-e.0.line.9_insurance_c": 2000,
      // Line 16 — Taxes (Property A)
      "schedule-e.0.line.16_taxes_a": 6000,
      // Line 16 — Taxes (Property B)
      "schedule-e.0.line.16_taxes_b": 14000,
      // Line 16 — Taxes (Property C)
      "schedule-e.0.line.16_taxes_c": 6000,
      // Line 17 — Utilities (Property B)
      "schedule-e.0.line.17_utilities_b": 3000,
      // Line 18 — Depreciation expense or depletion (Property A)
      "schedule-e.0.line.18_depreciation_or_depletion_a": 10292,
      // Line 18 — Depreciation expense or depletion (Property B)
      "schedule-e.0.line.18_depreciation_or_depletion_b": 24659,
      // Line 18 — Depreciation expense or depletion (Property C)
      "schedule-e.0.line.18_depreciation_or_depletion_c": 10602,
      // Line 20 — Total expenses. Add lines 5 through 19 (Property A)
      "schedule-e.0.line.20_total_expenses_a": 18092,
      // Line 20 — Total expenses. Add lines 5 through 19 (Property B)
      "schedule-e.0.line.20_total_expenses_b": 46059,
      // Line 20 — Total expenses. Add lines 5 through 19 (Property C)
      "schedule-e.0.line.20_total_expenses_c": 18602,
      // Line 21 — Subtract line 20 from line 3 (rents) and/or 4 (royalties) (Property A)
      "schedule-e.0.line.21_income_or_loss_a": 7908,
      // Line 21 — Subtract line 20 from line 3 (rents) and/or 4 (royalties) (Property B)
      "schedule-e.0.line.21_income_or_loss_b": 14741,
      // Line 21 — Subtract line 20 from line 3 (rents) and/or 4 (royalties) (Property C)
      "schedule-e.0.line.21_income_or_loss_c": 6898,
      // Line 23a — Total of all amounts reported on line 3 for all rental properties
      "schedule-e.0.line.23a_total_rents": 112300,
      // Line 23d — Total of all amounts reported on line 18 for all properties
      "schedule-e.0.line.23d_total_depreciation": 45553,
      // Line 23e — Total of all amounts reported on line 20 for all properties
      "schedule-e.0.line.23e_total_expenses": 82753,
      // Line 24 — Income. Add positive amounts shown on line 21. Do not include any losses
      "schedule-e.0.line.24_income": 29547,
      // Line 26 — Total rental real estate and royalty income or (loss). Combine lines 24 and 25
      "schedule-e.0.line.26_total_income_or_loss": 29547,
      // Line 28 row A — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_a_col_k_nonpassive_income": 240000,
      // Line 29a — Totals, column (k) nonpassive income
      "schedule-e.1.line.29a_totals_col_k": 240000,
      // Line 30 — Add columns (h) and (k) of line 29a
      "schedule-e.1.line.30_add_income_columns": 240000,
      // Line 32 — Total partnership and S corporation income or (loss). Combine lines 30 and 31
      "schedule-e.1.line.32_total_partnership_s_corp_income": 240000,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 269547,
      // Line 43 — Reconciliation for real estate professionals. If you were a real estate professi
      "schedule-e.1.line.43_real_estate_professional_reconciliation": 29547,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 269547,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 269547,
    },
  },
  "form-6251": {
    engineFields: {
      // Line 1a — Subtract Schedule 1-A (Form 1040), line 37, from Form 1040, 1040-SR, or 1040-NR,
      "form-6251.0.line.1a_deductions_less_schedule_1a": 15750,
      // Line 1b — Subtract line 1a from Form 1040, 1040-SR, or 1040-NR, line 11b (if less than zer
      "form-6251.0.line.1b_taxable_income_start": 253797,
      // Line 2a — If filing Schedule A (Form 1040), enter the taxes from Schedule A, line 7; other
      "form-6251.0.line.2a_taxes_or_standard_deduction": 15750,
      // Line 4 — Alternative minimum taxable income. Combine lines 1b through 3
      "form-6251.0.line.4_alternative_minimum_taxable_income": 269547,
      // Line 5 — Exemption
      "form-6251.0.line.5_exemption": 88100,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-6251.0.line.6_amti_less_exemption": 181447,
      // Line 7 — Tax on line 6: complete Part III and enter line 40 if you have capital gain distr
      "form-6251.0.line.7_tax_on_line_6": 47176,
      // Line 9 — Tentative minimum tax. Subtract line 8 from line 7
      "form-6251.0.line.9_tentative_minimum_tax": 47176,
      // Line 10 — Add Form 1040 or 1040-SR, line 16 (minus any tax from Form 4972), and Schedule 2
      "form-6251.0.line.10_regular_tax_less_credits": 58376,
    },
  },
  "form-3800": {
    engineFields: {
      // Line 1 — Credits not subject to the passive activity limit from Part III, line 2: combine
      "form-3800.0.line.1_credits_not_passive_limited": 27500,
      // Line 6 — Add lines 1, 3, 4, and 5
      "form-3800.0.line.6_total_credits_not_allowed_tmt": 27500,
      // Line 7 — Regular tax before credits
      "form-3800.0.line.7_regular_tax_before_credits": 58376,
      // Line 9 — Add lines 7 and 8
      "form-3800.0.line.9_regular_tax_plus_amt": 58376,
      // Line 11 — Net income tax. Subtract line 10c from line 9
      "form-3800.0.line.11_net_income_tax": 58376,
      // Line 12 — Net regular tax. Subtract line 10c from line 7. If zero or less, enter -0-
      "form-3800.0.line.12_net_regular_tax": 58376,
      // Line 13 — Enter 25% (0.25) of the excess, if any, of line 12 (line 11 for corporations) ov
      "form-3800.0.line.13_25_percent_of_excess": 8344,
      // Line 14 — Tentative minimum tax
      "form-3800.0.line.14_tentative_minimum_tax": 47176,
      // Line 15 — Enter the greater of line 13 or line 14
      "form-3800.0.line.15_greater_of_line_13_or_14": 47176,
      // Line 16 — Subtract line 15 from line 11. If zero or less, enter -0-
      "form-3800.0.line.16_net_income_tax_less_line_15": 11200,
      // Line 17 — Enter the smaller of line 6 or line 16. This is the amount of your credit allowe
      "form-3800.0.line.17_credit_allowed_after_38c1_limit": 11200,
      // Line 27 — Subtract line 13 from line 11. If zero or less, enter -0-
      "form-3800.1.line.27_subtract_line_13_from_11": 50032,
      // Line 28 — Add lines 17 and 26
      "form-3800.1.line.28_add_lines_17_and_26": 11200,
      // Line 29 — Subtract line 28 from line 27. If zero or less, enter -0-
      "form-3800.1.line.29_subtract_line_28_from_27": 38832,
      // Line 38 — Credit allowed for the current year. Add lines 28 and 37
      "form-3800.1.line.38_credit_allowed_current_year": 11200,
      // Line 1p — Form 8908 — (a) No. of items
      "form-3800.2.part3.1p_form_8908_col_a": 2,
      // Line 1p — Form 8908 — (e) Credits not subject to the passive activity limits
      "form-3800.2.part3.1p_form_8908_col_e": 27500,
      // Line 1p — Form 8908 — (g) Combine columns (e) and (f) with the credit from column (d) allo
      "form-3800.2.part3.1p_form_8908_col_g": 27500,
      // Line 2 — Add lines 1a–1zz — (e) Credits not subject to the passive activity limits
      "form-3800.2.part3.2_add_lines_1a_1zz_col_e": 27500,
      // Line 2 — Add lines 1a–1zz — (g) Combine columns (e) and (f) with the credit from column (d
      "form-3800.2.part3.2_add_lines_1a_1zz_col_g": 27500,
      // Line 6 — Add lines 2, 3, and 5: (e) Credits not subject to the passive activity limits
      "form-3800.3.part3.6_add_lines_2_3_5_col_e": 27500,
      // Line 6 — Add lines 2, 3, and 5: (g) Combine columns (e) and (f) with the credit from colum
      "form-3800.3.part3.6_add_lines_2_3_5_col_g": 27500,
      // Part V, line 1, column (e) — Not subject to the limit: credits other than transfer electio
      "form-3800.7.part5.1_breakdown_col_e": 7500,
      // Part V, line 2, column (e) — Not subject to the limit: credits other than transfer electio
      "form-3800.7.part5.2_breakdown_col_e": 20000,
      // Line 1 — (g) Combine columns (d)(4), (e), (f)(1), and (f)(2)
      "form-3800.7.part5.1_breakdown_col_g": 7500,
      // Line 1 — (h)(2) Subtract column (h)(1) from column (g) (credit excluding EPE)
      "form-3800.7.part5.1_breakdown_col_h2": 7500,
      // Line 1 — (i)(1) Amount of column (h)(2) applied against tax in Part II
      "form-3800.7.part5.1_breakdown_col_i1": 7500,
      // Line 2 — (g) Combine columns (d)(4), (e), (f)(1), and (f)(2)
      "form-3800.7.part5.2_breakdown_col_g": 20000,
      // Line 2 — (h)(2) Subtract column (h)(1) from column (g) (credit excluding EPE)
      "form-3800.7.part5.2_breakdown_col_h2": 20000,
      // Line 2 — (i)(1) Amount of column (h)(2) applied against tax in Part II
      "form-3800.7.part5.2_breakdown_col_i1": 3700,
      // Line 2 — (k) Carryforward to 2026. Subtract column (i)(1) from column (h)(2)
      "form-3800.7.part5.2_breakdown_col_k": 16300,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 6a — General business credit. Attach Form 3800
      "schedule-3.0.line.6a": 11200,
      // Line 7 — Total other nonrefundable credits. Add lines 6a through 6z
      "schedule-3.0.line.7": 11200,
      // Line 8 — Add lines 1 through 4, 5a, 5b, and 7. Enter here and on Form 1040, line 20
      "schedule-3.0.line.8": 11200,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 269547,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 269547,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 269547,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 269547,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 253797,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 58376,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 58376,
      // Line 20 — Amount from Schedule 3, line 8
      "form-1040.line.20": 11200,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 11200,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 47176,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 47176,
      // Line 37 — Amount you owe
      "form-1040.line.37": 47176,
    },
  },
};

export function edelleExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
