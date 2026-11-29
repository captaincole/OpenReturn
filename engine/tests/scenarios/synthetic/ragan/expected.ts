/*
 * ragan — LOCKED expected values, drafted from the engine's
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
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 700000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 700000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 700000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 700000,
      // Line 18 — Office expense
      "schedule-c.0.line.18": 5000,
      // Line 11 — Contract labor
      "schedule-c.0.line.11": 50000,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 48000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 60000,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 30000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 12000,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 9000,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 279050,
      // Line 17 — Legal and professional services
      "schedule-c.0.line.17": 6000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 499050,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 200950,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 200950,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 200950,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 200950,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 185577,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 185577,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 185577,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 21836,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 5382,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 27218,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 13609,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 28 row A — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_a_col_k_nonpassive_income": 20000,
      // Line 29a — Totals, column (k) nonpassive income
      "schedule-e.1.line.29a_totals_col_k": 20000,
      // Line 30 — Add columns (h) and (k) of line 29a
      "schedule-e.1.line.30_add_income_columns": 20000,
      // Line 32 — Total partnership and S corporation income or (loss). Combine lines 30 and 31
      "schedule-e.1.line.32_total_partnership_s_corp_income": 20000,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 20000,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 200950,
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 20000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 220950,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 13609,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 13609,
    },
  },
  "form-8995-a": {
    engineFields: {
      // Line 2 — Qualified business income from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.2_a": 187341,
      // Line 2 — Qualified business income from the trade, business, or aggregation (Column B)
      "form-8995-a.0.line.2_b": 20000,
      // Line 3 — Multiply line 2 by 20% (0.20) (Column A)
      "form-8995-a.0.line.3_a": 37468,
      // Line 3 — Multiply line 2 by 20% (0.20) (Column B)
      "form-8995-a.0.line.3_b": 4000,
      // Line 4 — Allocable share of W-2 wages from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.4_a": 300000,
      // Line 4 — Allocable share of W-2 wages from the trade, business, or aggregation (Column B)
      "form-8995-a.0.line.4_b": 60000,
      // Line 5 — Multiply line 4 by 50% (0.50) (Column A)
      "form-8995-a.0.line.5_a": 150000,
      // Line 5 — Multiply line 4 by 50% (0.50) (Column B)
      "form-8995-a.0.line.5_b": 30000,
      // Line 6 — Multiply line 4 by 25% (0.25) (Column A)
      "form-8995-a.0.line.6_a": 75000,
      // Line 6 — Multiply line 4 by 25% (0.25) (Column B)
      "form-8995-a.0.line.6_b": 15000,
      // Line 9 — Add lines 6 and 8 (Column A)
      "form-8995-a.0.line.9_a": 75000,
      // Line 9 — Add lines 6 and 8 (Column B)
      "form-8995-a.0.line.9_b": 15000,
      // Line 10 — Enter the greater of line 5 or line 9 (Column A)
      "form-8995-a.0.line.10_a": 150000,
      // Line 10 — Enter the greater of line 5 or line 9 (Column B)
      "form-8995-a.0.line.10_b": 30000,
      // Line 11 — W-2 wage and UBIA of qualified property limitation. Enter the smaller of line 3
      "form-8995-a.0.line.11_a": 37468,
      // Line 11 — W-2 wage and UBIA of qualified property limitation. Enter the smaller of line 3
      "form-8995-a.0.line.11_b": 4000,
      // Line 13 — Qualified business income deduction before patron reduction. Enter the greater o
      "form-8995-a.0.line.13_a": 37468,
      // Line 13 — Qualified business income deduction before patron reduction. Enter the greater o
      "form-8995-a.0.line.13_b": 4000,
      // Line 15 — Qualified business income component. Subtract line 14 from line 13 (Column A)
      "form-8995-a.0.line.15_a": 37468,
      // Line 15 — Qualified business income component. Subtract line 14 from line 13 (Column B)
      "form-8995-a.0.line.15_b": 4000,
      // Line 16 — Total qualified business income component. Add all amounts reported on line 15
      "form-8995-a.0.line.16": 41468,
      // Line 27 — Total qualified business income component from all qualified trades, businesses,
      "form-8995-a.1.line.27": 41468,
      // Line 32 — Qualified business income deduction before the income limitation. Add lines 27 a
      "form-8995-a.1.line.32": 41468,
      // Line 33 — Taxable income before qualified business income deduction
      "form-8995-a.1.line.33": 191591,
      // Line 35 — Subtract line 34 from line 33. If zero or less, enter -0-
      "form-8995-a.1.line.35": 191591,
      // Line 36 — Income limitation. Multiply line 35 by 20% (0.20)
      "form-8995-a.1.line.36": 38318,
      // Line 37 — Qualified business income deduction before the domestic production activities de
      "form-8995-a.1.line.37": 38318,
      // Line 39 — Total qualified business income deduction. Add lines 37 and 38
      "form-8995-a.1.line.39": 38318,
    },
  },
  "form-6765": {
    engineFields: {
      // Line 5 — Total qualified research expenses (QREs). Enter amount from line 48
      "form-6765.0.line.5_total_qres_from_line_48": 209500,
      // Line 7 — Enter average annual gross receipts
      "form-6765.0.line.7_average_annual_gross_receipts": 585000,
      // Line 8 — Multiply line 7 by the percentage on line 6
      "form-6765.0.line.8_multiply_7_by_6": 17550,
      // Line 9 — Subtract line 8 from line 5. If zero or less, enter -0-
      "form-6765.0.line.9_subtract_8_from_5": 191950,
      // Line 10 — Multiply line 5 by 50% (0.50)
      "form-6765.0.line.10_multiply_5_by_50": 104750,
      // Line 11 — Enter the smaller of line 9 or line 10
      "form-6765.0.line.11_smaller_of_9_or_10": 104750,
      // Line 12 — Add lines 1, 4, and 11
      "form-6765.0.line.12_add_lines": 104750,
      // Line 13 — If you elect to reduce the credit under section 280C, then multiply line 12 by 1
      "form-6765.0.line.13_regular_credit": 20950,
      // Line 28 — Subtract line 27 from line 13 or line 26 (whichever applies). If zero or less, e
      "form-6765.1.line.28_subtract_27_from_13_or_26": 20950,
      // Line 30 — Add lines 28 and 29
      "form-6765.1.line.30_total_current_year_credit": 20950,
      // Line 37 — Enter the number of business components generating the QREs on line 5 or line 20
      "form-6765.1.line.37_business_components_count": 3,
      // Line 42 — Total wages for qualified services for all business components (do not include a
      "form-6765.1.line.42_total_qualified_wages": 150000,
      // Line 43 — Total costs of supplies for all business components
      "form-6765.1.line.43_total_supplies_cost": 20000,
      // Line 44 — Total rental or lease cost of computers for all business components
      "form-6765.1.line.44_total_computer_rental_cost": 6000,
      // Line 45 — Total applicable amount of contract research for all business components (do not
      "form-6765.1.line.45_contract_research_amount": 33500,
      // Line 47 — Add line 45 and line 46
      "form-6765.1.line.47_add_lines": 33500,
      // Line 48 — Add lines 42, 43, 44, and 47, then enter line 48 on either line 5 or line 20, wh
      "form-6765.1.line.48_total_qres": 209500,
    },
  },
  "form-3800": {
    engineFields: {
      // Line 7 — Regular tax before credits
      "form-3800.0.line.7_regular_tax_before_credits": 29633,
      // Line 9 — Add lines 7 and 8
      "form-3800.0.line.9_regular_tax_plus_amt": 29633,
      // Line 11 — Net income tax. Subtract line 10c from line 9
      "form-3800.0.line.11_net_income_tax": 29633,
      // Line 12 — Net regular tax. Subtract line 10c from line 7. If zero or less, enter -0-
      "form-3800.0.line.12_net_regular_tax": 29633,
      // Line 13 — Enter 25% (0.25) of the excess, if any, of line 12 (line 11 for corporations) ov
      "form-3800.0.line.13_25_percent_of_excess": 1158,
      // Line 27 — Subtract line 13 from line 11. If zero or less, enter -0-
      "form-3800.1.line.27_subtract_line_13_from_11": 28475,
      // Line 29 — Subtract line 28 from line 27. If zero or less, enter -0-
      "form-3800.1.line.29_subtract_line_28_from_27": 28475,
      // Line 30 — Enter the general business credit from line 5 of Part III: combine column (e) wi
      "form-3800.1.line.30_specified_general_business_credit": 20950,
      // Line 36 — Add lines 30, 33, 34, and 35
      "form-3800.1.line.36_add_lines_30_33_34_35": 20950,
      // Line 37 — Enter the smaller of line 29 or line 36. This is the amount allowed for specifie
      "form-3800.1.line.37_specified_credits_allowed": 20950,
      // Line 38 — Credit allowed for the current year. Add lines 28 and 37
      "form-3800.1.line.38_credit_allowed_current_year": 20950,
      // Line 4i — Form 6765 (ESB): (e) Credits not subject to the passive activity limits
      "form-3800.3.part3.4i_form_6765_esb_col_e": 20950,
      // Line 4i — Form 6765 (ESB): (g) Combine columns (e) and (f) with the credit from column (d)
      "form-3800.3.part3.4i_form_6765_esb_col_g": 20950,
      // Line 5 — Add lines 4a–4z: (e) Credits not subject to the passive activity limits
      "form-3800.3.part3.5_add_lines_4a_4z_col_e": 20950,
      // Line 5 — Add lines 4a–4z: (g) Combine columns (e) and (f) with the credit from column (d)
      "form-3800.3.part3.5_add_lines_4a_4z_col_g": 20950,
      // Line 6 — Add lines 2, 3, and 5: (e) Credits not subject to the passive activity limits
      "form-3800.3.part3.6_add_lines_2_3_5_col_e": 20950,
      // Line 6 — Add lines 2, 3, and 5: (g) Combine columns (e) and (f) with the credit from colum
      "form-3800.3.part3.6_add_lines_2_3_5_col_g": 20950,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 27218,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 27218,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 6a — General business credit. Attach Form 3800
      "schedule-3.0.line.6a": 20950,
      // Line 7 — Total other nonrefundable credits. Add lines 6a through 6z
      "schedule-3.0.line.7": 20950,
      // Line 8 — Add lines 1 through 4, 5a, 5b, and 7. Enter here and on Form 1040, line 20
      "schedule-3.0.line.8": 20950,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 220950,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 220950,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 13609,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 207341,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 207341,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 38318,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 54068,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 153273,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 29633,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 29633,
      // Line 20 — Amount from Schedule 3, line 8
      "form-1040.line.20": 20950,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 20950,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 8683,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 27218,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 35901,
      // Line 26 — 2025 estimated tax payments and amount applied from 2024 return
      "form-1040.line.26": 36000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 36000,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 99,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 99,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Line 3 . Business income or (loss). See instructions. Column A. Federal Amounts.
      "schedule-ca.0.line.b3_federal": 200950,
      // Line 3 . Column B. Subtractions.
      "schedule-ca.0.line.b3_subtractions": 20950,
      // Line 3 . Column C. Additions.
      "schedule-ca.0.line.b3_additions": 15225,
      // Line 5. Rental real estate, royalties, partnerships, S corporations, trusts, etcetera. Col
      "schedule-ca.0.line.b5_federal": 20000,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 220950,
      // Line 10. Column B. Subtractions.
      "schedule-ca.2.line.b10_subtractions": 20950,
      // Line 10. Column C. Additions.
      "schedule-ca.2.line.b10_additions": 15225,
      // Line 15. Deductible part of self-employment tax. See instructions. Column A. Federal Amoun
      "schedule-ca.2.line.c15_federal": 13609,
      // Line 26. Add line 11 through line 23 and line 25 in columns A, B, and C. See instructions.
      "schedule-ca.3.line.c26_federal": 13609,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 207341,
      // Line 27. Column B. Subtractions.
      "schedule-ca.3.line.c27_subtractions": 20950,
      // Line 27. Column C. Additions.
      "schedule-ca.3.line.c27_additions": 15225,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 5706,
    },
  },
  "form-3523": {
    engineFields: {
      // Line 5. Wages for qualified services. See instructions.
      "form-3523.0.line.5_wages_qualified_services": 150000,
      // Line 6. Cost of supplies. See instructions.
      "form-3523.0.line.6_cost_of_supplies": 20000,
      // Line 7. Rental or lease costs of computers. See instructions.
      "form-3523.0.line.7_computer_rental_lease_costs": 6000,
      // Line 8. Enter the applicable percentage of contract research expenses. See instructions.
      "form-3523.0.line.8_contract_research_expenses": 27000,
      // Line 9. Total qualified research expenses. Add line 5 through line 8.
      "form-3523.0.line.9_total_qualified_research_expenses": 203000,
      // Line 11. Enter average annual gross receipts. See instructions.
      "form-3523.0.line.11_average_annual_gross_receipts": 355000,
      // Line 12. Base amount. Multiply line 11 by the percentage on line 10.
      "form-3523.0.line.12_base_amount": 10650,
      // Line 13. Subtract line 12 from line 9. If zero or less, enter 0.
      "form-3523.0.line.13_qre_over_base_amount": 192350,
      // Line 14. Multiply line 9 by 50% (.50). See instructions.
      "form-3523.0.line.14_half_of_qre": 101500,
      // Line 15. Enter the smaller of line 13 or line 14.
      "form-3523.0.line.15_smaller_of_13_or_14": 101500,
      // Line 16. Multiply line 15 by 15% (.15).
      "form-3523.0.line.16_incremental_qre_credit": 15225,
      // 17a. Regular credit. Add line 4 and line 16. If you do not elect the reduced credit under
      "form-3523.0.line.17a_regular_credit": 15225,
      // Section C, Line 32. Pass-through research credit(s) from S corporations, estates, trusts,
      "form-3523.1.line.32_pass_through_research_credits": 1481,
      // Line 33. Current year research credit. If you did not elect the reduced credit under I R C
      "form-3523.1.line.33_current_year_research_credit": 16706,
      // Line 35. Subtract line 34 from line 33.
      "form-3523.1.line.35_non_passive_credit": 16706,
      // Line 37. Non-passive activity credit carryover from prior year. (Do not include credits re
      "form-3523.1.line.37_non_passive_carryover_prior_year": 1000,
      // Line 38. Total. Add line 35 through line 37.
      "form-3523.1.line.38_total_research_credit": 17706,
      // Part II, Line 39. Credit claimed. Enter the amount of the credit claimed on the current ye
      "form-3523.1.line.39_credit_claimed": 14505,
      // Line 42. Credit carryover available for use or assignment for future years. Subtract lines
      "form-3523.1.line.42_credit_carryover_future_years": 3201,
      // Verified zeros: no passive research credit; an individual assigns none; under the $5,000,000 limit.
      "form-3523.1.line.34_passive_activity_credit": 0,
      "form-3523.1.line.36_allowable_passive_credit": 0,
      "form-3523.1.line.40_total_credit_assigned": 0,
      "form-3523.1.line.41_credit_elected_refundable": 0,
    },
    renderedText: {
      "form-3523.0.header.name_on_return": "Ragan Stellmark",
      "form-3523.0.line.10_fixed_base_percentage": "3",
    },
  },
  "form-540": {
    engineFields: {
      // Exemptions. For line 7, line 8, line 9, and line 10: Multiply the number you enter in the
      "form-540.line.7_personal_exemption_count": 1,
      // Multiply the number you put in the line 7 box by $153. Enter this number into this field.
      "form-540.line.7_personal_exemption_amount": 153,
      // Line 11. Exemption amount: Add line 7 through line 10. Transfer this amount to line 32. Wh
      "form-540.line.11_total_exemption_amount": 153,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 207341,
      // Line 14. California adjustments – subtractions. Enter the amount from Schedule CA (540), P
      "form-540.line.14_ca_adjustments_subtractions": 20950,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 186391,
      // Line 16. California adjustments – additions. Enter the amount from Schedule CA (540), Part
      "form-540.line.16_ca_adjustments_additions": 15225,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 201616,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 195910,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 14658,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 153,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 14505,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 14505,
      // Line 43. Enter credit amount
      "form-540.line.43_credit_amount": 14505,
      // Line 47. Add line 40 through line 46. These are your total credits.
      "form-540.line.47_total_credits": 14505,
      // Verified zero: the research credit takes all of line 35.
      "form-540.line.48_tax_after_credits": 0,
    },
    renderedText: {
      "form-540.line.43_credit_name": "Research",
      "form-540.line.43_credit_code": "183",
    },
  },
};

export function raganExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
