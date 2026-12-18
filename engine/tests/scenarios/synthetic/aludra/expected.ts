/*
 * aludra — LOCKED expected values, drafted from the engine's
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
  "form-8896": {
    engineFields: {
      // Line 1 — Low sulfur diesel fuel produced (in gallons)
      "form-8896.0.line.1_low_sulfur_diesel_gallons": 1000000,
      // Line 2 — Multiply line 1 by $0.05
      "form-8896.0.line.2_gallons_times_rate": 50000,
      // Line 3 — Qualified costs limitation
      "form-8896.0.line.3_qualified_costs_limitation": 8000000,
      // Line 4 — Total low sulfur diesel fuel production credits allowed for all prior tax years
      "form-8896.0.line.4_prior_year_credits_allowed": 7960000,
      // Line 5 — Subtract line 4 from line 3
      "form-8896.0.line.5_remaining_costs_limitation": 40000,
      // Line 6 — Enter the smaller of line 5 or line 2
      "form-8896.0.line.6_smaller_of_line_5_or_2": 40000,
      // Line 7 — Low sulfur diesel fuel production credit from partnerships, S corporations, and c
      "form-8896.0.line.7_pass_through_credit": 3000,
      // Line 8 — Add lines 6 and 7
      "form-8896.0.line.8_total_credit": 43000,
    },
  },
  "form-3800": {
    engineFields: {
      // Line 1 — Credits not subject to the passive activity limit from Part III, line 2: combine
      "form-3800.0.line.1_credits_not_passive_limited": 43000,
      // Line 6 — Add lines 1, 3, 4, and 5
      "form-3800.0.line.6_total_credits_not_allowed_tmt": 43000,
      // Line 7 — Regular tax before credits
      "form-3800.0.line.7_regular_tax_before_credits": 161722,
      // Line 9 — Add lines 7 and 8
      "form-3800.0.line.9_regular_tax_plus_amt": 161722,
      // Line 11 — Net income tax. Subtract line 10c from line 9
      "form-3800.0.line.11_net_income_tax": 161722,
      // Line 12 — Net regular tax. Subtract line 10c from line 7. If zero or less, enter -0-
      "form-3800.0.line.12_net_regular_tax": 161722,
      // Line 13 — Enter 25% (0.25) of the excess, if any, of line 12 (line 11 for corporations) ov
      "form-3800.0.line.13_25_percent_of_excess": 34181,
      // Line 14 — Tentative minimum tax
      "form-3800.0.line.14_tentative_minimum_tax": 128700,
      // Line 15 — Enter the greater of line 13 or line 14
      "form-3800.0.line.15_greater_of_line_13_or_14": 128700,
      // Line 16 — Subtract line 15 from line 11. If zero or less, enter -0-
      "form-3800.0.line.16_net_income_tax_less_line_15": 33022,
      // Line 17 — Enter the smaller of line 6 or line 16. This is the amount of your credit allowe
      "form-3800.0.line.17_credit_allowed_after_38c1_limit": 33022,
      // Line 27 — Subtract line 13 from line 11. If zero or less, enter -0-
      "form-3800.1.line.27_subtract_line_13_from_11": 127541,
      // Line 28 — Add lines 17 and 26
      "form-3800.1.line.28_add_lines_17_and_26": 33022,
      // Line 29 — Subtract line 28 from line 27. If zero or less, enter -0-
      "form-3800.1.line.29_subtract_line_28_from_27": 94519,
      // Line 38 — Credit allowed for the current year. Add lines 28 and 37
      "form-3800.1.line.38_credit_allowed_current_year": 33022,
      // Line 1m — Form 8896 — (a) No. of items
      "form-3800.2.part3.1m_form_8896_col_a": 2,
      // Line 1m — Form 8896 — (e) Credits not subject to the passive activity limits
      "form-3800.2.part3.1m_form_8896_col_e": 43000,
      // Line 1m — Form 8896 — (g) Combine columns (e) and (f) with the credit from column (d) allo
      "form-3800.2.part3.1m_form_8896_col_g": 43000,
      // Line 2 — Add lines 1a–1zz — (e) Credits not subject to the passive activity limits
      "form-3800.2.part3.2_add_lines_1a_1zz_col_e": 43000,
      // Line 2 — Add lines 1a–1zz — (g) Combine columns (e) and (f) with the credit from column (d
      "form-3800.2.part3.2_add_lines_1a_1zz_col_g": 43000,
      // Line 6 — Add lines 2, 3, and 5: (e) Credits not subject to the passive activity limits
      "form-3800.3.part3.6_add_lines_2_3_5_col_e": 43000,
      // Line 6 — Add lines 2, 3, and 5: (g) Combine columns (e) and (f) with the credit from colum
      "form-3800.3.part3.6_add_lines_2_3_5_col_g": 43000,
      // Part V, line 1, column (e) — Not subject to the limit: credits other than transfer electio
      "form-3800.7.part5.1_breakdown_col_e": 3000,
      // Part V, line 2, column (e) — Not subject to the limit: credits other than transfer electio
      "form-3800.7.part5.2_breakdown_col_e": 40000,
      // Line 1 — (g) Combine columns (d)(4), (e), (f)(1), and (f)(2)
      "form-3800.7.part5.1_breakdown_col_g": 3000,
      // Line 1 — (h)(2) Subtract column (h)(1) from column (g) (credit excluding EPE)
      "form-3800.7.part5.1_breakdown_col_h2": 3000,
      // Line 1 — (i)(1) Amount of column (h)(2) applied against tax in Part II
      "form-3800.7.part5.1_breakdown_col_i1": 3000,
      // Line 2 — (g) Combine columns (d)(4), (e), (f)(1), and (f)(2)
      "form-3800.7.part5.2_breakdown_col_g": 40000,
      // Line 2 — (h)(2) Subtract column (h)(1) from column (g) (credit excluding EPE)
      "form-3800.7.part5.2_breakdown_col_h2": 40000,
      // Line 2 — (i)(1) Amount of column (h)(2) applied against tax in Part II
      "form-3800.7.part5.2_breakdown_col_i1": 30022,
      // Line 2 — (k) Carryforward to 2026. Subtract column (i)(1) from column (h)(2)
      "form-3800.7.part5.2_breakdown_col_k": 9978,
    },
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 3600000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 3600000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 3600000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 3600000,
      // Line 21 — Repairs and maintenance
      "schedule-c.0.line.21": 210000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 580000,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 140000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 95000,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 480000,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 1400000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 2905000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 695000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 695000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 695000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 695000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 641833,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 641833,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 641833,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 21836,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 18613,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 40449,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 20225,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 28 row A — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_a_col_k_nonpassive_income": 25000,
      // Line 29a — Totals, column (k) nonpassive income
      "schedule-e.1.line.29a_totals_col_k": 25000,
      // Line 30 — Add columns (h) and (k) of line 29a
      "schedule-e.1.line.30_add_income_columns": 25000,
      // Line 32 — Total partnership and S corporation income or (loss). Combine lines 30 and 31
      "schedule-e.1.line.32_total_partnership_s_corp_income": 25000,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 25000,
    },
  },
  "form-8995-a": {
    engineFields: {
      // Line 2 — Qualified business income from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.2_a": 674775,
      // Line 3 — Multiply line 2 by 20% (0.20) (Column A)
      "form-8995-a.0.line.3_a": 134955,
      // Line 4 — Allocable share of W-2 wages from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.4_a": 1400000,
      // Line 5 — Multiply line 4 by 50% (0.50) (Column A)
      "form-8995-a.0.line.5_a": 700000,
      // Line 6 — Multiply line 4 by 25% (0.25) (Column A)
      "form-8995-a.0.line.6_a": 350000,
      // Line 9 — Add lines 6 and 8 (Column A)
      "form-8995-a.0.line.9_a": 350000,
      // Line 10 — Enter the greater of line 5 or line 9 (Column A)
      "form-8995-a.0.line.10_a": 700000,
      // Line 11 — W-2 wage and UBIA of qualified property limitation. Enter the smaller of line 3
      "form-8995-a.0.line.11_a": 134955,
      // Line 13 — Qualified business income deduction before patron reduction. Enter the greater o
      "form-8995-a.0.line.13_a": 134955,
      // Line 15 — Qualified business income component. Subtract line 14 from line 13 (Column A)
      "form-8995-a.0.line.15_a": 134955,
      // Line 16 — Total qualified business income component. Add all amounts reported on line 15
      "form-8995-a.0.line.16": 134955,
      // Line 27 — Total qualified business income component from all qualified trades, businesses,
      "form-8995-a.1.line.27": 134955,
      // Line 32 — Qualified business income deduction before the income limitation. Add lines 27 a
      "form-8995-a.1.line.32": 134955,
      // Line 33 — Taxable income before qualified business income deduction
      "form-8995-a.1.line.33": 684025,
      // Line 35 — Subtract line 34 from line 33. If zero or less, enter -0-
      "form-8995-a.1.line.35": 684025,
      // Line 36 — Income limitation. Multiply line 35 by 20% (0.20)
      "form-8995-a.1.line.36": 136805,
      // Line 37 — Qualified business income deduction before the domestic production activities de
      "form-8995-a.1.line.37": 134955,
      // Line 39 — Total qualified business income deduction. Add lines 37 and 38
      "form-8995-a.1.line.39": 134955,
    },
  },
  /* MANUAL EDIT: added after the draft (the form files: self-employment income over $200,000). */
  "form-8959": {
    engineFields: {
      // Line 5 — Single threshold
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 8 — Schedule SE line 6
      "form-8959.0.line.8_self_employment_income": 641833,
      // Line 9 — Single threshold
      "form-8959.0.line.9_filing_status_threshold_se": 200000,
      // Line 11 — Line 9 less line 10 (no wages)
      "form-8959.0.line.11_threshold_reduced_by_wages": 200000,
      // Line 12 — Line 8 less line 11
      "form-8959.0.line.12_excess_se_income": 441833,
      // Line 13 — Line 12 × 0.9% (441833 × 0.009 = 3976.497 → 3976)
      "form-8959.0.line.13_additional_medicare_tax_se": 3976,
      // Line 18 — Add lines 7, 13 and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 3976,
    },
  },
  /* MANUAL EDIT: added after the draft (Form 3800 line 14 reads the tentative minimum tax). */
  "form-6251": {
    engineFields: {
      // Line 1a — Deductions less Schedule 1-A
      "form-6251.0.line.1a_deductions_less_schedule_1a": 150705,
      // Line 1b — Taxable income start
      "form-6251.0.line.1b_taxable_income_start": 549070,
      // Line 2a — Standard deduction
      "form-6251.0.line.2a_taxes_or_standard_deduction": 15750,
      // Line 4 — Alternative minimum taxable income
      "form-6251.0.line.4_alternative_minimum_taxable_income": 564820,
      // Line 5 — Exemption
      "form-6251.0.line.5_exemption": 88100,
      // Line 6 — Line 4 less line 5
      "form-6251.0.line.6_amti_less_exemption": 476720,
      // Line 7 — 26% and 28% tax on line 6
      "form-6251.0.line.7_tax_on_line_6": 128700,
      // Line 9 — Tentative minimum tax
      "form-6251.0.line.9_tentative_minimum_tax": 128700,
      // Line 10 — Regular tax less credits
      "form-6251.0.line.10_regular_tax_less_credits": 161722,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 695000,
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 25000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 720000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 20225,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 20225,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 40449,
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 3976,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 44425,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 6a — General business credit. Attach Form 3800
      "schedule-3.0.line.6a": 33022,
      // Line 7 — Total other nonrefundable credits. Add lines 6a through 6z
      "schedule-3.0.line.7": 33022,
      // Line 8 — Add lines 1 through 4, 5a, 5b, and 7. Enter here and on Form 1040, line 20
      "schedule-3.0.line.8": 33022,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 720000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 720000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 20225,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 699775,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 699775,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 134955,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 150705,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 549070,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 161722,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 161722,
      // Line 20 — Amount from Schedule 3, line 8
      "form-1040.line.20": 33022,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 33022,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 128700,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 44425,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 173125,
      // Line 26 — 2025 estimated tax payments and amount applied from 2024 return
      "form-1040.line.26": 220000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 220000,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 46875,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 46875,
    },
  },
};

export function aludraExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
