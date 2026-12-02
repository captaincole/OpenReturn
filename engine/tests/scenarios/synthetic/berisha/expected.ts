/*
 * berisha — LOCKED expected values, drafted from the engine's
 * output on 2026-12-02 (scripts/draftExpected.ts).
 *
 * UNVERIFIED: no CPA return or filed-return check stands behind these
 * values. They are engine output, checked by hand, so a failure means
 * "the engine changed", not "the engine is wrong".
 *
 * Every value checked by hand against README.md ("Hand check").
 *
 * Edit by hand. Change a value only after you verify it against the form
 * instructions or a filed return (scripts/compareFiled).
 */

import type { ExpectedResults } from "../../../types.js";

const EXPECTED: Record<string, Partial<ExpectedResults>> = {
  "form-8829": {
    engineFields: {
      // Line 1 — Area used regularly and exclusively for business, regularly for daycare, or for s
      "form-8829.0.line.1_business_area": 1320,
      // Line 2 — Total area of home
      "form-8829.0.line.2_total_home_area": 2400,
      // Line 4 — Multiply days used for daycare during year by hours used per day
      "form-8829.0.line.4_daycare_hours_used": 2990,
      // Line 5 — If you started or stopped using your home for daycare during the year, see instru
      "form-8829.0.line.5_daycare_hours_available": 8760,
      // Line 8 — Enter the amount from Schedule C, line 29, plus any gain derived from the busines
      "form-8829.0.line.8_tentative_profit": 8350,
      // Line 15 — Subtract line 14 from line 8. If zero or less, enter -0-
      "form-8829.0.line.15_limit_after_line_14": 8350,
      // Line 16 — Excess mortgage interest, column (b) indirect expenses
      "form-8829.0.line.16_excess_mortgage_interest_col_b": 14200,
      // Line 17 — Excess real estate taxes, column (b) indirect expenses
      "form-8829.0.line.17_excess_real_estate_taxes_col_b": 4800,
      // Line 18 — Insurance, column (b) indirect expenses
      "form-8829.0.line.18_insurance_col_b": 1900,
      // Line 20 — Repairs and maintenance, column (a) direct expenses
      "form-8829.0.line.20_repairs_maintenance_col_a": 205,
      // Line 20 — Repairs and maintenance, column (b) indirect expenses
      "form-8829.0.line.20_repairs_maintenance_col_b": 1200,
      // Line 21 — Utilities, column (b) indirect expenses
      "form-8829.0.line.21_utilities_col_b": 4600,
      // Line 23 — Add lines 16 through 22, column (a) direct expenses
      "form-8829.0.line.23_total_lines_16_22_col_a": 205,
      // Line 23 — Add lines 16 through 22, column (b) indirect expenses
      "form-8829.0.line.23_total_lines_16_22_col_b": 26700,
      // Line 24 — Multiply line 23, column (b), by line 7
      "form-8829.0.line.24_indirect_operating_share": 5012,
      // Line 25 — Carryover of prior year operating expenses
      "form-8829.0.line.25_operating_expense_carryover": 350,
      // Line 26 — Add line 23, column (a), line 24, and line 25
      "form-8829.0.line.26_total_operating_expenses": 5567,
      // Line 27 — Allowable operating expenses. Enter the smaller of line 15 or line 26
      "form-8829.0.line.27_allowable_operating_expenses": 5567,
      // Line 28 — Limit on excess casualty losses and depreciation. Subtract line 27 from line 15
      "form-8829.0.line.28_casualty_depreciation_limit": 2783,
      // Line 30 — Depreciation of your home from line 42
      "form-8829.0.line.30_home_depreciation": 1155,
      // Line 31 — Carryover of prior year excess casualty losses and depreciation
      "form-8829.0.line.31_casualty_depreciation_carryover": 2100,
      // Line 32 — Add lines 29 through 31
      "form-8829.0.line.32_total_lines_29_31": 3255,
      // Line 33 — Allowable excess casualty losses and depreciation. Enter the smaller of line 28
      "form-8829.0.line.33_allowable_casualty_depreciation": 2783,
      // Line 34 — Add lines 14, 27, and 33
      "form-8829.0.line.34_total_lines_14_27_33": 8350,
      // Line 36 — Allowable expenses for business use of your home. Subtract line 35 from line 34
      "form-8829.0.line.36_allowable_expenses": 8350,
      // Line 37 — Enter the smaller of your home’s adjusted basis or its fair market value
      "form-8829.0.line.37_home_basis_or_fmv": 310000,
      // Line 38 — Value of land included on line 37
      "form-8829.0.line.38_land_value": 70000,
      // Line 39 — Basis of building. Subtract line 38 from line 37
      "form-8829.0.line.39_building_basis": 240000,
      // Line 40 — Business basis of building. Multiply line 39 by line 7
      "form-8829.0.line.40_business_basis_building": 45048,
      // Line 42 — Depreciation allowable. Multiply line 40 by line 41
      "form-8829.0.line.42_depreciation_allowable": 1155,
      // Line 44 — Excess casualty losses and depreciation. Subtract line 33 from line 32. If less
      "form-8829.0.line.44_casualty_depreciation_carryover_2026": 472,
      // Line 43 — all operating expenses are allowed (line 26 = line 27): checked by hand.
      "form-8829.0.line.43_operating_expense_carryover_2026": 0,
    },
    renderedText: {
      // 1,320 / 2,400.
      "form-8829.0.line.3_business_percentage": "55.00",
      // 2,990 / 8,760 = 0.34132, after the printed decimal point.
      "form-8829.0.line.6_daycare_decimal": "3413",
      // 55% × 0.34132 = 18.77% (DECISIONS.md 8829-1: the unrounded hours share).
      "form-8829.0.line.7_business_percentage": "18.77",
      // First used for business in March 2019: "before 2025 ... 2.564%".
      "form-8829.0.line.41_depreciation_percentage": "2.564",
    },
    renderedBlank: [
      // The standard deduction: no casualty, mortgage interest or real estate taxes on lines 9–14.
      "form-8829.0.line.9_casualty_losses_col_b",
      "form-8829.0.line.10_mortgage_interest_col_b",
      "form-8829.0.line.11_real_estate_taxes_col_b",
      "form-8829.0.line.13_indirect_business_share",
      "form-8829.0.line.14_direct_plus_line_13",
      "form-8829.0.line.35_casualty_loss_portion",
    ],
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 26000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 26000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 26000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 26000,
      // Line 8 — Advertising
      "schedule-c.0.line.8": 300,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 6200,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 250,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 1100,
      // Line 27b — Other expenses (from line 48)
      "schedule-c.0.line.27b": 9800,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 17650,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 8350,
      // Line 30 — Expenses for business use of your home
      "schedule-c.0.line.30": 8350,
      // Line 31 — line 29 less line 30: the Form 8829 limit leaves no profit (checked by hand).
      "schedule-c.0.line.31": 0,
      // Part V — Other expenses: amount (row 1)
      "schedule-c.1.line.48_amount_1": 9800,
      // Line 48 — Total other expenses
      "schedule-c.1.line.48": 9800,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 2650,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 2650,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 530,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 18400,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 18400,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 18400,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 18400,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 18400,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 2650,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 266,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 266,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 266,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 266,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 950,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 950,
      // Line 27a — Earned income credit (EIC)
      "form-1040.line.27a": 52,
      // Line 32 — Add lines 27a, 28, 29, 30, and 31. Total other payments and refundable credits
      "form-1040.line.32": 52,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 1002,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 736,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 736,
    },
  },
};

export function berishaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
