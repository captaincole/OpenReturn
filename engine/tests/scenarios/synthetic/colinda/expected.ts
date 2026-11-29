/*
 * colinda — LOCKED expected values, drafted from the engine's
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
  "form-8990": {
    engineFields: {
      // Line 1 — Current year business interest expense (not including floor plan financing intere
      "form-8990.0.line.1_current_year_business_interest": 5400000,
      // Line 2 — Disallowed business interest expense carryforwards from prior years (Does not app
      "form-8990.0.line.2_disallowed_interest_carryforwards": 400000,
      // Line 4 — Floor plan financing interest expense
      "form-8990.0.line.4_floor_plan_financing_interest": 600000,
      // Line 5 — Total business interest expense. Add lines 1 through 4
      "form-8990.0.line.5_total_business_interest_expense": 6400000,
      // Line 8 — Any business interest expense not from a pass-through entity
      "form-8990.0.line.8_interest_expense_not_passthrough": 6000000,
      // Line 11 — Deduction allowable for depreciation, amortization, or depletion attributable to
      "form-8990.0.line.11_depreciation_amortization_depletion": 6000000,
      // Line 14 — Total current year partner's excess taxable income (Schedule A, line 44, column
      "form-8990.0.line.14_partner_excess_taxable_income": 200000,
      // Line 15 — Total current year S corporation shareholder's excess taxable income (Schedule B
      "form-8990.0.line.15_s_corp_shareholder_excess_taxable_income": 120000,
      // Line 18 — Any business interest income not from a pass-through entity
      "form-8990.0.line.18_interest_income_not_passthrough": 150000,
      // Line 20 — Other reductions
      "form-8990.0.line.20_other_reductions": 600000,
      // Line 22 — Adjusted taxable income. Combine lines 6, 16, and 21
      "form-8990.0.line.22_adjusted_taxable_income": 14962884,
      // Line 23 — Current year business interest income
      "form-8990.1.line.23_current_business_interest_income": 150000,
      // Line 24 — Excess business interest income from pass-through entities (total of Schedule A,
      "form-8990.1.line.24_passthrough_excess_interest_income": 25000,
      // Line 25 — Total. Add lines 23 and 24
      "form-8990.1.line.25_total_business_interest_income": 175000,
      // Line 26 — Multiply the adjusted taxable income from line 22 by the applicable percentage
      "form-8990.1.line.26_ati_times_applicable_percentage": 4488865,
      // Line 27 — Business interest income (line 25)
      "form-8990.1.line.27_business_interest_income": 175000,
      // Line 28 — Floor plan financing interest expense (line 4)
      "form-8990.1.line.28_floor_plan_financing_interest": 600000,
      // Line 29 — Total. Add lines 26, 27, and 28
      "form-8990.1.line.29_total_interest_limitation": 5263865,
      // Line 30 — Total current year business interest expense deduction
      "form-8990.1.line.30_allowed_interest_expense_deduction": 5263865,
      // Line 31 — Disallowed business interest expense. Subtract line 29 from line 5. (If zero or
      "form-8990.1.line.31_disallowed_business_interest_expense": 1136135,
      // Line 43 — Schedule A, row 1 — Excess business interest expense — (c) Current year
      "form-8990.2.line.43_partnership_row1_current_excess_interest_expense_col_c": 90000,
      // Line 43 — Schedule A, row 1 — Excess business interest expense — (d) Prior year carryforwa
      "form-8990.2.line.43_partnership_row1_prior_excess_interest_carryforward_col_d": 60000,
      // Line 43 — Schedule A, row 1 — Excess business interest expense — (e) Total ((c) plus (d))
      "form-8990.2.line.43_partnership_row1_total_excess_interest_expense_col_e": 150000,
      // Line 43 — Schedule A, row 1 — (i) Current year excess business interest expense carryforwa
      "form-8990.2.line.43_partnership_row1_excess_expense_carryforward_col_i": 150000,
      // Line 43 — Schedule A, row 2 — (f) Current year excess taxable income
      "form-8990.2.line.43_partnership_row2_current_excess_taxable_income_col_f": 200000,
      // Line 43 — Schedule A, row 2 — (g) Current year excess business interest income
      "form-8990.2.line.43_partnership_row2_current_excess_interest_income_col_g": 15000,
      // Line 44 — Schedule A total — (f) Current year excess taxable income
      "form-8990.2.line.44_partnership_total_current_excess_taxable_income_col_f": 200000,
      // Line 44 — Schedule A total — (g) Current year excess business interest income
      "form-8990.2.line.44_partnership_total_current_excess_interest_income_col_g": 15000,
      // Line 45 — Schedule B, row 1 — (c) Current year excess taxable income
      "form-8990.2.line.45_s_corp_row1_current_excess_taxable_income_col_c": 120000,
      // Line 45 — Schedule B, row 1 — (d) Current year excess business interest income
      "form-8990.2.line.45_s_corp_row1_current_excess_interest_income_col_d": 10000,
      // Line 46 — Schedule B total — (c) Current year excess taxable income
      "form-8990.2.line.46_s_corp_total_current_excess_taxable_income_col_c": 120000,
      // Line 46 — Schedule B total — (d) Current year excess business interest income
      "form-8990.2.line.46_s_corp_total_current_excess_interest_income_col_d": 10000,
    },
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 32000000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 32000000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 32000000,
      // Line 6 — Other income, including federal and state gasoline or fuel tax credit or refund
      "schedule-c.0.line.6": 150000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 32150000,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 2000000,
      // Line 21 — Repairs and maintenance
      "schedule-c.0.line.21": 3000000,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 800000,
      // Line 13 — Depreciation and section 179 expense deduction (not included in Part III)
      "schedule-c.0.line.13": 6000000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 1500000,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 400000,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 9000000,
      // Line 16a — Interest: Mortgage (paid to banks, etc.)
      "schedule-c.0.line.16a": 1036414,
      // Line 16b — Interest: Other
      "schedule-c.0.line.16b": 4227451,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 27963865,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 4186135,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 4186135,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 4186135,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 4186135,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 3865896,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 3865896,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 3865896,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 21836,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 112111,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 133947,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 66974,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 28 row A — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_a_col_k_nonpassive_income": 50000,
      // Line 28 row B — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_b_col_k_nonpassive_income": 80000,
      // Line 28 row C — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_c_col_k_nonpassive_income": 60000,
      // Line 29a — Totals, column (k) nonpassive income
      "schedule-e.1.line.29a_totals_col_k": 190000,
      // Line 30 — Add columns (h) and (k) of line 29a
      "schedule-e.1.line.30_add_income_columns": 190000,
      // Line 32 — Total partnership and S corporation income or (loss). Combine lines 30 and 31
      "schedule-e.1.line.32_total_partnership_s_corp_income": 190000,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 190000,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 4186135,
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 190000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 4376135,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 66974,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 66974,
    },
  },
  "form-8995-a": {
    engineFields: {
      // Line 2 — Qualified business income from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.2_a": 4119161,
      // Line 3 — Multiply line 2 by 20% (0.20) (Column A)
      "form-8995-a.0.line.3_a": 823832,
      // Line 4 — Allocable share of W-2 wages from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.4_a": 9000000,
      // Line 5 — Multiply line 4 by 50% (0.50) (Column A)
      "form-8995-a.0.line.5_a": 4500000,
      // Line 6 — Multiply line 4 by 25% (0.25) (Column A)
      "form-8995-a.0.line.6_a": 2250000,
      // Line 7 — Allocable share of the unadjusted basis immediately after acquisition (UBIA) of a
      "form-8995-a.0.line.7_a": 48000000,
      // Line 8 — Multiply line 7 by 2.5% (0.025) (Column A)
      "form-8995-a.0.line.8_a": 1200000,
      // Line 9 — Add lines 6 and 8 (Column A)
      "form-8995-a.0.line.9_a": 3450000,
      // Line 10 — Enter the greater of line 5 or line 9 (Column A)
      "form-8995-a.0.line.10_a": 4500000,
      // Line 11 — W-2 wage and UBIA of qualified property limitation. Enter the smaller of line 3
      "form-8995-a.0.line.11_a": 823832,
      // Line 13 — Qualified business income deduction before patron reduction. Enter the greater o
      "form-8995-a.0.line.13_a": 823832,
      // Line 15 — Qualified business income component. Subtract line 14 from line 13 (Column A)
      "form-8995-a.0.line.15_a": 823832,
      // Line 16 — Total qualified business income component. Add all amounts reported on line 15
      "form-8995-a.0.line.16": 823832,
      // Line 27 — Total qualified business income component from all qualified trades, businesses,
      "form-8995-a.1.line.27": 823832,
      // Line 32 — Qualified business income deduction before the income limitation. Add lines 27 a
      "form-8995-a.1.line.32": 823832,
      // Line 33 — Taxable income before qualified business income deduction
      "form-8995-a.1.line.33": 4293411,
      // Line 35 — Subtract line 34 from line 33. If zero or less, enter -0-
      "form-8995-a.1.line.35": 4293411,
      // Line 36 — Income limitation. Multiply line 35 by 20% (0.20)
      "form-8995-a.1.line.36": 858682,
      // Line 37 — Qualified business income deduction before the domestic production activities de
      "form-8995-a.1.line.37": 823832,
      // Line 39 — Total qualified business income deduction. Add lines 37 and 38
      "form-8995-a.1.line.39": 823832,
    },
  },
  "form-8959": {
    engineFields: {
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 8 — Self-employment income from Schedule SE (Form 1040), Part I, line 6
      "form-8959.0.line.8_self_employment_income": 3865896,
      // Line 9 — Enter the following amount for your filing status
      "form-8959.0.line.9_filing_status_threshold_se": 200000,
      // Line 11 — Subtract line 10 from line 9. If zero or less, enter -0-
      "form-8959.0.line.11_threshold_reduced_by_wages": 200000,
      // Line 12 — Subtract line 11 from line 8. If zero or less, enter -0-
      "form-8959.0.line.12_excess_se_income": 3665896,
      // Line 13 — Additional Medicare Tax on self-employment income. Multiply line 12 by 0.9% (0.0
      "form-8959.0.line.13_additional_medicare_tax_se": 32993,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 32993,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 133947,
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 32993,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 166940,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 4376135,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 4376135,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 66974,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 4309161,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 4309161,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 823832,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 839582,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 3469579,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 1240764,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 1240764,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 1240764,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 166940,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 1407704,
      // Line 37 — Amount you owe
      "form-1040.line.37": 1407704,
    },
  },
};

export function colindaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
