/*
 * mayam — LOCKED expected values, drafted from the engine's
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
  "schedule-b": {
    engineFields: {
      // Line 1 — Amount (row 1)
      "schedule-b.0.line.1_amount_1": 1800,
      // Line 2 — Add the amounts on line 1
      "schedule-b.0.line.2_total_interest": 1800,
      // Line 4 — Subtract line 3 from line 2. Enter the result here and on Form 1040 or 1040-SR, l
      "schedule-b.0.line.4_taxable_interest": 1800,
    },
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 46000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 46000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 46000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 46000,
      // Line 18 — Office expense
      "schedule-c.0.line.18": 2500,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 7000,
      // Line 24a — Travel and meals: Travel
      "schedule-c.0.line.24a": 3000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 2000,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 1500,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 16000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 30000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 30000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 30000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 30000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 27705,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 27705,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 27705,
      // Line 8a — Total social security wages and tips (total of boxes 3 and 7 on Form(s) W-2) and
      "schedule-se.0.line.8a": 21000,
      // Line 8d — Add lines 8a, 8b, and 8c
      "schedule-se.0.line.8d": 21000,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 155100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 3435,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 803,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 4238,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 2119,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 30000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 30000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 2119,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 2119,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 27881,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 27881,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 27881,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 5576,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 5576,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 34931,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 34931,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 6986,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 5576,
    },
  },
  "form-6251": {
    engineFields: {
      // Line 1a — Subtract Schedule 1-A (Form 1040), line 37, from Form 1040, 1040-SR, or 1040-NR,
      "form-6251.0.line.1a_deductions_less_schedule_1a": 21326,
      // Line 1b — Subtract line 1a from Form 1040, 1040-SR, or 1040-NR, line 11b (if less than zer
      "form-6251.0.line.1b_taxable_income_start": 29355,
      // Line 2a — If filing Schedule A (Form 1040), enter the taxes from Schedule A, line 7; other
      "form-6251.0.line.2a_taxes_or_standard_deduction": 15750,
      // Line 2i — Exercise of incentive stock options (excess of AMT income over regular tax incom
      "form-6251.0.line.2i_incentive_stock_options": 120000,
      // Line 4 — Alternative minimum taxable income. Combine lines 1b through 3
      "form-6251.0.line.4_alternative_minimum_taxable_income": 165105,
      // Line 5 — Exemption
      "form-6251.0.line.5_exemption": 88100,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-6251.0.line.6_amti_less_exemption": 77005,
      // Line 7 — Tax on line 6: complete Part III and enter line 40 if you have capital gain distr
      "form-6251.0.line.7_tax_on_line_6": 20021,
      // Line 9 — Tentative minimum tax. Subtract line 8 from line 7
      "form-6251.0.line.9_tentative_minimum_tax": 20021,
      // Line 10 — Add Form 1040 or 1040-SR, line 16 (minus any tax from Form 4972), and Schedule 2
      "form-6251.0.line.10_regular_tax_less_credits": 3287,
      // Line 11 — AMT. Subtract line 10 from line 9. If zero or less, enter -0-
      "form-6251.0.line.11_amt": 16734,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 2 — Alternative minimum tax. Attach Form 6251
      "schedule-2.0.line.2_alternative_minimum_tax": 16734,
      // Line 3 — Add lines 1z and 2. Enter here and on Form 1040, 1040-SR, or 1040-NR, line 17
      "schedule-2.0.line.3_total_lines_1z_and_2": 16734,
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 4238,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 4238,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 21000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 21000,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 1800,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 30000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 52800,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 2119,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 50681,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 50681,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 5576,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 21326,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 29355,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 3287,
      // Line 17 — Amount from Schedule 2, line 3
      "form-1040.line.17": 16734,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 20021,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 20021,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 4238,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 24259,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 1500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 1500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 1500,
      // Line 37 — Amount you owe
      "form-1040.line.37": 22759,
    },
  },
  "schedule-ca-540nr": {
    engineFields: {
      // Line 6 . The number of days I spent in California for any purpose was. Yourself: Enter the
      "schedule-ca-540nr.0.part1.6_days_in_ca_yourself": 212,
      // Part Two. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca-540nr.0.line.1a_federal": 21000,
      // Line 1a. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.0.line.1a_total_ca_law": 21000,
      // Line 1a. Column E. California Amounts (income earned or received as a California resident
      "schedule-ca-540nr.0.line.1a_ca_amounts": 21000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca-540nr.0.line.1z_federal": 21000,
      // Line 1z. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.0.line.1z_total_ca_law": 21000,
      // Line 1z. Column E. California Amounts.
      "schedule-ca-540nr.0.line.1z_ca_amounts": 21000,
      // Line 2b. Column A. Federal Amounts.
      "schedule-ca-540nr.0.line.2b_federal": 1800,
      // Line 2b. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.0.line.2b_total_ca_law": 1800,
      // Line 2b. Column E. California Amounts.
      "schedule-ca-540nr.0.line.2b_ca_amounts": 1050,
      // Section B. Additional Income. Line 3. Business income or (loss). Column A. Federal Amounts
      "schedule-ca-540nr.1.line.b3_federal": 30000,
      // Line 3. Column D. Total Amounts Using California Law As If You Were a California Resident.
      "schedule-ca-540nr.1.line.b3_total_ca_law": 30000,
      // Line 3. Column E. California Amounts.
      "schedule-ca-540nr.1.line.b3_ca_amounts": 17500,
      // Line 10 . Total. Add Section A, line 1z through line 7a, and Section B, line 1 through lin
      "schedule-ca-540nr.2.line.b10_federal": 52800,
      // Line 10 . Column D. Total Amounts Using California Law As If You Were a California Residen
      "schedule-ca-540nr.2.line.b10_total_ca_law": 52800,
      // Line 10 . Column E. California Amounts.
      "schedule-ca-540nr.2.line.b10_ca_amounts": 39550,
      // Line 15 . Deductible part of self-employment tax. See instructions. Column A. Federal Amou
      "schedule-ca-540nr.2.line.c15_federal": 2119,
      // Line 15 . Column D. Total Amounts Using California Law As If You Were a California Residen
      "schedule-ca-540nr.2.line.c15_total_ca_law": 2119,
      // Line 15 . Column E. California Amounts.
      "schedule-ca-540nr.2.line.c15_ca_amounts": 1236,
      // Line 26. Add line 11 through line 23 and line 25 in each column, A through E. Column A. Fe
      "schedule-ca-540nr.3.line.c26_federal": 2119,
      // Line 26. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.3.line.c26_total_ca_law": 2119,
      // Line 26. Column E. California Amounts.
      "schedule-ca-540nr.3.line.c26_ca_amounts": 1236,
      // Line 27. Total. Subtract line 26 from line 10 in each column, A through E. See instruction
      "schedule-ca-540nr.3.line.c27_federal": 50681,
      // Line 27. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.3.line.c27_total_ca_law": 50681,
      // Line 27. Column E. California Amounts.
      "schedule-ca-540nr.3.line.c27_ca_amounts": 38314,
      // Line 30 . Enter the larger of the amount on line 29 or your standard deduction shown below
      "schedule-ca-540nr.4.part3.30_itemized_or_standard_deduction": 5706,
      // Part Four. California Taxable Income. Line 1 . California Adjusted Gross Income (A G I). E
      "schedule-ca-540nr.4.part4.1_california_agi": 38314,
      // Line 2 . Enter your deductions from line 30 .
      "schedule-ca-540nr.4.part4.2_deductions_from_line_30": 5706,
      // Line 4 . California Itemized/Standard Deductions. Multiply line 2 by the percentage on lin
      "schedule-ca-540nr.4.part4.4_california_deductions_prorated": 4314,
      // Line 5 . California Taxable Income. Subtract line 4 from line 1 . Transfer this amount to
      "schedule-ca-540nr.4.part4.5_california_taxable_income": 34000,
    },
  },
  "form-540nr": {
    engineFields: {
      // Exemptions. Line 7. Personal: If you checked box 1, 3, or 4 above, enter 1 in the box. If
      "form-540nr.0.line.7_personal_exemption_count": 1,
      // Multiply the number you put in the line 7 box by $153. Enter this number into this field.
      "form-540nr.0.line.7_personal_exemption_amount": 153,
      // Line 11. Exemption amount: Add line 7 through line 10.
      "form-540nr.1.line.11_total_exemption_amount": 153,
      // Total Taxable Income. Line 12. Total California wages from your federal Form or Forms W-2,
      "form-540nr.1.line.12_state_wages": 21000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040, 1040-S R, or
      "form-540nr.1.line.13_federal_agi": 50681,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540nr.1.line.15_agi_before_additions": 50681,
      // Line 17. Adjusted gross income from all sources. Combine line 15 and line 16.
      "form-540nr.1.line.17_agi_all_sources": 50681,
      // Line 18. Enter the larger of: Your California itemized deductions from Schedule CA (540 N
      "form-540nr.1.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your total taxable income. If less than ze
      "form-540nr.1.line.19_total_taxable_income": 44975,
      // Line 31. Tax amount.
      "form-540nr.1.line.31_tax_amount": 1235,
      // Line 32. California adjusted gross income from Schedule CA (540 N R), Part 4, line 1.
      "form-540nr.1.line.32_ca_agi": 38314,
      // Line 35. California Taxable Income from Schedule CA (540 N R), Part 4, line 5.
      "form-540nr.1.line.35_ca_taxable_income": 34000,
      // Line 37. California Tax Before Exemption Credits. Multiply line 35 by line 36.
      "form-540nr.1.line.37_ca_tax_before_exemption_credits": 935,
      // Line 39. California Prorated Exemption Credits. Multiply line 11 by line 38. If the amount
      "form-540nr.1.line.39_ca_prorated_exemption_credits": 116,
      // Line 40. California Regular Tax Before Credits. Subtract line 39 from line 37. If less tha
      "form-540nr.1.line.40_ca_regular_tax_before_credits": 819,
      // Line 42. Add line 40 and line 41.
      "form-540nr.1.line.42_tax_before_special_credits": 819,
      // Line 55. Credit amount. See instructions.
      "form-540nr.1.line.55_credit_amount": 246,
      // Line 61. Nonrefundable Renter’s Credit. See instructions.
      "form-540nr.2.line.61_renters_credit": 35,
      // Line 62. Add line 50 and line 55 through line 61. These are your total credits.
      "form-540nr.2.line.62_total_credits": 281,
      // Line 63. Subtract line 62 from line 42. If less than zero, enter 0.
      "form-540nr.2.line.63_tax_after_credits": 538,
      // Other Taxes. Line 71. Alternative Minimum Tax. Attach Schedule P (540 N R).
      "form-540nr.2.line.71_alternative_minimum_tax": 3280,
      // Line 74. Add line 63, line 71, line 72, and line 73. This is your total tax.
      "form-540nr.2.line.74_total_tax": 3818,
      // Payments. Line 81. California income tax withheld. See instructions.
      "form-540nr.2.line.81_ca_income_tax_withheld": 420,
      // Line 88. Add line 81 through line 87. These are your total payments. See instructions.
      "form-540nr.2.line.88_total_payments": 420,
      // Overpaid Tax or Tax Due. Line 92. Payments after Individual Shared Responsibility Penalty.
      "form-540nr.2.line.92_payments_after_isr_penalty": 420,
      // Line 104. Tax due. If line 92 is less than line 74, subtract line 92 from line 74.
      "form-540nr.3.line.104_tax_due": 3398,
      // Amount You Owe. Line 121. AMOUNT YOU OWE. Add line 93, line 104, and line 120. See instruc
      "form-540nr.4.line.121_amount_you_owe": 3398,
      // Line 124. Total amount due. See instructions. Enclose, but do not staple, any payment.
      "form-540nr.4.line.124_total_amount_due": 3398,
    },
  },
  "schedule-p-540nr": {
    engineFields: {
      // Part 1, Line 1. If you itemized deductions, go to line 2. If you did not itemize deduction
      "schedule-p-540nr.0.line.1_standard_deduction": 5706,
      // Line 8. Post-1986 depreciation. See instructions.
      "schedule-p-540nr.0.line.8_post_1986_depreciation": 1800,
      // Line 9. Adjusted gain or loss. See instructions.
      "schedule-p-540nr.0.line.9_adjusted_gain_loss": -900,
      // Line 10. Incentive stock options (I S Os) and California qualified stock options (C Q S Os
      "schedule-p-540nr.0.line.10_iso_cqso": 120000,
      // Line 11. Passive activities adjustment. See instructions.
      "schedule-p-540nr.0.line.11_passive_activities_adjustment": 2500,
      // Line 12. Beneficiaries of estates and trusts. Enter the amount from Schedule K-1 (541), li
      "schedule-p-540nr.0.line.12_estate_trust_beneficiaries": 1400,
      // Line 13a. Circulation expenditures.
      "schedule-p-540nr.0.line.13a_circulation_expenditures": 300,
      // Line 13b. Depletion.
      "schedule-p-540nr.0.line.13b_depletion": 1100,
      // Line 13c. Installment sales.
      "schedule-p-540nr.0.line.13c_installment_sales": 2000,
      // Line 13d. Intangible drilling costs.
      "schedule-p-540nr.0.line.13d_intangible_drilling_costs": 1600,
      // Line 13e. Long-term contracts.
      "schedule-p-540nr.0.line.13e_long_term_contracts": -500,
      // Line 13f. Loss limitations.
      "schedule-p-540nr.0.line.13f_loss_limitations": 700,
      // Line 13g. Mining costs.
      "schedule-p-540nr.0.line.13g_mining_costs": 450,
      // Line 13h. Patron's adjustment.
      "schedule-p-540nr.0.line.13h_patrons_adjustment": 250,
      // Line 13i. Pollution control facilities.
      "schedule-p-540nr.0.line.13i_pollution_control_facilities": 350,
      // Line 13j. Research and experimental costs.
      "schedule-p-540nr.0.line.13j_research_experimental": 800,
      // Line 13k. Tax shelter farm activities.
      "schedule-p-540nr.0.line.13k_tax_shelter_farm_activities": 600,
      // Line 13l. Related adjustments.
      "schedule-p-540nr.0.line.13l_related_adjustments": -400,
      // Line 13. Add amounts on line a through line l, and enter total here.
      "schedule-p-540nr.0.line.13_other_adjustments_total": 7250,
      // Line 14. Total Adjustments and Preferences. Combine line 1 through line 13.
      "schedule-p-540nr.0.line.14_total_adjustments_preferences": 137756,
      // Line 15. Enter taxable income from Form 540N R, line 19. See instructions.
      "schedule-p-540nr.0.line.15_taxable_income": 44975,
      // Line 17. A M T I exclusion. See instructions.
      "schedule-p-540nr.0.line.17_amti_exclusion": 27881,
      // Line 19. Combine line 14 through line 18.
      "schedule-p-540nr.0.line.19_combine_lines_14_through_18": 154850,
      // Line 21. Alternative Minimum Taxable Income. Subtract line 20 from line 19 (if married/R D
      "schedule-p-540nr.0.line.21_alternative_minimum_taxable_income": 154850,
      // Part II, Line 22. Exemption Amount. (If this schedule is for certain children under age 24
      "schedule-p-540nr.1.line.22_exemption_amount": 92749,
      // Line 23. Subtract line 22 from Part I, line 21. If zero or less, enter 0. See instructions
      "schedule-p-540nr.1.line.23_amti_less_exemption": 62101,
      // Line 24. Total Tentative Minimum Tax (T M T). Multiply line 23 by 7% (.07).
      "schedule-p-540nr.1.line.24_total_tentative_minimum_tax": 4347,
      // Line 25. California adjusted gross income (A G I) from Schedule C A (540N R), Part IV, lin
      "schedule-p-540nr.1.line.25_california_agi": 38314,
      // Line 27. Alternative Minimum Tax Income (A M T I) exclusion. See instructions.
      "schedule-p-540nr.1.line.27_amti_exclusion": 16264,
      // Line 28. Combine line 25 through line 27.
      "schedule-p-540nr.1.line.28_combine_lines_25_through_27": 22050,
      // Line 29j. Intangible drilling costs.
      "schedule-p-540nr.1.line.29j_intangible_drilling_costs": 600,
      // Line 29b — Post-1986 depreciation
      "schedule-p-540nr.1.line.29b_post_1986_depreciation": 1200,
      // Line 29k. Long-term contracts.
      "schedule-p-540nr.1.line.29k_long_term_contracts": -500,
      // Line 29c. Adjusted gain or loss.
      "schedule-p-540nr.1.line.29c_adjusted_gain_loss": -900,
      // Line 29l. Loss limitations.
      "schedule-p-540nr.1.line.29l_loss_limitations": 700,
      // Line 29d. Incentive stock options and C Q S O s.
      "schedule-p-540nr.1.line.29d_iso_cqso": 120000,
      // Line 29m. Mining costs.
      "schedule-p-540nr.1.line.29m_mining_costs": 150,
      // Line 29e. Passive activities.
      "schedule-p-540nr.1.line.29e_passive_activities": 1000,
      // Line 29n. Patron's adjustment.
      "schedule-p-540nr.1.line.29n_patrons_adjustment": 250,
      // Line 29f. Beneficiaries of estates & trusts.
      "schedule-p-540nr.1.line.29f_estate_trust_beneficiaries": 1400,
      // Line 29o. Pollution control facilities.
      "schedule-p-540nr.1.line.29o_pollution_control_facilities": 350,
      // Line 29g. Circulation expenditures.
      "schedule-p-540nr.1.line.29g_circulation_expenditures": 300,
      // Line 29p. Research and experimental costs.
      "schedule-p-540nr.1.line.29p_research_experimental": 800,
      // Line 29h. Depletion.
      "schedule-p-540nr.1.line.29h_depletion": 400,
      // Line 29q. Tax shelter farm activities.
      "schedule-p-540nr.1.line.29q_tax_shelter_farm_activities": 600,
      // Line 29i. Installment sales.
      "schedule-p-540nr.1.line.29i_installment_sales": 2000,
      // Line 29r. Related adjustments.
      "schedule-p-540nr.1.line.29r_related_adjustments": -400,
      // Line 29. Add amounts on line a through line r, and enter total here.
      "schedule-p-540nr.1.line.29_adjustments_preferences_total": 127950,
      // Line 30. Combine line 28 and line 29.
      "schedule-p-540nr.1.line.30_combine_lines_28_and_29": 150000,
      // Line 32. California A M T A G I. Subtract line 31 from line 30. If you did not itemize ded
      "schedule-p-540nr.1.line.32_california_amt_agi": 150000,
      // Line 40. California A M T I. Subtract line 39 from line 32.
      "schedule-p-540nr.1.line.40_california_amti": 150000,
      // Line 41. Total T M T. Enter the amount from line 24.
      "schedule-p-540nr.1.line.41_total_tmt": 4347,
      // Line 43. California T M T. Multiply line 40 by line 42.
      "schedule-p-540nr.1.line.43_california_tmt": 4215,
      // Line 44. Regular Tax. Enter the amount from Form 540N R, line 37.
      "schedule-p-540nr.1.line.44_regular_tax": 935,
      // Line 45. Alternative Minimum Tax. Subtract line 44 from line 43. If zero or less, enter 0
      "schedule-p-540nr.1.line.45_alternative_minimum_tax": 3280,
      // Part III, Line 1. Enter the amount from Form 540NR, line 42.
      "schedule-p-540nr.2.part3.1_tax_from_form_540nr_line_42": 819,
      // Line 2. Enter the tentative minimum tax from Side 2, Part II, line 43.
      "schedule-p-540nr.2.part3.2_tentative_minimum_tax": 4215,
      // Line 3. 819 − 4,215, not below 0 (hand-added zero)
      "schedule-p-540nr.2.part3.3_excess_tax_offset_by_credits_col_c": 0,
      // Section B, Line 11. If Part III, line 3 is zero, enter the amount from line 1. If line 3 i
      "schedule-p-540nr.2.part3.11_tax_balance_col_c": 819,
      // Section B1, Line 12. Code: 170 Credit for joint custody head of household Credit from Form
      "schedule-p-540nr.2.part3.12_joint_custody_hoh_credit_from_540nr": 325,
      // Line 12. (a) Credit amount.
      "schedule-p-540nr.2.part3.12_joint_custody_hoh_credit_amount_col_a": 246,
      // Line 12. (b) Credit used this year.
      "schedule-p-540nr.2.part3.12_joint_custody_hoh_credit_used_col_b": 246,
      // Line 12. (c) Tax balance that may be offset by credits.
      "schedule-p-540nr.2.part3.12_joint_custody_hoh_tax_balance_col_c": 573,
      // Line 15. Nonrefundable renter's credit, (a) Credit amount.
      "schedule-p-540nr.2.part3.15_renters_credit_amount_col_a": 35,
      // Line 15. Nonrefundable renter's credit, (b) Credit used this year.
      "schedule-p-540nr.2.part3.15_renters_credit_used_col_b": 35,
      // Line 15. Nonrefundable renter's credit, (c) Tax balance that may be offset by credits.
      "schedule-p-540nr.2.part3.15_renters_tax_balance_col_c": 538,
      // Section C, Line 22. Enter your alternative minimum tax from Side 2, Part II, line 45, (c)
      "schedule-p-540nr.2.part3.22_alternative_minimum_tax_col_c": 3280,
      // Line 25. Adjusted A M T. Enter the balance from line 24, column (c) here and on Form 540NR
      "schedule-p-540nr.2.part3.25_adjusted_amt_col_c": 3280,
    },
    renderedText: {
      // Line 42. California AMT rate: line 41 / Part I line 21 = 4,347 / 154,850 = .028072
      "schedule-p-540nr.1.line.42_california_amt_rate": "0.0281",
      // Line 12. Credit percentage: Form 540NR line 38, 34,000 / 44,975 = .75597
      "schedule-p-540nr.2.part3.12_joint_custody_hoh_credit_percentage": "0.7560",
    },
  },
};

export function mayamExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
