/*
 * rand — LOCKED expected values, drafted from the engine's
 * output on 2026-11-27 (scripts/draftExpected.ts).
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
  "form-7210": {
    engineFields: {
      // Line 6a — Emissions less than 0.45 kg CO2e per kg: kilograms of qualified clean hydrogen p
      "form-7210.0.line.6a_less_than_0_45_col_a": 9400,
      // Line 6a — Emissions less than 0.45: column (a) x column (b) ($0.637)
      "form-7210.0.line.6a_less_than_0_45_col_c": 5988,
      // Line 6b — Emissions 0.45 to less than 1.5 kg CO2e per kg: kilograms of qualified clean hyd
      "form-7210.0.line.6b_0_45_to_1_5_col_a": 6300,
      // Line 6b — Emissions 0.45 to less than 1.5: column (a) x column (b) ($0.213)
      "form-7210.0.line.6b_0_45_to_1_5_col_c": 1342,
      // Line 6c — Emissions 1.5 to less than 2.5 kg CO2e per kg: kilograms of qualified clean hydr
      "form-7210.0.line.6c_1_5_to_2_5_col_a": 4800,
      // Line 6c — Emissions 1.5 to less than 2.5: column (a) x column (b) ($0.159)
      "form-7210.0.line.6c_1_5_to_2_5_col_c": 763,
      // Line 6d — Emissions 2.5 to not greater than 4.0 kg CO2e per kg: kilograms of qualified cle
      "form-7210.0.line.6d_2_5_to_4_0_col_a": 3600,
      // Line 6d — Emissions 2.5 to not greater than 4.0: column (a) x column (b) ($0.127)
      "form-7210.0.line.6d_2_5_to_4_0_col_c": 457,
      // Line 7 — Credit before reduction. Add column (c) of lines 6a through 6d
      "form-7210.0.line.7_credit_before_reduction": 8550,
      // Line 8b — Multiply line 7 by line 8a
      "form-7210.0.line.8b_line_7_times_8a": 428,
      // Line 8c — Multiply line 7 by 15% (0.15)
      "form-7210.0.line.8c_line_7_times_15_percent": 1283,
      // Line 8d — Enter the smaller of line 8b or 8c
      "form-7210.0.line.8d_smaller_of_8b_8c": 428,
      // Line 9 — Subtract line 8d from line 7
      "form-7210.0.line.9_credit_after_bond_reduction": 8122,
      // Line 10 — Increased credit amount for qualified clean hydrogen production facilities. If y
      "form-7210.0.line.10_increased_credit_amount": 40610,
      // Line 11 — Clean hydrogen credit from partnerships and S corporations
      "form-7210.0.line.11_credit_from_partnerships_s_corps": 2750,
      // Line 12 — Add lines 10 and 11
      "form-7210.0.line.12_clean_hydrogen_credit": 43360,
    },
  },
  "form-7220": {
    engineFields: {
      // Row 1 — (d) Number of laborers/mechanics in classification
      "form-7220.1.part2.row1_col_d": 2,
      // Row 1 — (e) Total hours worked
      "form-7220.1.part2.row1_col_e": 160,
      // Row 1 — (f) Total hourly wages paid to laborers/mechanics
      "form-7220.1.part2.row1_col_f": 8000,
      // Row 1 — (g) Total bona fide fringe benefits paid
      "form-7220.1.part2.row1_col_g": 1600,
      // Row 1 — (h) Add columns (f) and (g)
      "form-7220.1.part2.row1_col_h": 9600,
      // Line 20 — Totals for all items: (d) to (h)
      "form-7220.1.part2.line20_col_d": 2,
      "form-7220.1.part2.line20_col_e": 160,
      "form-7220.1.part2.line20_col_f": 8000,
      "form-7220.1.part2.line20_col_g": 1600,
      "form-7220.1.part2.line20_col_h": 9600,
    },
    // Line 5 No (placed in service in 2024: lines 6 and 9 skipped), lines 7 and 8 No, line 10 Yes
    renderedChecked: [
      "form-7220.0.part1.5_placed_in_service_this_year_no",
      "form-7220.0.part1.7_qualifying_pla_no",
      "form-7220.0.part1.8_wage_correction_payments_no",
      "form-7220.0.part1.10_alterations_or_repairs_yes",
    ],
  },
  "form-3800": {
    engineFields: {
      // B(ii) — If "Yes," enter the number of transfer election statements attached to your return
      "form-3800.0.header.b_ii_transfer_election_statements_count": 1,
      // Line 1 — Credits not subject to the passive activity limit from Part III, line 2: combine
      "form-3800.0.line.1_credits_not_passive_limited": 28360,
      // Line 6 — Add lines 1, 3, 4, and 5
      "form-3800.0.line.6_total_credits_not_allowed_tmt": 28360,
      // Line 7 — Regular tax before credits
      "form-3800.0.line.7_regular_tax_before_credits": 50531,
      // Line 9 — Add lines 7 and 8
      "form-3800.0.line.9_regular_tax_plus_amt": 50531,
      // Line 11 — Net income tax. Subtract line 10c from line 9
      "form-3800.0.line.11_net_income_tax": 50531,
      // Line 12 — Net regular tax. Subtract line 10c from line 7. If zero or less, enter -0-
      "form-3800.0.line.12_net_regular_tax": 50531,
      // Line 13 — Enter 25% (0.25) of the excess, if any, of line 12 (line 11 for corporations) ov
      "form-3800.0.line.13_25_percent_of_excess": 6383,
      // Line 14 — Tentative minimum tax
      "form-3800.0.line.14_tentative_minimum_tax": 40881,
      // Line 15 — Enter the greater of line 13 or line 14
      "form-3800.0.line.15_greater_of_line_13_or_14": 40881,
      // Line 16 — Subtract line 15 from line 11. If zero or less, enter -0-
      "form-3800.0.line.16_net_income_tax_less_line_15": 9650,
      // Line 17 — Enter the smaller of line 6 or line 16. This is the amount of your credit allowe
      "form-3800.0.line.17_credit_allowed_after_38c1_limit": 9650,
      // Line 27 — Subtract line 13 from line 11. If zero or less, enter -0-
      "form-3800.1.line.27_subtract_line_13_from_11": 44148,
      // Line 28 — Add lines 17 and 26
      "form-3800.1.line.28_add_lines_17_and_26": 9650,
      // Line 29 — Subtract line 28 from line 27. If zero or less, enter -0-
      "form-3800.1.line.29_subtract_line_28_from_27": 34498,
      // Line 38 — Credit allowed for the current year. Add lines 28 and 37
      "form-3800.1.line.38_credit_allowed_current_year": 9650,
      // Line 1g — Form 7210 — (a) No. of items
      "form-3800.2.part3.1g_form_7210_col_a": 2,
      // Line 1g — Form 7210 — (e) Credits not subject to the passive activity limits
      "form-3800.2.part3.1g_form_7210_col_e": 43360,
      // Line 1g — Form 7210 — (f) Credit transfer election amount (enter amounts transferred out a
      "form-3800.2.part3.1g_form_7210_col_f": -15000,
      // Line 1g — Form 7210 — (g) Combine columns (e) and (f) with the credit from column (d) allo
      "form-3800.2.part3.1g_form_7210_col_g": 28360,
      // Line 1g — Form 7210 — (i) Amount of column (g) applied against tax in Part II
      "form-3800.2.part3.1g_form_7210_col_i": 9650,
      // Line 2 — Add lines 1a–1zz — (e) Credits not subject to the passive activity limits
      "form-3800.2.part3.2_add_lines_1a_1zz_col_e": 43360,
      // Line 2 — Add lines 1a–1zz — (f) Credit transfer election amount (enter amounts transferred
      "form-3800.2.part3.2_add_lines_1a_1zz_col_f": -15000,
      // Line 2 — Add lines 1a–1zz — (g) Combine columns (e) and (f) with the credit from column (d
      "form-3800.2.part3.2_add_lines_1a_1zz_col_g": 28360,
      // Line 2 — Add lines 1a–1zz — (i) Amount of column (g) applied against tax in Part II
      "form-3800.2.part3.2_add_lines_1a_1zz_col_i": 9650,
      // Line 6 — Add lines 2, 3, and 5: (e) Credits not subject to the passive activity limits
      "form-3800.3.part3.6_add_lines_2_3_5_col_e": 43360,
      // Line 6 — Add lines 2, 3, and 5: (f) Credit transfer election amount (enter amounts transfe
      "form-3800.3.part3.6_add_lines_2_3_5_col_f": -15000,
      // Line 6 — Add lines 2, 3, and 5: (g) Combine columns (e) and (f) with the credit from colum
      "form-3800.3.part3.6_add_lines_2_3_5_col_g": 28360,
      // Line 6 — Add lines 2, 3, and 5: (i) Amount of column (g) applied against tax in Part II
      "form-3800.3.part3.6_add_lines_2_3_5_col_i": 9650,
      // Part V, line 1, column (e) — Not subject to the limit: credits other than transfer electio
      "form-3800.7.part5.1_breakdown_col_e": 2750,
      // Part V, line 2, column (e) — Not subject to the limit: credits other than transfer electio
      "form-3800.7.part5.2_breakdown_col_e": 40610,
      // Part V, line 2, column (f)(1) — Not subject to the limit: transfer election credits sold
      "form-3800.7.part5.2_breakdown_col_f1": 15000,
      // Line 1 — (g) Combine columns (d)(4), (e), (f)(1), and (f)(2)
      "form-3800.7.part5.1_breakdown_col_g": 2750,
      // Line 1 — (h)(2) Subtract column (h)(1) from column (g) (credit excluding EPE)
      "form-3800.7.part5.1_breakdown_col_h2": 2750,
      // Line 1 — (i)(1) Amount of column (h)(2) applied against tax in Part II
      "form-3800.7.part5.1_breakdown_col_i1": 2750,
      // Line 2 — (g) Combine columns (d)(4), (e), (f)(1), and (f)(2)
      "form-3800.7.part5.2_breakdown_col_g": 25610,
      // Line 2 — (h)(2) Subtract column (h)(1) from column (g) (credit excluding EPE)
      "form-3800.7.part5.2_breakdown_col_h2": 25610,
      // Line 2 — (i)(1) Amount of column (h)(2) applied against tax in Part II
      "form-3800.7.part5.2_breakdown_col_i1": 6900,
      // Line 2 — (k) Carryforward to 2026. Subtract column (i)(1) from column (h)(2)
      "form-3800.7.part5.2_breakdown_col_k": 18710,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 6a — General business credit. Attach Form 3800
      "schedule-3.0.line.6a": 9650,
      // Line 7 — Total other nonrefundable credits. Add lines 6a through 6z
      "schedule-3.0.line.7": 9650,
      // Line 8 — Add lines 1 through 4, 5a, 5b, and 7. Enter here and on Form 1040, line 20
      "schedule-3.0.line.8": 9650,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 317800,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 317800,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 15067,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 302733,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 302733,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 57397,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 73147,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 229586,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 50531,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 50531,
      // Line 20 — Amount from Schedule 3, line 8
      "form-1040.line.20": 9650,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 9650,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 40881,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 30908,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 71789,
      // Line 26 — 2025 estimated tax payments and amount applied from 2024 return
      "form-1040.line.26": 36000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 36000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 35789,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 309800,
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 8000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 317800,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 15067,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 15067,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 30133,
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 775,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 30908,
    },
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 486000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 486000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 486000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 486000,
      // Line 21 — Repairs and maintenance
      "schedule-c.0.line.21": 12600,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 14800,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 9800,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 18400,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 61200,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 54000,
      // Line 16b — Interest: Other
      "schedule-c.0.line.16b": 5400,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 176200,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 309800,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 309800,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 309800,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 309800,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 286100,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 286100,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 286100,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 21836,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 8297,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 30133,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 15067,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 28 row A — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_a_col_k_nonpassive_income": 8000,
      // Line 29a — Totals, column (k) nonpassive income
      "schedule-e.1.line.29a_totals_col_k": 8000,
      // Line 30 — Add columns (h) and (k) of line 29a
      "schedule-e.1.line.30_add_income_columns": 8000,
      // Line 32 — Total partnership and S corporation income or (loss). Combine lines 30 and 31
      "schedule-e.1.line.32_total_partnership_s_corp_income": 8000,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 8000,
    },
  },
  "form-8959": {
    engineFields: {
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 8 — Self-employment income from Schedule SE (Form 1040), Part I, line 6
      "form-8959.0.line.8_self_employment_income": 286100,
      // Line 9 — Enter the following amount for your filing status
      "form-8959.0.line.9_filing_status_threshold_se": 200000,
      // Line 11 — Subtract line 10 from line 9. If zero or less, enter -0-
      "form-8959.0.line.11_threshold_reduced_by_wages": 200000,
      // Line 12 — Subtract line 11 from line 8. If zero or less, enter -0-
      "form-8959.0.line.12_excess_se_income": 86100,
      // Line 13 — Additional Medicare Tax on self-employment income. Multiply line 12 by 0.9% (0.0
      "form-8959.0.line.13_additional_medicare_tax_se": 775,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 775,
    },
  },
  "form-8995-a": {
    engineFields: {
      // Line 2 — Qualified business income from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.2_a": 294733,
      // Line 3 — Multiply line 2 by 20% (0.20) (Column A)
      "form-8995-a.0.line.3_a": 58947,
      // Line 4 — Allocable share of W-2 wages from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.4_a": 54000,
      // Line 5 — Multiply line 4 by 50% (0.50) (Column A)
      "form-8995-a.0.line.5_a": 27000,
      // Line 6 — Multiply line 4 by 25% (0.25) (Column A)
      "form-8995-a.0.line.6_a": 13500,
      // Line 7 — Allocable share of the unadjusted basis immediately after acquisition (UBIA) of a
      "form-8995-a.0.line.7_a": 2400000,
      // Line 8 — Multiply line 7 by 2.5% (0.025) (Column A)
      "form-8995-a.0.line.8_a": 60000,
      // Line 9 — Add lines 6 and 8 (Column A)
      "form-8995-a.0.line.9_a": 73500,
      // Line 10 — Enter the greater of line 5 or line 9 (Column A)
      "form-8995-a.0.line.10_a": 73500,
      // Line 11 — W-2 wage and UBIA of qualified property limitation. Enter the smaller of line 3
      "form-8995-a.0.line.11_a": 58947,
      // Line 13 — Qualified business income deduction before patron reduction. Enter the greater o
      "form-8995-a.0.line.13_a": 58947,
      // Line 15 — Qualified business income component. Subtract line 14 from line 13 (Column A)
      "form-8995-a.0.line.15_a": 58947,
      // Line 16 — Total qualified business income component. Add all amounts reported on line 15
      "form-8995-a.0.line.16": 58947,
      // Line 27 — Total qualified business income component from all qualified trades, businesses,
      "form-8995-a.1.line.27": 58947,
      // Line 32 — Qualified business income deduction before the income limitation. Add lines 27 a
      "form-8995-a.1.line.32": 58947,
      // Line 33 — Taxable income before qualified business income deduction
      "form-8995-a.1.line.33": 286983,
      // Line 35 — Subtract line 34 from line 33. If zero or less, enter -0-
      "form-8995-a.1.line.35": 286983,
      // Line 36 — Income limitation. Multiply line 35 by 20% (0.20)
      "form-8995-a.1.line.36": 57397,
      // Line 37 — Qualified business income deduction before the domestic production activities de
      "form-8995-a.1.line.37": 57397,
      // Line 39 — Total qualified business income deduction. Add lines 37 and 38
      "form-8995-a.1.line.39": 57397,
    },
  },
  "form-6251": {
    engineFields: {
      // Line 1a — Subtract Schedule 1-A (Form 1040), line 37, from Form 1040, 1040-SR, or 1040-NR,
      "form-6251.0.line.1a_deductions_less_schedule_1a": 73147,
      // Line 1b — Subtract line 1a from Form 1040, 1040-SR, or 1040-NR, line 11b (if less than zer
      "form-6251.0.line.1b_taxable_income_start": 229586,
      // Line 2a — If filing Schedule A (Form 1040), enter the taxes from Schedule A, line 7; other
      "form-6251.0.line.2a_taxes_or_standard_deduction": 15750,
      // Line 4 — Alternative minimum taxable income. Combine lines 1b through 3
      "form-6251.0.line.4_alternative_minimum_taxable_income": 245336,
      // Line 5 — Exemption
      "form-6251.0.line.5_exemption": 88100,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-6251.0.line.6_amti_less_exemption": 157236,
      // Line 7 — Tax on line 6: complete Part III and enter line 40 if you have capital gain distr
      "form-6251.0.line.7_tax_on_line_6": 40881,
      // Line 9 — Tentative minimum tax. Subtract line 8 from line 7
      "form-6251.0.line.9_tentative_minimum_tax": 40881,
      // Line 10 — Add Form 1040 or 1040-SR, line 16 (minus any tax from Form 4972), and Schedule 2
      "form-6251.0.line.10_regular_tax_less_credits": 50531,
    },
  },
};

export function randExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
