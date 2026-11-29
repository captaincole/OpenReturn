/*
 * isam — LOCKED expected values, drafted from the engine's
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
      "schedule-c.0.line.1": 260000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 260000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 260000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 260000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 70000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 8000,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 7000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 85000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 175000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 175000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 175000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 175000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 161613,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 161613,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 161613,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 20040,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 4687,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 24727,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 12364,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 162636,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 162636,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 162636,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 32527,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 32527,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 146886,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 146886,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 29377,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 29377,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 175000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 175000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 12364,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 12364,
    },
  },
  "form-8866": {
    engineFields: {
      // Recomputation Year — Year ended (month)
      "form-8866.0.header.recomputation_year_ended_month": 12,
      // Recomputation Year — Year ended (year)
      "form-8866.0.header.recomputation_year_ended_year": 2025,
      // Prior Years, column (a) — Year ended (month)
      "form-8866.0.header.prior_year_col_a_ended_month": 12,
      // Prior Years, column (a) — Year ended (year)
      "form-8866.0.header.prior_year_col_a_ended_year": 2022,
      // Prior Years, column (b) — Year ended (month)
      "form-8866.0.header.prior_year_col_b_ended_month": 12,
      // Prior Years, column (b) — Year ended (year)
      "form-8866.0.header.prior_year_col_b_ended_year": 2023,
      // Line 1 — Taxable income (or loss) for the prior years shown on tax return (or as previousl
      "form-8866.0.line.1_taxable_income_prior_years_col_recomputation_year": 117509,
      // Line 1 — Taxable income (or loss) for the prior years shown on tax return (or as previousl
      "form-8866.0.line.1_taxable_income_prior_years_col_a": 95000,
      // Line 1 — Taxable income (or loss) for the prior years shown on tax return (or as previousl
      "form-8866.0.line.1_taxable_income_prior_years_col_b": 120000,
      // Line 2 — Adjustment to taxable income for the difference between the depreciation deducted
      "form-8866.0.line.2_income_forecast_adjustment_col_recomputation_year": -22000,
      // Line 2 — Adjustment to taxable income for the difference between the depreciation deducted
      "form-8866.0.line.2_income_forecast_adjustment_col_a": 30000,
      // Line 2 — Adjustment to taxable income for the difference between the depreciation deducted
      "form-8866.0.line.2_income_forecast_adjustment_col_b": -20000,
      // Line 2 — Adjustment to taxable income for the difference between the depreciation deducted
      "form-8866.0.line.2_income_forecast_adjustment_col_c": 22000,
      // Line 3 — Adjusted taxable income for look-back purposes. Combine lines 1 and 2 — Recomputa
      "form-8866.0.line.3_adjusted_taxable_income_col_recomputation_year": 95509,
      // Line 3 — Adjusted taxable income for look-back purposes. Combine lines 1 and 2 — column (a
      "form-8866.0.line.3_adjusted_taxable_income_col_a": 125000,
      // Line 3 — Adjusted taxable income for look-back purposes. Combine lines 1 and 2 — column (b
      "form-8866.0.line.3_adjusted_taxable_income_col_b": 100000,
      // Line 4 — Income tax liability on line 3 amount using tax rates in effect for the prior yea
      "form-8866.0.line.4_income_tax_liability_col_recomputation_year": 15926,
      // Line 4 — Income tax liability on line 3 amount using tax rates in effect for the prior yea
      "form-8866.0.line.4_income_tax_liability_col_a": 23836,
      // Line 4 — Income tax liability on line 3 amount using tax rates in effect for the prior yea
      "form-8866.0.line.4_income_tax_liability_col_b": 17400,
      // Line 5 — Income tax liability shown on return (or as previously adjusted) for the prior ye
      "form-8866.0.line.5_income_tax_liability_shown_col_a": 16517,
      // Line 5 — Income tax liability shown on return (or as previously adjusted) for the prior ye
      "form-8866.0.line.5_income_tax_liability_shown_col_b": 22200,
      // Line 6 — Increase (or decrease) in tax for the prior years on which interest is due (or is
      "form-8866.0.line.6_increase_or_decrease_in_tax_col_a": 7319,
      // Line 6 — Increase (or decrease) in tax for the prior years on which interest is due (or is
      "form-8866.0.line.6_increase_or_decrease_in_tax_col_b": -4800,
      // Line 7 — Interest due on increase, if any, shown on line 6 — column (a)
      "form-8866.0.line.7_interest_due_col_a": 1801,
      // Line 7 — Interest due on increase, if any, shown on line 6 — column (c) Totals
      "form-8866.0.line.7_interest_due_col_c": 2009,
      // Line 8 — Interest to be refunded on decrease, if any, shown on line 6 — column (b)
      "form-8866.0.line.8_interest_refunded_col_b": 776,
      // Line 8 — Interest to be refunded on decrease, if any, shown on line 6 — column (c) Totals
      "form-8866.0.line.8_interest_refunded_col_c": 776,
      // Line 10 — Net interest you owe. If line 7, column (c), is greater than line 8, column (c),
      "form-8866.0.line.10_net_interest_owed": 1233,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 24727,
      // Line 17n — Look-back interest under section 167(g) or 460(b) from Form 8697 or 8866
      "schedule-2.1.line.17n_lookback_interest_section_167g_460b": 1233,
      // Line 18 — Total additional taxes. Add lines 17a through 17z
      "schedule-2.1.line.18_total_additional_taxes": 1233,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 25960,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 175000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 175000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 12364,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 162636,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 162636,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 29377,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 45127,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 117509,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 21049,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 21049,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 21049,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 25960,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 47009,
      // Line 37 — Amount you owe
      "form-1040.line.37": 47009,
    },
  },
};

export function isamExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
