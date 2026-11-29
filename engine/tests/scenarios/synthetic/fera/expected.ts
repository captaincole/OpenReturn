/*
 * fera — LOCKED expected values, drafted from the engine's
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
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 420000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 420000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 420000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 420000,
      // Line 8 — Advertising
      "schedule-c.0.line.8": 6000,
      // Line 18 — Office expense
      "schedule-c.0.line.18": 7400,
      // Line 11 — Contract labor
      "schedule-c.0.line.11": 52600,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 36000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 3100,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 5200,
      // Line 24a — Travel and meals: Travel
      "schedule-c.0.line.24a": 18800,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 9500,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 2400,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 52000,
      // Line 17 — Legal and professional services
      "schedule-c.0.line.17": 12000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 205000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 215000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 215000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 215000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 215000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 198553,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 198553,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 198553,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 21836,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 5758,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 27594,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 13797,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 28 row A — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_a_col_k_nonpassive_income": 38400,
      // Line 28 row B — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_b_col_k_nonpassive_income": 12600,
      // Line 29a — Totals, column (k) nonpassive income
      "schedule-e.1.line.29a_totals_col_k": 51000,
      // Line 30 — Add columns (h) and (k) of line 29a
      "schedule-e.1.line.30_add_income_columns": 51000,
      // Line 32 — Total partnership and S corporation income or (loss). Combine lines 30 and 31
      "schedule-e.1.line.32_total_partnership_s_corp_income": 51000,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 51000,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 215000,
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 51000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 266000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 13797,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 13797,
    },
  },
  "form-8995-a-schedule-a": {
    engineFields: {
      // Line 2, column A — Qualified business income or (loss) from the trade or business
      "form-8995-a-schedule-a.0.line.2_qualified_business_income_col_a": 201203,
      // Line 2, column B — Qualified business income or (loss) from the trade or business
      "form-8995-a-schedule-a.0.line.2_qualified_business_income_col_b": 38400,
      // Line 2, column C — Qualified business income or (loss) from the trade or business
      "form-8995-a-schedule-a.0.line.2_qualified_business_income_col_c": 12600,
      // Line 3, column A — Allocable share of W-2 wages from the trade or business
      "form-8995-a-schedule-a.0.line.3_allocable_w2_wages_col_a": 52000,
      // Line 3, column B — Allocable share of W-2 wages from the trade or business
      "form-8995-a-schedule-a.0.line.3_allocable_w2_wages_col_b": 92000,
      // Line 3, column C — Allocable share of W-2 wages from the trade or business
      "form-8995-a-schedule-a.0.line.3_allocable_w2_wages_col_c": 8000,
      // Line 4, column A — Allocable share of the unadjusted basis immediately after acquisition (
      "form-8995-a-schedule-a.0.line.4_allocable_ubia_col_a": 48000,
      // Line 4, column B — Allocable share of the unadjusted basis immediately after acquisition (
      "form-8995-a-schedule-a.0.line.4_allocable_ubia_col_b": 210000,
      // Line 4, column C — Allocable share of the unadjusted basis immediately after acquisition (
      "form-8995-a-schedule-a.0.line.4_allocable_ubia_col_c": 5000,
      // Line 5 — Taxable income before qualified business income deduction
      "form-8995-a-schedule-a.0.line.5_taxable_income_before_qbid": 236453,
      // Line 6 — Threshold. Enter $197,300 ($394,600 if married filing jointly)
      "form-8995-a-schedule-a.0.line.6_threshold": 197300,
      // Line 7 — Subtract line 6 from line 5
      "form-8995-a-schedule-a.0.line.7_taxable_income_over_threshold": 39153,
      // Line 8 — Phase-in range. Enter $50,000 ($100,000 if married filing jointly)
      "form-8995-a-schedule-a.0.line.8_phase_in_range": 50000,
      // Line 11, column A — Applicable percentage of qualified business income or (loss). Multiply
      "form-8995-a-schedule-a.0.line.11_applicable_pct_qbi_col_a": 43649,
      // Line 11, column B — Applicable percentage of qualified business income or (loss). Multiply
      "form-8995-a-schedule-a.0.line.11_applicable_pct_qbi_col_b": 8331,
      // Line 11, column C — Applicable percentage of qualified business income or (loss). Multiply
      "form-8995-a-schedule-a.0.line.11_applicable_pct_qbi_col_c": 2733,
      // Line 12, column A — Applicable percentage of W-2 wages. Multiply line 3 by line 10
      "form-8995-a-schedule-a.0.line.12_applicable_pct_w2_wages_col_a": 11281,
      // Line 12, column B — Applicable percentage of W-2 wages. Multiply line 3 by line 10
      "form-8995-a-schedule-a.0.line.12_applicable_pct_w2_wages_col_b": 19958,
      // Line 12, column C — Applicable percentage of W-2 wages. Multiply line 3 by line 10
      "form-8995-a-schedule-a.0.line.12_applicable_pct_w2_wages_col_c": 1736,
      // Line 13, column A — Applicable percentage of the UBIA of qualified property. Multiply line
      "form-8995-a-schedule-a.0.line.13_applicable_pct_ubia_col_a": 10413,
      // Line 13, column B — Applicable percentage of the UBIA of qualified property. Multiply line
      "form-8995-a-schedule-a.0.line.13_applicable_pct_ubia_col_b": 45557,
      // Line 13, column C — Applicable percentage of the UBIA of qualified property. Multiply line
      "form-8995-a-schedule-a.0.line.13_applicable_pct_ubia_col_c": 1085,
    },
    renderedText: {
      // Line 9 — Divide line 7 by line 8: 39,153 / 50,000, five places
      "form-8995-a-schedule-a.0.line.9_phase_in_ratio": "0.78306",
      // Line 10 — Applicable percentage: 100% less line 9
      "form-8995-a-schedule-a.0.line.10_applicable_percentage": "21.694",
      "form-8995-a-schedule-a.0.line.1a_trade_business_name_col_a": "Talvenor Strategy Advisors",
      "form-8995-a-schedule-a.0.line.1a_trade_business_name_col_c":
        "Hill Country Wealth Partners, Inc.",
    },
  },
  "form-8995-a": {
    engineFields: {
      // Line 2 — Qualified business income from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.2_a": 43649,
      // Line 2 — Qualified business income from the trade, business, or aggregation (Column B)
      "form-8995-a.0.line.2_b": 8331,
      // Line 2 — Qualified business income from the trade, business, or aggregation (Column C)
      "form-8995-a.0.line.2_c": 2733,
      // Line 3 — Multiply line 2 by 20% (0.20) (Column A)
      "form-8995-a.0.line.3_a": 8730,
      // Line 3 — Multiply line 2 by 20% (0.20) (Column B)
      "form-8995-a.0.line.3_b": 1666,
      // Line 3 — Multiply line 2 by 20% (0.20) (Column C)
      "form-8995-a.0.line.3_c": 547,
      // Line 4 — Allocable share of W-2 wages from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.4_a": 11281,
      // Line 4 — Allocable share of W-2 wages from the trade, business, or aggregation (Column B)
      "form-8995-a.0.line.4_b": 19958,
      // Line 4 — Allocable share of W-2 wages from the trade, business, or aggregation (Column C)
      "form-8995-a.0.line.4_c": 1736,
      // Line 5 — Multiply line 4 by 50% (0.50) (Column A)
      "form-8995-a.0.line.5_a": 5641,
      // Line 5 — Multiply line 4 by 50% (0.50) (Column B)
      "form-8995-a.0.line.5_b": 9979,
      // Line 5 — Multiply line 4 by 50% (0.50) (Column C)
      "form-8995-a.0.line.5_c": 868,
      // Line 6 — Multiply line 4 by 25% (0.25) (Column A)
      "form-8995-a.0.line.6_a": 2820,
      // Line 6 — Multiply line 4 by 25% (0.25) (Column B)
      "form-8995-a.0.line.6_b": 4990,
      // Line 6 — Multiply line 4 by 25% (0.25) (Column C)
      "form-8995-a.0.line.6_c": 434,
      // Line 7 — Allocable share of the unadjusted basis immediately after acquisition (UBIA) of a
      "form-8995-a.0.line.7_a": 10413,
      // Line 7 — Allocable share of the unadjusted basis immediately after acquisition (UBIA) of a
      "form-8995-a.0.line.7_b": 45557,
      // Line 7 — Allocable share of the unadjusted basis immediately after acquisition (UBIA) of a
      "form-8995-a.0.line.7_c": 1085,
      // Line 8 — Multiply line 7 by 2.5% (0.025) (Column A)
      "form-8995-a.0.line.8_a": 260,
      // Line 8 — Multiply line 7 by 2.5% (0.025) (Column B)
      "form-8995-a.0.line.8_b": 1139,
      // Line 8 — Multiply line 7 by 2.5% (0.025) (Column C)
      "form-8995-a.0.line.8_c": 27,
      // Line 9 — Add lines 6 and 8 (Column A)
      "form-8995-a.0.line.9_a": 3080,
      // Line 9 — Add lines 6 and 8 (Column B)
      "form-8995-a.0.line.9_b": 6129,
      // Line 9 — Add lines 6 and 8 (Column C)
      "form-8995-a.0.line.9_c": 461,
      // Line 10 — Enter the greater of line 5 or line 9 (Column A)
      "form-8995-a.0.line.10_a": 5641,
      // Line 10 — Enter the greater of line 5 or line 9 (Column B)
      "form-8995-a.0.line.10_b": 9979,
      // Line 10 — Enter the greater of line 5 or line 9 (Column C)
      "form-8995-a.0.line.10_c": 868,
      // Line 11 — W-2 wage and UBIA of qualified property limitation. Enter the smaller of line 3
      "form-8995-a.0.line.11_a": 5641,
      // Line 11 — W-2 wage and UBIA of qualified property limitation. Enter the smaller of line 3
      "form-8995-a.0.line.11_b": 1666,
      // Line 11 — W-2 wage and UBIA of qualified property limitation. Enter the smaller of line 3
      "form-8995-a.0.line.11_c": 547,
      // Line 12 — Phased-in reduction. Enter the amount from line 26, if any (Column A)
      "form-8995-a.0.line.12_a": 6311,
      // Line 13 — Qualified business income deduction before patron reduction. Enter the greater o
      "form-8995-a.0.line.13_a": 6311,
      // Line 13 — Qualified business income deduction before patron reduction. Enter the greater o
      "form-8995-a.0.line.13_b": 1666,
      // Line 13 — Qualified business income deduction before patron reduction. Enter the greater o
      "form-8995-a.0.line.13_c": 547,
      // Line 15 — Qualified business income component. Subtract line 14 from line 13 (Column A)
      "form-8995-a.0.line.15_a": 6311,
      // Line 15 — Qualified business income component. Subtract line 14 from line 13 (Column B)
      "form-8995-a.0.line.15_b": 1666,
      // Line 15 — Qualified business income component. Subtract line 14 from line 13 (Column C)
      "form-8995-a.0.line.15_c": 547,
      // Line 16 — Total qualified business income component. Add all amounts reported on line 15
      "form-8995-a.0.line.16": 8524,
      // Line 17 — Enter the amounts from line 3, Column A
      "form-8995-a.1.line.17_a": 8730,
      // Line 18 — Enter the amounts from line 10, Column A
      "form-8995-a.1.line.18_a": 5641,
      // Line 19 — Subtract line 18 from line 17, Column A
      "form-8995-a.1.line.19_a": 3089,
      // Line 20 — Taxable income before qualified business income deduction
      "form-8995-a.1.line.20": 236453,
      // Line 21 — Threshold. Enter $197,300 ($394,600 if married filing jointly)
      "form-8995-a.1.line.21": 197300,
      // Line 22 — Subtract line 21 from line 20
      "form-8995-a.1.line.22": 39153,
      // Line 23 — Phase-in range. Enter $50,000 ($100,000 if married filing jointly)
      "form-8995-a.1.line.23": 50000,
      // Line 25 — Total phase-in reduction. Multiply line 19 by line 24, Column A
      "form-8995-a.1.line.25_a": 2419,
      // Line 26 — Qualified business income after phase-in reduction, Column A
      "form-8995-a.1.line.26_a": 6311,
      // Line 27 — Total qualified business income component from all qualified trades, businesses,
      "form-8995-a.1.line.27": 8524,
      // Line 32 — Qualified business income deduction before the income limitation. Add lines 27 a
      "form-8995-a.1.line.32": 8524,
      // Line 33 — Taxable income before qualified business income deduction
      "form-8995-a.1.line.33": 236453,
      // Line 35 — Subtract line 34 from line 33. If zero or less, enter -0-
      "form-8995-a.1.line.35": 236453,
      // Line 36 — Income limitation. Multiply line 35 by 20% (0.20)
      "form-8995-a.1.line.36": 47291,
      // Line 37 — Qualified business income deduction before the domestic production activities de
      "form-8995-a.1.line.37": 8524,
      // Line 39 — Total qualified business income deduction. Add lines 37 and 38
      "form-8995-a.1.line.39": 8524,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 27594,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 27594,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 266000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 266000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 13797,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 252203,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 252203,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 8524,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 24274,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 227929,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 50000,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 50000,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 50000,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 27594,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 77594,
      // Line 26 — 2025 estimated tax payments and amount applied from 2024 return
      "form-1040.line.26": 74000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 74000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 3594,
    },
  },
};

export function feraExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
