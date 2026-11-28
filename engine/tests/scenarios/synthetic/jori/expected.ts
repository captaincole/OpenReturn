/*
 * jori — LOCKED expected values, drafted from the engine's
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
  "schedule-f": {
    engineFields: {
      // Line 2 — Sales of livestock, produce, grains, and other products you raised
      "schedule-f.0.line.2_sales_products_raised": 240000,
      // Line 9 — Gross income. Add amounts in the right column (lines 1c, 2, 3b, 4b, 5a, 5c, 6b, 6
      "schedule-f.0.line.9_gross_income": 240000,
      // Line 11 — Chemicals
      "schedule-f.0.line.11_chemicals": 12000,
      // Line 25 — Repairs and maintenance
      "schedule-f.0.line.25_repairs_maintenance": 8000,
      // Line 28 — Supplies
      "schedule-f.0.line.28_supplies": 4000,
      // Line 29 — Taxes
      "schedule-f.0.line.29_taxes": 3000,
      // Line 30 — Utilities
      "schedule-f.0.line.30_utilities": 6000,
      // Line 17 — Fertilizers and lime
      "schedule-f.0.line.17_fertilizers_lime": 14000,
      // Line 19 — Gasoline, fuel, and oil
      "schedule-f.0.line.19_gasoline_fuel_oil": 18000,
      // Line 20 — Insurance (other than health)
      "schedule-f.0.line.20_insurance_other_than_health": 5000,
      // Line 22 — Labor hired (less employment credits)
      "schedule-f.0.line.22_labor_hired": 45000,
      // Line 33 — Total expenses. Add lines 10 through 32f
      "schedule-f.0.line.33_total_expenses": 115000,
      // Line 34 — Net farm profit or (loss). Subtract line 33 from line 9
      "schedule-f.0.line.34_net_farm_profit_loss": 125000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 1a — Net farm profit or (loss) from Schedule F, line 34, and farm partnerships, Sched
      "schedule-se.0.line.1a": 125000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 125000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 115438,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 115438,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 115438,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 14314,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 3348,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 17662,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 8831,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 6 — Farm income or (loss). Attach Schedule F
      "schedule-1.0.line.6": 125000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 125000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 8831,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 8831,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 17662,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 17662,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 116169,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 116169,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 116169,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 23234,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 23234,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 100419,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 100419,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 20084,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 20084,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 125000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 125000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 8831,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 116169,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 116169,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 20084,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 35834,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 80335,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 12586,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 12586,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 12586,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 17662,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 30248,
      // Line 26 — 2025 estimated tax payments and amount applied from 2024 return
      "form-1040.line.26": 26000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 26000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 4248,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Line 6. Farm income or (loss). Column A. Federal Amounts.
      "schedule-ca.0.line.b6_federal": 125000,
      // Line 6. Column C. Additions.
      "schedule-ca.0.line.b6_additions": 648,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 125000,
      // Line 10. Column C. Additions.
      "schedule-ca.2.line.b10_additions": 648,
      // Line 15. Deductible part of self-employment tax. See instructions. Column A. Federal Amoun
      "schedule-ca.2.line.c15_federal": 8831,
      // Line 26. Add line 11 through line 23 and line 25 in columns A, B, and C. See instructions.
      "schedule-ca.3.line.c26_federal": 8831,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 116169,
      // Line 27. Column C. Additions.
      "schedule-ca.3.line.c27_additions": 648,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 5706,
    },
  },
  "schedule-p": {
    engineFields: {
      // Part 1 . Line 1 . If you itemized deductions, go to line 2 . If you did not itemize deduct
      "schedule-p.0.line.1_standard_deduction": 5706,
      // Line 14 . Total Adjustments and Preferences. Combine line 1 through line 13 .
      "schedule-p.0.line.14_total_adjustments_preferences": 5706,
      // Line 15 . Enter taxable income from Form 540, line 19 . See instructions.
      "schedule-p.0.line.15_taxable_income": 111111,
      // Line 19 . Combine line 14 through line 18 .
      "schedule-p.1.line.19_combine_lines_14_through_18": 116817,
      // Line 21 . Alternative Minimum Taxable Income. Subtract line 20 from line 19 (if married/Re
      "schedule-p.1.line.21_alternative_minimum_taxable_income": 116817,
      // Part 2 . Line 22 . Exemption Amount. (If this schedule is for a certain child under age 24
      "schedule-p.1.line.22_exemption_amount": 92749,
      // Line 23 . Subtract line 22 from line 21 . If zero or less, enter 0 . See instructions.
      "schedule-p.1.line.23_amti_less_exemption": 24068,
      // Line 24 . Tentative Minimum Tax. Multiply line 23 by 7.0% (.07)
      "schedule-p.1.line.24_tentative_minimum_tax": 1685,
      // Line 25 . Regular tax before credits from Form 540, line 31 .
      "schedule-p.1.line.25_regular_tax_before_credits": 6772,
      // Part 3 . Line 1 . Enter the amount from Form 540, line 35 .
      "schedule-p.1.part3.1_tax_from_form_540_line_35": 6619,
      // Line 2 . Enter the tentative minimum tax from Part 2, line 24 .
      "schedule-p.1.part3.2_tentative_minimum_tax": 1685,
      // Section A. Line 3 . Subtract line 2 from line 1 . If zero or less enter 0 and see instruct
      "schedule-p.1.part3.3_excess_tax_offset_by_credits_col_c": 4934,
      // Line 6 . Column A. Credit amount.
      "schedule-p.2.part3.6_credit_amount_col_a": 648,
      // Line 6 . Column B*. Credit used this year. *If the taxpayer is subject to the business cre
      "schedule-p.2.part3.6_credit_used_col_b": 648,
      // Line 6 . Column C. Tax balance that may be offset by credits.
      "schedule-p.2.part3.6_tax_balance_col_c": 4286,
      // Column (d): the credit is used in full.
      "schedule-p.2.part3.6_credit_carryover_col_d": 0,
      // Section B. Line 11 . If Part 3, line 3 is zero, enter the amount from line 1 . If line 3 i
      "schedule-p.2.part3.11_tax_balance_col_c": 5971,
      // Line 20: the other state tax credit (Schedule S line 12), used in full.
      "schedule-p.3.part3.20_other_state_tax_credit_amount_col_a": 860,
      "schedule-p.3.part3.20_other_state_tax_credit_used_col_b": 860,
      "schedule-p.3.part3.20_other_state_tax_tax_balance_col_c": 5111,
    },
  },
  "schedule-s": {
    engineFields: {
      // Row 1 . Column (B). Double-taxed income taxable by California.
      "schedule-s.0.part1.row1_taxable_by_california_col_b": 20000,
      // Row 1 . Column (C). Double-taxed income taxable by other state.
      "schedule-s.0.part1.row1_taxable_by_other_state_col_c": 20000,
      // Line 1 . Total double-taxed income. Column (B). Double-taxed income taxable by California.
      "schedule-s.0.line.1_total_double_taxed_income_col_b": 20000,
      // Line 1 . Total double-taxed income. Column (C). Double-taxed income taxable by other state
      "schedule-s.0.line.1_total_double_taxed_income_col_c": 20000,
      // Part 2 . Line 2 . California tax liability: Form 540 line 35 less FTB 3547's credit.
      "schedule-s.0.line.2_california_tax_liability": 5971,
      // Line 3 . Double-taxed income taxable by California. Enter the amount from Part 1, line 1,
      "schedule-s.0.line.3_double_taxed_income_california": 20000,
      // Line 4 . California adjusted gross income. See instructions.
      "schedule-s.0.line.4_california_adjusted_gross_income": 116817,
      // Line 6 . Multiply line 2 by line 5 .
      "schedule-s.0.line.6_california_tax_on_double_taxed_income": 1022,
      // Line 7 . Income tax liability paid to other state. Enter amount.
      "schedule-s.0.line.7_tax_paid_to_other_state": 860,
      // Line 8 . Double-taxed income taxable by other state. Enter the amount from Part 1, line 1,
      "schedule-s.0.line.8_double_taxed_income_other_state": 20000,
      // Line 9 . Adjusted gross income taxable by other state. See instructions.
      "schedule-s.0.line.9_other_state_adjusted_gross_income": 20000,
      // Line 11 . Multiply line 7 by line 10 .
      "schedule-s.0.line.11_other_state_tax_on_double_taxed_income": 860,
      // Line 12 . Other state tax credit. Enter the smaller of line 6 or line 11 . Use Credit Code
      "schedule-s.0.line.12_other_state_tax_credit": 860,
    },
    renderedText: {
      "schedule-s.0.part1.row1_income_item_description_col_a":
        "Farm income, St. George fruit stand",
      // Lines 5 and 10 are comb boxes with the point printed on the form: 0.1712 and 1.0000.
      "schedule-s.0.line.5_california_income_ratio": "01712",
      "schedule-s.0.line.7_other_state_abbreviation": "UT",
      "schedule-s.0.line.10_other_state_income_ratio": "10000",
    },
  },
  "form-3547": {
    engineFields: {
      // Line 1. Eligible transportation costs. See instructions.
      "form-3547.0.line.1_eligible_transportation_costs": 1295,
      // Line 2. Current year credit. Multiply line 1 by 50% (.50).
      "form-3547.0.line.2_current_year_credit": 648,
      // Line 4. Total current year Donated Agricultural Products Transportation Credit. Add line 2
      "form-3547.0.line.4_total_current_year_credit": 648,
      // Line 6. Total available Donated Agricultural Products Transportation Credit. Add line 4 an
      "form-3547.0.line.6_total_available_credit": 648,
      // Line 7a. Credit claimed. Enter the amount of the credit claimed on the current year tax re
      "form-3547.0.line.7a_credit_claimed": 648,
      // Verified zeros: no K-1 credit or carryover, no corporation or $5,000,000 limit, all used.
      "form-3547.0.line.3_pass_through_credit_k1": 0,
      "form-3547.0.line.5_credit_carryover_prior_year": 0,
      "form-3547.0.line.7b_total_credit_assigned": 0,
      "form-3547.0.line.7c_credit_elected_refundable": 0,
      "form-3547.0.line.8_credit_carryover_future_years": 0,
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
      "form-540.line.13_federal_agi": 116169,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 116169,
      // Line 16. California adjustments – additions. Enter the amount from Schedule CA (540), Part
      "form-540.line.16_ca_adjustments_additions": 648,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 116817,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 111111,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 6772,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 153,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 6619,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 6619,
      // Line 43. Enter credit amount
      "form-540.line.43_credit_amount": 648,
      // Line 44. Enter credit amount: the other state tax credit (Schedule S line 12).
      "form-540.line.44_credit_amount": 860,
      // Line 47. Add line 40 through line 46. These are your total credits.
      "form-540.line.47_total_credits": 1508,
      // Line 48. Subtract line 47 from line 35. If less than zero, enter 0.
      "form-540.line.48_tax_after_credits": 5111,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 5111,
      // Line 72. 2025 California estimated tax and other payments. See instructions.
      "form-540.line.72_ca_estimated_tax_payments": 8000,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 8000,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 8000,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 8000,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 2889,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 2889,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 2889,
    },
    renderedText: {
      "form-540.line.43_credit_name": "Donated Ag Transportation",
      "form-540.line.43_credit_code": "204",
      "form-540.line.44_credit_name": "Other State Tax",
      "form-540.line.44_credit_code": "187",
    },
    renderedBlank: ["form-540.line.45_schedule_p_credits"],
  },
};

export function joriExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
