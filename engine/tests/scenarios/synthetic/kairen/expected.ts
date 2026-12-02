/*
 * kairen — LOCKED expected values, drafted from the engine's
 * output on 2026-12-02 (scripts/draftExpected.ts).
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
      "schedule-c.0.line.1": 14000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 14000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 14000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 14000,
      // Line 8 — Advertising
      "schedule-c.0.line.8": 600,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 1500,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 1000,
      // Line 17 — Legal and professional services
      "schedule-c.0.line.17": 900,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 4000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 10000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 10000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 10000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 10000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 9235,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 9235,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 9235,
      // Line 8a — Total social security wages and tips (total of boxes 3 and 7 on Form(s) W-2) and
      "schedule-se.0.line.8a": 47000,
      // Line 8d — Add lines 8a, 8b, and 8c
      "schedule-se.0.line.8d": 47000,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 129100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 1145,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 268,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 1413,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 707,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 10000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 10000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 707,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 707,
    },
  },
  "schedule-1-a": {
    engineFields: {
      // Line 1 — Enter the amount from Form 1040, 1040-SR, or 1040-NR, line 11b
      "schedule-1-a.0.line.1_agi_form_1040": 56293,
      // Line 3 — Add lines 1 and 2e
      "schedule-1-a.0.line.3_modified_agi": 56293,
      // Line 31 — Enter the amount from line 3
      "schedule-1-a.1.line.31_magi_from_line_3": 56293,
      // Line 32 — Enter $75,000 ($150,000 if married filing jointly)
      "schedule-1-a.1.line.32_senior_threshold": 75000,
      // Line 33 — Subtract line 32 from line 31. If zero or less, enter $6,000 on line 35
      "schedule-1-a.1.line.33_magi_over_threshold": -18707,
      // Line 35 — Subtract line 34 from $6,000. If zero or less, enter -0-
      "schedule-1-a.1.line.35_senior_amount_per_person": 6000,
      // Line 36a — If you have a valid social security number and were born before January 2, 1961
      "schedule-1-a.1.line.36a_senior_deduction_you": 6000,
      // Line 37 — Enhanced deduction for seniors. Add lines 36a and 36b
      "schedule-1-a.1.line.37_enhanced_senior_deduction": 6000,
      // Line 38 — Add lines 13, 21, 30, and 37
      "schedule-1-a.1.line.38_total_additional_deductions": 6000,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 1413,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 1413,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 9293,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 9293,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 9293,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 1859,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 1859,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 32543,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 32543,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 6509,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 1859,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 47000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 47000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 10000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 57000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 707,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 56293,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 56293,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 17750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 1859,
      // Line 13b — Additional deductions from Schedule 1-A, line 38
      "form-1040.line.13b": 6000,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 25609,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 30684,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 3443,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 3443,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 3443,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 1413,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 4856,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 3900,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 3900,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 3900,
      // Line 37 — Amount you owe
      "form-1040.line.37": 956,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 47000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 47000,
      // Line 3 . Business income or (loss). See instructions. Column A. Federal Amounts.
      "schedule-ca.0.line.b3_federal": 10000,
      // Line 9 b2. Net operating loss deduction from form FTB 3805V. Column B. Subtractions.
      "schedule-ca.2.line.b9b2_subtractions": 3000,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 57000,
      // Line 10. Column B. Subtractions.
      "schedule-ca.2.line.b10_subtractions": 3000,
      // Line 15. Deductible part of self-employment tax. See instructions. Column A. Federal Amoun
      "schedule-ca.2.line.c15_federal": 707,
      // Line 26. Add line 11 through line 23 and line 25 in columns A, B, and C. See instructions.
      "schedule-ca.3.line.c26_federal": 707,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 56293,
      // Line 27. Column B. Subtractions.
      "schedule-ca.3.line.c27_subtractions": 3000,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 5706,
    },
  },
  "form-3805v": {
    engineFields: {
      // Part I, Section A, Line 1. Adjusted gross income from 2025 Form 540, line 17. If negative,
      "form-3805v.0.part1.1_adjusted_gross_income": 53293,
      // Line 2. Itemized deductions or standard deduction from 2025 Form 540, line 18.
      "form-3805v.0.part1.2_itemized_or_standard_deduction": 5706,
      // Part II, Line 1. Taxable income. See instructions.
      "form-3805v.2.part2.1_taxable_income": 47587,
      // Line 4. N O L carryover included in line 1.
      "form-3805v.2.part2.4_nol_carryover": 3000,
      // Line 6. M T I. Combine line 1 through line 5. If line 6 is zero or less, enter 0.
      "form-3805v.2.part2.6_modified_taxable_income": 50587,
      // Part III, Line 1. MT I from Part II, line 6. If your net business income is $1,000,000 or
      "form-3805v.2.part3.1_mti_available_balance_col_g": 50587,
      // Line 2. (d) Initial loss (1).
      "form-3805v.2.part3.2_row1_col_d": 9000,
      // Line 2. (e) Carryover from 2024 (1).
      "form-3805v.2.part3.2_row1_col_e": 3000,
      // Line 2. (f) Amount used in 2025 (1).
      "form-3805v.2.part3.2_row1_col_f": 3000,
      // Line 2. (g) Available balance (1).
      "form-3805v.2.part3.2_row1_col_g": 47587,
    },
  },
  "schedule-p": {
    engineFields: {
      // Part 1 . Line 1 . If you itemized deductions, go to line 2 . If you did not itemize deduct
      "schedule-p.0.line.1_standard_deduction": 5706,
      // Line 6 . Refund of personal property taxes and real property taxes. See instructions. Do n
      "schedule-p.0.line.6_property_tax_refund": 300,
      // Line 8 . Post-1986 depreciation. See instructions.
      "schedule-p.0.line.8_post_1986_depreciation": 4200,
      // Line 9 . Adjusted gain or loss. See instructions.
      "schedule-p.0.line.9_adjusted_gain_loss": -1500,
      // Line 11 . Passive activities adjustment. See instructions.
      "schedule-p.0.line.11_passive_activities_adjustment": 6800,
      // Line 12 . Beneficiaries of estates and trusts. Enter the amount from Schedule K-1 (541), l
      "schedule-p.0.line.12_estate_trust_beneficiaries": 140000,
      // Line 13 . Other adjustments and preferences. Enter the amount, if any, for each item, a th
      "schedule-p.0.line.13a_circulation_expenditures": 900,
      // Item G. Mining costs.
      "schedule-p.0.line.13g_mining_costs": 1600,
      // Item B. Depletion.
      "schedule-p.0.line.13b_depletion": 2400,
      // Item H. Patron’s adjustment.
      "schedule-p.0.line.13h_patrons_adjustment": -400,
      // Item C. Installment sales.
      "schedule-p.0.line.13c_installment_sales": -700,
      // Item I. Pollution control facilities.
      "schedule-p.0.line.13i_pollution_control_facilities": 500,
      // Item D. Intangible drilling costs.
      "schedule-p.0.line.13d_intangible_drilling_costs": 3100,
      // Item J. Research and experimental.
      "schedule-p.0.line.13j_research_experimental": 1300,
      // Item E. Long-term contracts.
      "schedule-p.0.line.13e_long_term_contracts": 1200,
      // Item K. Tax shelter farm activities.
      "schedule-p.0.line.13k_tax_shelter_farm_activities": 650,
      // Item F. Loss limitations.
      "schedule-p.0.line.13f_loss_limitations": 800,
      // Item L. Related adjustments.
      "schedule-p.0.line.13l_related_adjustments": -350,
      // Line 13 . Add amounts on line a through line l, and enter total here.
      "schedule-p.0.line.13_other_adjustments_total": 11000,
      // Line 14 . Total Adjustments and Preferences. Combine line 1 through line 13 .
      "schedule-p.0.line.14_total_adjustments_preferences": 165906,
      // Line 15 . Enter taxable income from Form 540, line 19 . See instructions.
      "schedule-p.0.line.15_taxable_income": 47587,
      // Line 16 . Net operating loss (N O L) deductions from Schedule CA (540), Part 1, Section B,
      "schedule-p.0.line.16_nol_deductions": 3000,
      // Line 19 . Combine line 14 through line 18 .
      "schedule-p.1.line.19_combine_lines_14_through_18": 216493,
      // Line 20 . Alternative minimum tax N O L deduction. See instructions.
      "schedule-p.1.line.20_amt_nol_deduction": 2000,
      // Line 21 . Alternative Minimum Taxable Income. Subtract line 20 from line 19 (if married/Re
      "schedule-p.1.line.21_alternative_minimum_taxable_income": 214493,
      // Part 2 . Line 22 . Exemption Amount. (If this schedule is for a certain child under age 24
      "schedule-p.1.line.22_exemption_amount": 92749,
      // Line 23 . Subtract line 22 from line 21 . If zero or less, enter 0 . See instructions.
      "schedule-p.1.line.23_amti_less_exemption": 121744,
      // Line 24 . Tentative Minimum Tax. Multiply line 23 by 7.0% (.07)
      "schedule-p.1.line.24_tentative_minimum_tax": 8522,
      // Line 25 . Regular tax before credits from Form 540, line 31 .
      "schedule-p.1.line.25_regular_tax_before_credits": 1391,
      // Line 26 . Alternative Minimum Tax. Subtract line 25 from line 24 . If zero or less, enter
      "schedule-p.1.line.26_alternative_minimum_tax": 7131,
      // Part 3 . Line 1 . Enter the amount from Form 540, line 35 .
      "schedule-p.1.part3.1_tax_from_form_540_line_35": 1085,
      // Line 2 . Enter the tentative minimum tax from Part 2, line 24 .
      "schedule-p.1.part3.2_tentative_minimum_tax": 8522,
      // Section B. Line 11 . If Part 3, line 3 is zero, enter the amount from line 1 . If line 3 i
      "schedule-p.2.part3.11_tax_balance_col_c": 1085,
      // Line 14 . Code: 163 . Credit for senior head of household. Column A. Credit amount.
      "schedule-p.2.part3.14_senior_hoh_credit_amount_col_a": 952,
      // Line 14 . Column B*. Credit used this year. *If the taxpayer is subject to the business cr
      "schedule-p.2.part3.14_senior_hoh_credit_used_col_b": 952,
      // Line 14 . Column C. Tax balance that may be offset by credits.
      "schedule-p.2.part3.14_senior_hoh_tax_balance_col_c": 133,
      // Line 15 . Nonrefundable renter’s credit. Column A. Credit amount.
      "schedule-p.2.part3.15_renters_credit_amount_col_a": 60,
      // Line 15 . Column B*. Credit used this year. *If the taxpayer is subject to the business cr
      "schedule-p.2.part3.15_renters_credit_used_col_b": 60,
      // Line 15 . Column C. Tax balance that may be offset by credits.
      "schedule-p.2.part3.15_renters_tax_balance_col_c": 73,
      // Line 16 . Column A. Credit amount.
      "schedule-p.3.part3.16_credit_amount_col_a": 1800,
      // Line 16 . Column B*. Credit used this year. *If the taxpayer is subject to the business cr
      "schedule-p.3.part3.16_credit_used_col_b": 73,
      // Line 16 . Column D. Credit carryover.
      "schedule-p.3.part3.16_credit_carryover_col_d": 1727,
      // Line 17 . Column A. Credit amount.
      "schedule-p.3.part3.17_credit_amount_col_a": 2400,
      // Line 17 . Column D. Credit carryover.
      "schedule-p.3.part3.17_credit_carryover_col_d": 2400,
      // Section C. Line 22 . Enter your alternative minimum tax from Side 2, Part 2, line 26 . Col
      "schedule-p.3.part3.22_alternative_minimum_tax_col_c": 7131,
      // Line 23 . Code: 180 . Solar energy credit carryover from Section B2, column (d). Column A.
      "schedule-p.3.part3.23_solar_energy_carryover_credit_amount_col_a": 2400,
      // Line 23 . Column B. Credit used this year.
      "schedule-p.3.part3.23_solar_energy_carryover_credit_used_col_b": 2400,
      // Line 23 . Column C. Tax balance that may be offset by credits.
      "schedule-p.3.part3.23_solar_energy_carryover_tax_balance_col_c": 4731,
      // Line 24 . Code: 181 . Commercial solar energy credit carryover from Section B2, column (d)
      "schedule-p.3.part3.24_commercial_solar_carryover_credit_amount_col_a": 1727,
      // Line 24 . Column B. Credit used this year.
      "schedule-p.3.part3.24_commercial_solar_carryover_credit_used_col_b": 1727,
      // Line 24 . Column C. Tax balance that may be offset by credits.
      "schedule-p.3.part3.24_commercial_solar_carryover_tax_balance_col_c": 3004,
      // Line 25 . Adjusted A M T. Enter the balance from line 24, column (c) here and on Form 540,
      "schedule-p.3.part3.25_adjusted_amt_col_c": 3004,
      // Part III line 3: line 35 ($1,085) is under TMT ($8,522) (verified zero, added by hand).
      "schedule-p.1.part3.3_excess_tax_offset_by_credits_col_c": 0,
      // Line 16 column (c) and line 17 columns (b) and (c): the tax is used up (verified zeros, added by hand).
      "schedule-p.3.part3.16_tax_balance_col_c": 0,
      "schedule-p.3.part3.17_credit_used_col_b": 0,
      "schedule-p.3.part3.17_tax_balance_col_c": 0,
      // Lines 23 and 24 column (d): Section C uses both carryovers (verified zeros, added by hand).
      "schedule-p.3.part3.23_solar_energy_carryover_credit_carryover_col_d": 0,
      "schedule-p.3.part3.24_commercial_solar_carryover_credit_carryover_col_d": 0,
    },
    renderedText: {
      "schedule-p.3.part3.16_credit_code": "181",
      "schedule-p.3.part3.16_credit_name": "Commercial Solar Energy",
      "schedule-p.3.part3.17_credit_code": "180",
      "schedule-p.3.part3.17_credit_name": "Solar Energy",
    },
    renderedBlank: [
      // Line 4: she does not itemize (line 1 sends her to line 6).
      "schedule-p.0.line.4_home_mortgage_interest",
      // Line 17: receipts of $1,214,000 with her partnership share; not a qualified taxpayer.
      "schedule-p.0.line.17_amti_exclusion",
      // Lines 18 and 19: no third or fourth Section B2 credit.
      "schedule-p.3.part3.18_credit_amount_col_a",
      "schedule-p.3.part3.19_credit_amount_col_a",
      // Lines 12 and 13: no joint custody or dependent parent credit.
      "schedule-p.2.part3.12_joint_custody_hoh_credit_amount_col_a",
      "schedule-p.2.part3.13_dependent_parent_credit_amount_col_a",
    ],
  },
  "form-3540": {
    engineFields: {
      // Line 1a. (c) Credit carryover available from prior years.
      "form-3540.0.line.1a_carryover_from_prior_years_col_c": 1800,
      // Line 1b. (c) Credit carryover available from prior years.
      "form-3540.0.line.1b_carryover_from_prior_years_col_c": 2400,
      // Line 1a. (d) Credit carryover used this year.
      "form-3540.0.line.1a_carryover_used_this_year_col_d": 1800,
      // Line 1b. (d) Credit carryover used this year.
      "form-3540.0.line.1b_carryover_used_this_year_col_d": 2400,
      // Column (g): Section B2 and Section C use both carryovers (verified zeros, added by hand).
      "form-3540.0.line.1a_carryover_to_future_years_col_g": 0,
      "form-3540.0.line.1b_carryover_to_future_years_col_g": 0,
    },
  },
  "form-540": {
    engineFields: {
      // Exemptions. For line 7, line 8, line 9, and line 10: Multiply the number you enter in the
      "form-540.line.7_personal_exemption_count": 1,
      // Multiply the number you put in the line 7 box by $153. Enter this number into this field.
      "form-540.line.7_personal_exemption_amount": 153,
      // Line 9. Senior: If you (or your spouse / R D P) are 65 or older, enter 1; if both are 65 o
      "form-540.line.9_senior_exemption_count": 1,
      // Multiply the number you put in the line 9 box by $153. Enter this number into this field.
      "form-540.line.9_senior_exemption_amount": 153,
      // Line 11. Exemption amount: Add line 7 through line 10. Transfer this amount to line 32. Wh
      "form-540.line.11_total_exemption_amount": 306,
      // Taxable Income. Line 12. State wages from your federal Form or Forms W-2, box 16 .
      "form-540.line.12_state_wages": 47000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 56293,
      // Line 14. California adjustments – subtractions. Enter the amount from Schedule CA (540), P
      "form-540.line.14_ca_adjustments_subtractions": 3000,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 53293,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 53293,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 47587,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 1391,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 306,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 1085,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 1085,
      // Line 43. Enter credit amount
      "form-540.line.43_credit_amount": 952,
      // Line 44. Enter credit amount
      "form-540.line.44_credit_amount": 73,
      // Line 46. Nonrefundable Renter’s Credit. See instructions.
      "form-540.line.46_renters_credit": 60,
      // Line 47. Add line 40 through line 46. These are your total credits.
      "form-540.line.47_total_credits": 1085,
      // Other Taxes. Line 61. Alternative Minimum Tax. Attach Schedule P (540).
      "form-540.line.61_alternative_minimum_tax": 3004,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 3004,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 1350,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 1350,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 1350,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 1350,
      // Line 100. Tax due. If line 95 is less than line 64, subtract line 95 from line 64.
      "form-540.line.100_tax_due": 1654,
      // Amount You Owe. Line 111. Amount You Owe. If you do not have an amount on line 99, add lin
      "form-540.line.111_amount_you_owe": 1654,
      // Line 114. Total amount due. See instructions. Enclose, but do not staple, any payment.
      "form-540.line.114_total_amount_due": 1654,
      // Line 48: the credits use all of line 35 (verified zero, added by hand).
      "form-540.line.48_tax_after_credits": 0,
    },
    renderedText: {
      "form-540.line.43_credit_name": "Senior HOH",
      "form-540.line.43_credit_code": "163",
      "form-540.line.44_credit_name": "Commercial Solar Energy",
      "form-540.line.44_credit_code": "181",
    },
  },
};

export function kairenExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
