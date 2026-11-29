/*
 * delana — LOCKED expected values, drafted from the engine's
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
      "form-8990.0.line.1_current_year_business_interest": 1100000,
      // Line 4 — Floor plan financing interest expense
      "form-8990.0.line.4_floor_plan_financing_interest": 100000,
      // Line 5 — Total business interest expense. Add lines 1 through 4
      "form-8990.0.line.5_total_business_interest_expense": 1200000,
      // Line 6 — Tentative taxable income
      "form-8990.0.line.6_tentative_taxable_income": 9079964,
      // Line 7 — Any item of loss or deduction that is not properly allocable to a trade or busine
      "form-8990.0.line.7_nonbusiness_loss_deduction": 15750,
      // Line 8 — Any business interest expense not from a pass-through entity
      "form-8990.0.line.8_interest_expense_not_passthrough": 1200000,
      // Line 10 — Amount of any qualified business income deduction allowed under section 199A
      "form-8990.0.line.10_qualified_business_income_deduction": 2255178,
      // Line 11 — Deduction allowable for depreciation, amortization, or depletion attributable to
      "form-8990.0.line.11_depreciation_amortization_depletion": 5000000,
      // Line 14 — Total current year partner's excess taxable income (Schedule A, line 44, column
      "form-8990.0.line.14_partner_excess_taxable_income": 50000,
      // Line 15 — Total current year S corporation shareholder's excess taxable income (Schedule B
      "form-8990.0.line.15_s_corp_shareholder_excess_taxable_income": 40000,
      // Line 16 — Total. Add lines 7 through 15
      "form-8990.0.line.16_total_additions": 8560928,
      // Line 17 — Any item of income or gain that is not properly allocable to a trade or business
      "form-8990.0.line.17_nonbusiness_income_gain": 25000,
      // Line 18 — Any business interest income not from a pass-through entity
      "form-8990.0.line.18_interest_income_not_passthrough": 40000,
      // Line 19 — Amount of any income or gain items from a pass-through entity
      "form-8990.0.line.19_passthrough_income_gain_items": 50000,
      // Line 20 — Other reductions
      "form-8990.0.line.20_other_reductions": 100000,
      // Line 21 — Total. Combine lines 17 through 20
      "form-8990.0.line.21_total_reductions": 215000,
      // Line 22 — Adjusted taxable income. Combine lines 6, 16, and 21
      "form-8990.0.line.22_adjusted_taxable_income": 17425892,
      // Line 23 — Current year business interest income
      "form-8990.1.line.23_current_business_interest_income": 40000,
      // Line 24 — Excess business interest income from pass-through entities (total of Schedule A,
      "form-8990.1.line.24_passthrough_excess_interest_income": 7000,
      // Line 25 — Total. Add lines 23 and 24
      "form-8990.1.line.25_total_business_interest_income": 47000,
      // Line 26 — Multiply the adjusted taxable income from line 22 by the applicable percentage
      "form-8990.1.line.26_ati_times_applicable_percentage": 5227768,
      // Line 27 — Business interest income (line 25)
      "form-8990.1.line.27_business_interest_income": 47000,
      // Line 28 — Floor plan financing interest expense (line 4)
      "form-8990.1.line.28_floor_plan_financing_interest": 100000,
      // Line 29 — Total. Add lines 26, 27, and 28
      "form-8990.1.line.29_total_interest_limitation": 5374768,
      // Line 30 — Total current year business interest expense deduction
      "form-8990.1.line.30_allowed_interest_expense_deduction": 1200000,
      // Line 31 — verified zero: line 29 ($5,374,768) is more than line 5 ($1,200,000), so "-0-"
      "form-8990.1.line.31_disallowed_business_interest_expense": 0,
      // Line 43 — Schedule A, row 1 — (f) Current year excess taxable income
      "form-8990.2.line.43_partnership_row1_current_excess_taxable_income_col_f": 50000,
      // Line 43 — Schedule A, row 1 — (g) Current year excess business interest income
      "form-8990.2.line.43_partnership_row1_current_excess_interest_income_col_g": 5000,
      // Line 44 — Schedule A total — (f) Current year excess taxable income
      "form-8990.2.line.44_partnership_total_current_excess_taxable_income_col_f": 50000,
      // Line 44 — Schedule A total — (g) Current year excess business interest income
      "form-8990.2.line.44_partnership_total_current_excess_interest_income_col_g": 5000,
      // Line 45 — Schedule B, row 1 — (c) Current year excess taxable income
      "form-8990.2.line.45_s_corp_row1_current_excess_taxable_income_col_c": 40000,
      // Line 45 — Schedule B, row 1 — (d) Current year excess business interest income
      "form-8990.2.line.45_s_corp_row1_current_excess_interest_income_col_d": 2000,
      // Line 46 — Schedule B total — (c) Current year excess taxable income
      "form-8990.2.line.46_s_corp_total_current_excess_taxable_income_col_c": 40000,
      // Line 46 — Schedule B total — (d) Current year excess business interest income
      "form-8990.2.line.46_s_corp_total_current_excess_interest_income_col_d": 2000,
    },
  },
  "schedule-b": {
    engineFields: {
      // Line 1 — Amount (row 1)
      "schedule-b.0.line.1_amount_1": 25000,
      // Line 2 — Add the amounts on line 1
      "schedule-b.0.line.2_total_interest": 25000,
      // Line 4 — Subtract line 3 from line 2. Enter the result here and on Form 1040 or 1040-SR, l
      "schedule-b.0.line.4_taxable_interest": 25000,
    },
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 31500000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 31500000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 31500000,
      // Line 6 — Other income, including federal and state gasoline or fuel tax credit or refund
      "schedule-c.0.line.6": 40000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 31540000,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 1500000,
      // Line 21 — Repairs and maintenance
      "schedule-c.0.line.21": 2500000,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 600000,
      // Line 13 — Depreciation and section 179 expense deduction (not included in Part III)
      "schedule-c.0.line.13": 5000000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 1000000,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 300000,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 8000000,
      // Line 16a — Interest: Mortgage (paid to banks, etc.)
      "schedule-c.0.line.16a": 300000,
      // Line 16b — Interest: Other
      "schedule-c.0.line.16b": 900000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 20100000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 11440000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 11440000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 11440000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 11440000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 10564840,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 10564840,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 10564840,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 21836,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 306380,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 328216,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 164108,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 28 row A — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_a_col_k_nonpassive_income": 30000,
      // Line 28 row B — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_b_col_k_nonpassive_income": 20000,
      // Line 29a — Totals, column (k) nonpassive income
      "schedule-e.1.line.29a_totals_col_k": 50000,
      // Line 30 — Add columns (h) and (k) of line 29a
      "schedule-e.1.line.30_add_income_columns": 50000,
      // Line 32 — Total partnership and S corporation income or (loss). Combine lines 30 and 31
      "schedule-e.1.line.32_total_partnership_s_corp_income": 50000,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 50000,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 11440000,
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 50000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 11490000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 164108,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 164108,
    },
  },
  "form-8995-a": {
    engineFields: {
      // Line 2 — Qualified business income from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.2_a": 11275892,
      // Line 3 — Multiply line 2 by 20% (0.20) (Column A)
      "form-8995-a.0.line.3_a": 2255178,
      // Line 4 — Allocable share of W-2 wages from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.4_a": 8000000,
      // Line 5 — Multiply line 4 by 50% (0.50) (Column A)
      "form-8995-a.0.line.5_a": 4000000,
      // Line 6 — Multiply line 4 by 25% (0.25) (Column A)
      "form-8995-a.0.line.6_a": 2000000,
      // Line 7 — Allocable share of the unadjusted basis immediately after acquisition (UBIA) of a
      "form-8995-a.0.line.7_a": 30000000,
      // Line 8 — Multiply line 7 by 2.5% (0.025) (Column A)
      "form-8995-a.0.line.8_a": 750000,
      // Line 9 — Add lines 6 and 8 (Column A)
      "form-8995-a.0.line.9_a": 2750000,
      // Line 10 — Enter the greater of line 5 or line 9 (Column A)
      "form-8995-a.0.line.10_a": 4000000,
      // Line 11 — W-2 wage and UBIA of qualified property limitation. Enter the smaller of line 3
      "form-8995-a.0.line.11_a": 2255178,
      // Line 13 — Qualified business income deduction before patron reduction. Enter the greater o
      "form-8995-a.0.line.13_a": 2255178,
      // Line 15 — Qualified business income component. Subtract line 14 from line 13 (Column A)
      "form-8995-a.0.line.15_a": 2255178,
      // Line 16 — Total qualified business income component. Add all amounts reported on line 15
      "form-8995-a.0.line.16": 2255178,
      // Line 27 — Total qualified business income component from all qualified trades, businesses,
      "form-8995-a.1.line.27": 2255178,
      // Line 32 — Qualified business income deduction before the income limitation. Add lines 27 a
      "form-8995-a.1.line.32": 2255178,
      // Line 33 — Taxable income before qualified business income deduction
      "form-8995-a.1.line.33": 11335142,
      // Line 35 — Subtract line 34 from line 33. If zero or less, enter -0-
      "form-8995-a.1.line.35": 11335142,
      // Line 36 — Income limitation. Multiply line 35 by 20% (0.20)
      "form-8995-a.1.line.36": 2267028,
      // Line 37 — Qualified business income deduction before the domestic production activities de
      "form-8995-a.1.line.37": 2255178,
      // Line 39 — Total qualified business income deduction. Add lines 37 and 38
      "form-8995-a.1.line.39": 2255178,
    },
  },
  "form-8959": {
    engineFields: {
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 8 — Self-employment income from Schedule SE (Form 1040), Part I, line 6
      "form-8959.0.line.8_self_employment_income": 10564840,
      // Line 9 — Enter the following amount for your filing status
      "form-8959.0.line.9_filing_status_threshold_se": 200000,
      // Line 11 — Subtract line 10 from line 9. If zero or less, enter -0-
      "form-8959.0.line.11_threshold_reduced_by_wages": 200000,
      // Line 12 — Subtract line 11 from line 8. If zero or less, enter -0-
      "form-8959.0.line.12_excess_se_income": 10364840,
      // Line 13 — Additional Medicare Tax on self-employment income. Multiply line 12 by 0.9% (0.0
      "form-8959.0.line.13_additional_medicare_tax_se": 93284,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 93284,
    },
  },
  "form-8960": {
    engineFields: {
      // Line 1 — Taxable interest (see instructions)
      "form-8960.0.line.1": 25000,
      // Line 4a — Rental real estate, royalties, partnerships, S corporations, trusts, trades or b
      "form-8960.0.line.4a": 11490000,
      // Line 4b — Adjustment for net income or loss derived in the ordinary course of a non-sectio
      "form-8960.0.line.4b": -11490000,
      // Line 8 — Total investment income. Combine lines 1, 2, 3, 4c, 5d, 6, and 7
      "form-8960.0.line.8": 25000,
      // Line 12 — Net investment income. Subtract Part II, line 11, from Part I, line 8. If zero o
      "form-8960.0.line.12": 25000,
      // Line 13 — Modified adjusted gross income (see instructions)
      "form-8960.0.line.13": 11350892,
      // Line 14 — Threshold based on filing status (see instructions)
      "form-8960.0.line.14": 200000,
      // Line 15 — Subtract line 14 from line 13. If zero or less, enter -0-
      "form-8960.0.line.15": 11150892,
      // Line 16 — Enter the smaller of line 12 or line 15
      "form-8960.0.line.16": 25000,
      // Line 17 — Net investment income tax for individuals. Multiply line 16 by 3.8% (0.038)
      "form-8960.0.line.17": 950,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 328216,
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 93284,
      // Line 12 — Net investment income tax. Attach Form 8960
      "schedule-2.0.line.12_net_investment_income_tax": 950,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 422450,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 2b — Taxable interest
      "form-1040.line.2b": 25000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 11490000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 11515000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 164108,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 11350892,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 11350892,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 2255178,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 2270928,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 9079964,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 3316607,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 3316607,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 3316607,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 422450,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 3739057,
      // Line 37 — Amount you owe
      "form-1040.line.37": 3739057,
    },
  },
};

export function delanaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
