/*
 * ilyena — LOCKED expected values, drafted from the engine's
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
  "form-1116-schedule-b": {
    engineFields: {
      // Line 1 — Foreign tax carryover from the prior tax year, column (ii) 9th preceding tax year
      "form-1116-schedule-b.0.line.1_prior_year_carryover_col_ii": 350,
      // Line 1 — Foreign tax carryover from the prior tax year, column (v) 6th preceding tax year
      "form-1116-schedule-b.0.line.1_prior_year_carryover_col_v": 420,
      // Line 1 — Foreign tax carryover from the prior tax year, column (vii) Subtotal (add columns
      "form-1116-schedule-b.0.line.1_prior_year_carryover_col_vii": 770,
      // Line 2b — Adjustments for section 905(c) redeterminations, column (v) 6th preceding tax ye
      "form-1116-schedule-b.0.line.2b_section_905c_redeterminations_col_v": -70,
      // Line 2b — Adjustments for section 905(c) redeterminations, column (vii) Subtotal (add colu
      "form-1116-schedule-b.0.line.2b_section_905c_redeterminations_col_vii": -70,
      // Line 3 — Adjusted foreign tax carryover from prior tax year (combine lines 1 and 2), colum
      "form-1116-schedule-b.0.line.3_adjusted_prior_year_carryover_col_ii": 350,
      // Line 3 — Adjusted foreign tax carryover from prior tax year (combine lines 1 and 2), colum
      "form-1116-schedule-b.0.line.3_adjusted_prior_year_carryover_col_v": 350,
      // Line 3 — Adjusted foreign tax carryover from prior tax year (combine lines 1 and 2), colum
      "form-1116-schedule-b.0.line.3_adjusted_prior_year_carryover_col_vii": 700,
      // Line 4 — Foreign tax carryover used in current tax year (enter as a negative number), colu
      "form-1116-schedule-b.0.line.4_carryover_used_current_year_col_ii": -350,
      // Line 4 — Foreign tax carryover used in current tax year (enter as a negative number), colu
      "form-1116-schedule-b.0.line.4_carryover_used_current_year_col_v": -350,
      // Line 4 — Foreign tax carryover used in current tax year (enter as a negative number), colu
      "form-1116-schedule-b.0.line.4_carryover_used_current_year_col_vii": -700,
      // Line 1 — Foreign tax carryover from the prior tax year, column (viii) Subtotal from page 1
      "form-1116-schedule-b.1.line.1_prior_year_carryover_col_viii": 770,
      // Line 1 — Foreign tax carryover from the prior tax year, column (ix) 4th preceding tax year
      "form-1116-schedule-b.1.line.1_prior_year_carryover_col_ix": 600,
      // Line 1 — Foreign tax carryover from the prior tax year, column (xii) 1st preceding tax yea
      "form-1116-schedule-b.1.line.1_prior_year_carryover_col_xii": 250,
      // Line 1 — Foreign tax carryover from the prior tax year, column (xiv) Totals (add columns (
      "form-1116-schedule-b.1.line.1_prior_year_carryover_col_xiv": 1620,
      // Line 2a — Carryback adjustment, column (xii) 1st preceding tax year
      "form-1116-schedule-b.1.line.2a_carryback_adjustment_col_xii": 40,
      // Line 2a — Carryback adjustment, column (xiv) Totals (add columns (viii) through (xiii))
      "form-1116-schedule-b.1.line.2a_carryback_adjustment_col_xiv": 40,
      // Line 2b — Adjustments for section 905(c) redeterminations, column (viii) Subtotal from pag
      "form-1116-schedule-b.1.line.2b_section_905c_redeterminations_col_viii": -70,
      // Line 2b — Adjustments for section 905(c) redeterminations, column (xiv) Totals (add column
      "form-1116-schedule-b.1.line.2b_section_905c_redeterminations_col_xiv": -70,
      // Line 2c — Adjustment to line 1, column (ix) 4th preceding tax year
      "form-1116-schedule-b.1.line.2c_other_adjustment_col_ix": 30,
      // Line 2c — Adjustment to line 1, column (xiv) Totals (add columns (viii) through (xiii))
      "form-1116-schedule-b.1.line.2c_other_adjustment_col_xiv": 30,
      // Line 3 — Adjusted foreign tax carryover from prior tax year (combine lines 1 and 2), colum
      "form-1116-schedule-b.1.line.3_adjusted_prior_year_carryover_col_viii": 700,
      // Line 3 — Adjusted foreign tax carryover from prior tax year (combine lines 1 and 2), colum
      "form-1116-schedule-b.1.line.3_adjusted_prior_year_carryover_col_ix": 630,
      // Line 3 — Adjusted foreign tax carryover from prior tax year (combine lines 1 and 2), colum
      "form-1116-schedule-b.1.line.3_adjusted_prior_year_carryover_col_xii": 290,
      // Line 3 — Adjusted foreign tax carryover from prior tax year (combine lines 1 and 2), colum
      "form-1116-schedule-b.1.line.3_adjusted_prior_year_carryover_col_xiv": 1620,
      // Line 4 — Foreign tax carryover used in current tax year (enter as a negative number), colu
      "form-1116-schedule-b.1.line.4_carryover_used_current_year_col_viii": -700,
      // Line 4 — Foreign tax carryover used in current tax year (enter as a negative number), colu
      "form-1116-schedule-b.1.line.4_carryover_used_current_year_col_ix": -589,
      // Line 4 — Foreign tax carryover used in current tax year (enter as a negative number), colu
      "form-1116-schedule-b.1.line.4_carryover_used_current_year_col_xiv": -1289,
      // Line 8 — Foreign tax carryover to the following tax year. Combine lines 3 through 7, colum
      "form-1116-schedule-b.1.line.8_carryover_to_following_year_col_ix": 41,
      // Line 8 — Foreign tax carryover to the following tax year. Combine lines 3 through 7, colum
      "form-1116-schedule-b.1.line.8_carryover_to_following_year_col_xii": 290,
      // Line 8 — Foreign tax carryover to the following tax year. Combine lines 3 through 7, colum
      "form-1116-schedule-b.1.line.8_carryover_to_following_year_col_xiv": 331,
    },
  },
  "form-1116": {
    engineFields: {
      // Line 1a — Gross income from sources within country shown above and of the type checked abo
      "form-1116.0.line.1a_gross_foreign_income_col_a": 40000,
      // Line 1a — Gross income from sources within country shown above and of the type checked abo
      "form-1116.0.line.1a_gross_foreign_income_total": 40000,
      // Line 3a — Certain itemized deductions or standard deduction, column A
      "form-1116.0.line.3a_itemized_or_standard_deduction_col_a": 15750,
      // Line 3c — Add lines 3a and 3b, column A
      "form-1116.0.line.3c_add_lines_3a_3b_col_a": 15750,
      // Line 3d — Gross foreign source income, column A
      "form-1116.0.line.3d_gross_foreign_source_income_col_a": 40000,
      // Line 3e — Gross income from all sources, column A
      "form-1116.0.line.3e_gross_income_all_sources_col_a": 169500,
      // Line 3g — Multiply line 3c by line 3f, column A
      "form-1116.0.line.3g_multiply_3c_by_3f_col_a": 3717,
      // Line 6 — Add lines 2, 3g, 4a, 4b, and 5, column A
      "form-1116.0.line.6_total_deductions_and_losses_col_a": 3717,
      // Line 6 — Add lines 2, 3g, 4a, 4b, and 5, Total (add cols. A, B, and C)
      "form-1116.0.line.6_total_deductions_and_losses_total": 3717,
      // Line 7 — Subtract line 6 from line 1a
      "form-1116.0.line.7_net_foreign_source_income": 36283,
      // Country A — In foreign currency, (p) Other foreign taxes paid or accrued
      "form-1116.0.line.row_a_foreign_currency_other_taxes_col_p": 11040,
      // Country A — In U.S. dollars, (t) Other foreign taxes paid or accrued
      "form-1116.0.line.row_a_usd_other_taxes_col_t": 12000,
      // Country A — (u) Total foreign taxes paid or accrued (add cols. (q) through (t))
      "form-1116.0.line.row_a_total_foreign_taxes_col_u": 12000,
      // Line 8 — Add lines A through C, column (u)
      "form-1116.0.line.8_total_foreign_taxes_paid": 12000,
      // Line 9 — Enter the amount from line 8. These are your total foreign taxes paid or accrued
      "form-1116.1.line.9_foreign_taxes_from_line_8": 12000,
      // Line 10 — Enter the sum of any carryover of foreign taxes (from Schedule B, line 3, column
      "form-1116.1.line.10_carryover_carryback_foreign_taxes": 2800,
      // Line 11 — Add lines 9 and 10
      "form-1116.1.line.11_add_lines_9_10": 14800,
      // Line 14 — Combine lines 11, 12, and 13. This is the total amount of foreign taxes availabl
      "form-1116.1.line.14_foreign_taxes_available_for_credit": 14800,
      // Line 15 — Enter the amount from line 7. This is your taxable income or (loss) from sources
      "form-1116.1.line.15_foreign_taxable_income_from_line_7": 36283,
      // Line 17 — Combine the amounts on lines 15 and 16. This is your net foreign source taxable
      "form-1116.1.line.17_net_foreign_source_taxable_income": 36283,
      // Line 18 — Individuals: Enter the sum of (i) Form 1040, 1040-SR, or 1040-NR, line 11b, minu
      "form-1116.1.line.18_taxable_income_all_sources": 153750,
      // Line 20 — Individuals: Enter the total of Form 1040, 1040-SR, or 1040-NR, line 16, and Sch
      "form-1116.1.line.20_tax_before_credits": 29747,
      // Line 21 — Multiply line 20 by line 19 (maximum amount of credit)
      "form-1116.1.line.21_maximum_amount_of_credit": 7020,
      // Line 23 — Add lines 21 and 22
      "form-1116.1.line.23_add_lines_21_22": 7020,
      // Line 24 — Enter the smaller of line 14 or line 23
      "form-1116.1.line.24_smaller_of_line_14_or_23": 7020,
      // Line 27 — Credit for taxes on passive category income
      "form-1116.1.line.27_credit_passive_category_income": 1669,
      // Line 28 — Credit for taxes on general category income
      "form-1116.1.line.28_credit_general_category_income": 7020,
      // Line 32 — Add lines 25 through 31
      "form-1116.1.line.32_add_lines_25_through_31": 8689,
      // Line 33 — Enter the smaller of line 20 or line 32
      "form-1116.1.line.33_smaller_of_line_20_or_32": 8689,
      // Line 35 — Subtract line 34 from line 33. This is your foreign tax credit
      "form-1116.1.line.35_foreign_tax_credit": 8689,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 1 — Foreign tax credit. Attach Form 1116 if required
      "schedule-3.0.line.1": 8689,
      // Line 8 — Add lines 1 through 4, 5a, 5b, and 7. Enter here and on Form 1040, line 20
      "schedule-3.0.line.8": 8689,
    },
  },
  "schedule-b": {
    engineFields: {
      // Line 1 — Amount (row 1)
      "schedule-b.0.line.1_amount_1": 9500,
      // Line 2 — Add the amounts on line 1
      "schedule-b.0.line.2_total_interest": 9500,
      // Line 4 — Subtract line 3 from line 2. Enter the result here and on Form 1040 or 1040-SR, l
      "schedule-b.0.line.4_taxable_interest": 9500,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 160000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 160000,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 9500,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 169500,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 169500,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 169500,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 153750,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 29747,
      // Line 17 — Schedule 2 line 3: Form 6251 files, and its line 11 is 0 (form-6251 below).
      "form-1040.line.17": 0,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 29747,
      // Line 20 — Amount from Schedule 3, line 8
      "form-1040.line.20": 8689,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 8689,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 21058,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 21058,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 25000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 25000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 25000,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 3942,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 3942,
    },
  },
  // Added by hand: Form 6251 files (line 7 is more than line 10), so Schedule 2 files with its line 11.
  "schedule-2": {
    engineFields: {
      "schedule-2.0.line.2_alternative_minimum_tax": 0,
      "schedule-2.0.line.3_total_lines_1z_and_2": 0,
    },
  },
  /*
   * Added by hand: Form 6251 files by its own lines (line 7 is more than line 10,
   * who must file statement 1). Line 8, the AMT foreign tax credit, is line 35 of
   * the AMT Forms 1116: 5,375: general 4,995 (40,000 / 169,500 × 21,164) and passive 380 (its foreign tax; the AMT carryovers are 0).
   * Line 9 is less than line 10, so line 11 is 0 (README.md).
   */
  "form-6251": {
    engineFields: {
      "form-6251.0.line.1a_deductions_less_schedule_1a": 15750,
      "form-6251.0.line.1b_taxable_income_start": 153750,
      "form-6251.0.line.2a_taxes_or_standard_deduction": 15750,
      "form-6251.0.line.4_alternative_minimum_taxable_income": 169500,
      "form-6251.0.line.5_exemption": 88100,
      "form-6251.0.line.6_amti_less_exemption": 81400,
      "form-6251.0.line.7_tax_on_line_6": 21164,
      "form-6251.0.line.8_amt_foreign_tax_credit": 5375,
      "form-6251.0.line.9_tentative_minimum_tax": 15789,
      "form-6251.0.line.10_regular_tax_less_credits": 21058,
      "form-6251.0.line.11_amt": 0,
    },
  },
};

export function ilyenaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
