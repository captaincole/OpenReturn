/*
 * paedrig — LOCKED expected values, drafted from the engine's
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
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 500000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 500000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 500000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 500000,
      // Line 18 — Office expense
      "schedule-c.0.line.18": 5000,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 48000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 26000,
      // Line 24a — Travel and meals: Travel
      "schedule-c.0.line.24a": 14000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 12000,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 9000,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 230000,
      // Line 17 — Legal and professional services
      "schedule-c.0.line.17": 6000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 350000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 150000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 150000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 150000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 150000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 138525,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 138525,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 138525,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 17177,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 4017,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 21194,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 10597,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 150000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 150000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 10597,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 10597,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 21194,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 21194,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 139403,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 139403,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 139403,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 27881,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 27881,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 123653,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 123653,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 24731,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 24731,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 150000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 150000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 10597,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 139403,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 139403,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 24731,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 40481,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 98922,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 16678,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 16678,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 16678,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 21194,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 37872,
      // Line 37 — Amount you owe
      "form-1040.line.37": 37872,
    },
  },
  "schedule-r-ca": {
    engineFields: {
      // Line 17. Business income (loss) for this trade or business subject to apportionment. Combi
      "schedule-r-ca.0.line.17_business_income_for_apportionment": 150000,
      // Line 18b. Business income (loss) apportioned to California. Multiply line 17 by line 18a.
      "schedule-r-ca.0.line.18b_business_income_apportioned_ca": 52800,
      // Part A. Line 1. Sales: Gross receipts, less returns, and allowances. Column a. Total withi
      "schedule-r-ca.2.r1.part_a_1_sales_gross_receipts_col_a": 60000,
      // Part A. Line 1. Sales: Gross receipts, less returns, and allowances. Section a 1. Shipped
      "schedule-r-ca.2.r1.part_a_1a_i_shipped_from_outside_ca_col_b": 14000,
      // Part A. Line 1. Sales: Gross receipts, less returns, and allowances. Section a 2. Shipped
      "schedule-r-ca.2.r1.part_a_1a_ii_shipped_from_within_ca_col_b": 6000,
      // Part A. Line 1b. Sales shipped from California to: Section b 1. The United States Governme
      "schedule-r-ca.2.r1.part_a_1b_i_us_government_col_b": 3000,
      // Part A. Line 1b. Sales shipped from California to: Section b 2. Purchasers in a state wher
      "schedule-r-ca.2.r1.part_a_1b_ii_purchasers_not_taxable_state_col_b": 2000,
      // Part A. Line 1c. Total other gross receipts. Column a. Total within and outside California
      "schedule-r-ca.2.r1.part_a_1c_total_other_gross_receipts_col_a": 440000,
      // Part A. Line 1c. Total other gross receipts. Section c 1. Sales from services. Column b. T
      "schedule-r-ca.2.r1.part_a_1c_i_sales_from_services_col_b": 120000,
      // Part A. Line 1c. Total other gross receipts. Section c 2. Sales or other income from intan
      "schedule-r-ca.2.r1.part_a_1c_ii_income_from_intangibles_col_b": 18000,
      // Part A. Line 1c. Total other gross receipts. Section c 3. Sales from rental, leasing or li
      "schedule-r-ca.2.r1.part_a_1c_iii_rental_leasing_licensing_col_b": 9000,
      // Part A. Line 1c. Total other gross receipts. Section c 4. Sales from other gross receipts.
      "schedule-r-ca.2.r1.part_a_1c_iv_other_gross_receipts_col_b": 4000,
      // Part A. Line 1. Total sales. Column a. Total within and outside California.
      "schedule-r-ca.2.r1.part_a_1_total_sales_col_a": 500000,
      // Part A. Line 1. Total sales. Column b. Total within California.
      "schedule-r-ca.2.r1.part_a_1_total_sales_col_b": 176000,
    },
    // Line 18a and Part A line 2: 176,000 ÷ 500,000 × 100 = 35.2000%.
    renderedText: {
      "schedule-r-ca.0.line.18a_apportionment_percentage_whole": "035",
      "schedule-r-ca.0.line.18a_apportionment_percentage_decimal": "2000",
      "schedule-r-ca.2.r1.part_a_2_apportionment_percentage_col_c_whole": "035",
      "schedule-r-ca.2.r1.part_a_2_apportionment_percentage_col_c_decimal": "2000",
      "schedule-r-ca.3.r2.7_method_change_explanation": "Drone rentals are now assigned by where",
      "schedule-r-ca.3.r2.7_method_change_explanation_continued":
        "the drone is used, not by where the client is billed.",
    },
    renderedChecked: [
      "schedule-r-ca.3.r2.3_us_government_sales_included",
      "schedule-r-ca.3.r2.5b_approximation_method_changed",
      "schedule-r-ca.3.r2.7_apportionment_method_changed",
    ],
    renderedBlank: [
      "schedule-r-ca.0.line.1a_net_income_after_state_adjustments",
      "schedule-r-ca.2.r1.part_a_1a_sales_to_ca_purchasers_col_b",
      "schedule-r-ca.2.r1.part_b_5_apportionment_percentage_col_c_whole",
    ],
  },
  "schedule-ca-540nr": {
    engineFields: {
      // Line 6 . The number of days I spent in California for any purpose was. Yourself: Enter the
      "schedule-ca-540nr.0.part1.6_days_in_ca_yourself": 64,
      // Section B. Additional Income. Line 3. Business income or (loss). Column A. Federal Amounts
      "schedule-ca-540nr.1.line.b3_federal": 150000,
      // Line 3. Column D. Total Amounts Using California Law As If You Were a California Resident.
      "schedule-ca-540nr.1.line.b3_total_ca_law": 150000,
      // Line 3. Column E. California Amounts.
      "schedule-ca-540nr.1.line.b3_ca_amounts": 52800,
      // Line 10 . Total. Add Section A, line 1z through line 7a, and Section B, line 1 through lin
      "schedule-ca-540nr.2.line.b10_federal": 150000,
      // Line 10 . Column D. Total Amounts Using California Law As If You Were a California Residen
      "schedule-ca-540nr.2.line.b10_total_ca_law": 150000,
      // Line 10 . Column E. California Amounts.
      "schedule-ca-540nr.2.line.b10_ca_amounts": 52800,
      // Line 15 . Deductible part of self-employment tax. See instructions. Column A. Federal Amou
      "schedule-ca-540nr.2.line.c15_federal": 10597,
      // Line 15 . Column D. Total Amounts Using California Law As If You Were a California Residen
      "schedule-ca-540nr.2.line.c15_total_ca_law": 10597,
      // Line 15 . Column E. California Amounts.
      "schedule-ca-540nr.2.line.c15_ca_amounts": 3730,
      // Line 26. Add line 11 through line 23 and line 25 in each column, A through E. Column A. Fe
      "schedule-ca-540nr.3.line.c26_federal": 10597,
      // Line 26. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.3.line.c26_total_ca_law": 10597,
      // Line 26. Column E. California Amounts.
      "schedule-ca-540nr.3.line.c26_ca_amounts": 3730,
      // Line 27. Total. Subtract line 26 from line 10 in each column, A through E. See instruction
      "schedule-ca-540nr.3.line.c27_federal": 139403,
      // Line 27. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.3.line.c27_total_ca_law": 139403,
      // Line 27. Column E. California Amounts.
      "schedule-ca-540nr.3.line.c27_ca_amounts": 49070,
      // Line 30 . Enter the larger of the amount on line 29 or your standard deduction shown below
      "schedule-ca-540nr.4.part3.30_itemized_or_standard_deduction": 5706,
      // Part Four. California Taxable Income. Line 1 . California Adjusted Gross Income (A G I). E
      "schedule-ca-540nr.4.part4.1_california_agi": 49070,
      // Line 2 . Enter your deductions from line 30 .
      "schedule-ca-540nr.4.part4.2_deductions_from_line_30": 5706,
      // Line 4 . California Itemized/Standard Deductions. Multiply line 2 by the percentage on lin
      "schedule-ca-540nr.4.part4.4_california_deductions_prorated": 2009,
      // Line 5 . California Taxable Income. Subtract line 4 from line 1 . Transfer this amount to
      "schedule-ca-540nr.4.part4.5_california_taxable_income": 47061,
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
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040, 1040-S R, or
      "form-540nr.1.line.13_federal_agi": 139403,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540nr.1.line.15_agi_before_additions": 139403,
      // Line 17. Adjusted gross income from all sources. Combine line 15 and line 16.
      "form-540nr.1.line.17_agi_all_sources": 139403,
      // Line 18. Enter the larger of: Your California itemized deductions from Schedule CA (540 N
      "form-540nr.1.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your total taxable income. If less than ze
      "form-540nr.1.line.19_total_taxable_income": 133697,
      // Line 31. Tax amount.
      "form-540nr.1.line.31_tax_amount": 8872,
      // Line 32. California adjusted gross income from Schedule CA (540 N R), Part 4, line 1.
      "form-540nr.1.line.32_ca_agi": 49070,
      // Line 35. California Taxable Income from Schedule CA (540 N R), Part 4, line 5.
      "form-540nr.1.line.35_ca_taxable_income": 47061,
      // Line 37. California Tax Before Exemption Credits. Multiply line 35 by line 36.
      "form-540nr.1.line.37_ca_tax_before_exemption_credits": 3125,
      // Line 39. California Prorated Exemption Credits. Multiply line 11 by line 38. If the amount
      "form-540nr.1.line.39_ca_prorated_exemption_credits": 54,
      // Line 40. California Regular Tax Before Credits. Subtract line 39 from line 37. If less tha
      "form-540nr.1.line.40_ca_regular_tax_before_credits": 3071,
      // Line 42. Add line 40 and line 41.
      "form-540nr.1.line.42_tax_before_special_credits": 3071,
      // Line 63. Subtract line 62 from line 42. If less than zero, enter 0.
      "form-540nr.2.line.63_tax_after_credits": 3071,
      // Line 74. Add line 63, line 71, line 72, and line 73. This is your total tax.
      "form-540nr.2.line.74_total_tax": 3071,
      // Line 104. Tax due. If line 92 is less than line 74, subtract line 92 from line 74.
      "form-540nr.3.line.104_tax_due": 3071,
      // Amount You Owe. Line 121. AMOUNT YOU OWE. Add line 93, line 104, and line 120. See instruc
      "form-540nr.4.line.121_amount_you_owe": 3071,
      // Line 124. Total amount due. See instructions. Enclose, but do not staple, any payment.
      "form-540nr.4.line.124_total_amount_due": 3071,
    },
  },
};

export function paedrigExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
