/*
 * ordeith — LOCKED expected values, drafted from the engine's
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
  "form-8873": {
    engineFields: {
      // Line 8, column (a) — Lease or rental of qualifying foreign trade property for use by the l
      "form-8873.0.line.8_lease_rental_col_a_dollars": 75000,
      // Line 8, column (b) — Lease or rental of qualifying foreign trade property for use by the l
      "form-8873.0.line.8_lease_rental_col_b_dollars": 75000,
      // Line 11, column (a) — Services related and subsidiary to the lease of qualifying foreign t
      "form-8873.0.line.11_lease_services_col_a_dollars": 15000,
      // Line 11, column (b) — Services related and subsidiary to the lease of qualifying foreign t
      "form-8873.0.line.11_lease_services_col_b_dollars": 15000,
      // Line 12, column (a) — Engineering or architectural services for construction projects outs
      "form-8873.0.line.12_engineering_services_col_a_dollars": 50000,
      // Line 13, column (a) — Managerial services provided to unrelated persons: Foreign Trade Inc
      "form-8873.0.line.13_managerial_services_col_a_dollars": 10000,
      // Line 14, column (b) — Sum of the amounts from lines 6, 9, 12, and 13 of column (a) attribu
      "form-8873.0.line.14_foreign_economic_processes_col_b_dollars": 22500,
      // Line 15, column (a) — Foreign trading gross receipts. Add lines 6 through 13 in column (a)
      "form-8873.0.line.15_foreign_trading_gross_receipts_col_a_dollars": 150000,
      // Line 16, column (b) — Add lines 7 through 14 in column (b) (dollars)
      "form-8873.0.line.16_add_lines_7_to_14_col_b_dollars": 112500,
      // Line 18, column (a) — Subtract line 17h from line 15: Foreign Trade Income (dollars)
      "form-8873.0.line.18_gross_income_col_a_dollars": 150000,
      // Line 18, column (b) — Subtract line 17h from line 16: Foreign Sale and Leasing Income (dol
      "form-8873.0.line.18_gross_income_col_b_dollars": 112500,
      // Line 19, column (a) — Other expenses and deductions: Foreign Trade Income (dollars)
      "form-8873.0.line.19_other_expenses_col_a_dollars": 95000,
      // Line 19, column (b) — Other expenses and deductions: Foreign Sale and Leasing Income (doll
      "form-8873.0.line.19_other_expenses_col_b_dollars": 87500,
      // Line 20, column (a) — Foreign trade income. Subtract line 19 from line 18 (dollars)
      "form-8873.0.line.20_foreign_trade_income_col_a_dollars": 55000,
      // Line 21, column (b) — Foreign sale and leasing income. Subtract line 19 from line 18 (doll
      "form-8873.0.line.21_foreign_sale_leasing_income_col_b_dollars": 25000,
      // Line 37 — Enter your foreign trade income from line 20 (dollars)
      "form-8873.1.line.37_foreign_trade_income_dollars": 55000,
      // Line 38 — Multiply line 37 by 15% (.15) (dollars)
      "form-8873.1.line.38_line_37_times_15_percent_dollars": 8250,
      // Line 39 — Enter your foreign trading gross receipts from line 15 (dollars)
      "form-8873.1.line.39_foreign_trading_gross_receipts_dollars": 150000,
      // Line 40 — Multiply line 39 by 1.2% (.012) (dollars)
      "form-8873.1.line.40_line_39_times_1_2_percent_dollars": 1800,
      // Line 41 — Multiply line 38 by 2.0 (dollars)
      "form-8873.1.line.41_line_38_times_2_dollars": 16500,
      // Line 42 — Enter the smaller of line 40 or line 41 (dollars)
      "form-8873.1.line.42_smaller_of_40_or_41_dollars": 1800,
      // Line 43 — Enter your foreign sale and leasing income from line 21 (dollars)
      "form-8873.1.line.43_foreign_sale_leasing_income_dollars": 25000,
      // Line 44 — Multiply line 43 by 30% (.30) (dollars)
      "form-8873.1.line.44_line_43_times_30_percent_dollars": 7500,
      // Line 45 — Enter the greatest of lines 33, 36, 38, 42, or 44 (dollars)
      "form-8873.1.line.45_greatest_of_33_36_38_42_44_dollars": 8250,
      // Line 47 — Amount from line 19, column (b) if line 44 equals line 45, otherwise column (a)
      "form-8873.1.line.47_amount_from_line_19_dollars": 95000,
      // Line 48 — Multiply line 46 by line 47 (dollars)
      "form-8873.1.line.48_line_46_times_47_dollars": 14250,
      // Line 49 — Add lines 45 and 48 (dollars)
      "form-8873.1.line.49_add_45_and_48_dollars": 22500,
      // Line 50 — Reduction for international boycott operations, illegal bribes, kickbacks, etc.
      "form-8873.1.line.50_boycott_bribes_reduction_dollars": 1250,
      // Line 51 — Qualifying foreign trade income. Subtract line 50 from line 49 (dollars)
      "form-8873.1.line.51_qualifying_foreign_trade_income_dollars": 21250,
      // Line 52 — Extraterritorial income exclusion (net of disallowed deductions). Subtract line
      "form-8873.1.line.52_extraterritorial_income_exclusion_dollars": 7000,
    },
    // Added by hand: the text boxes and the checked boxes of the first copy.
    renderedText: {
      "form-8873.0.header.name": "Ordeith Varrowcombe",
      "form-8873.0.header.identifying_number": "400-00-8873",
      "form-8873.0.line.5a_business_activity_code": "541330",
      "form-8873.0.line.5b_product_or_product_line":
        "Survey equipment leases and engineering services",
      "form-8873.0.line.15_foreign_trading_gross_receipts_col_a_cents": "00",
      "form-8873.1.line.46_ratio_line_45_to_43_or_37": "0.150",
      "form-8873.1.line.52_extraterritorial_income_exclusion_cents": "00",
    },
    renderedBlank: [
      "form-8873.0.line.6_sale_ftp_col_a_dollars",
      "form-8873.0.line.17a_inventory_beginning_col_a_dollars",
      "form-8873.1.line.22_foreign_trading_gross_receipts_dollars",
      "form-8873.1.line.28_overall_profit_percentage",
    ],
    renderedChecked: [
      "form-8873.0.line.1_elect_942a3_exclude_receipts",
      "form-8873.0.line.2_elect_fsc_transactions",
      "form-8873.0.line.4a_foreign_economic_process_excepted",
      "form-8873.0.line.5c_1_a_aggregate_on_form",
    ],
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 190000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 190000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 190000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 190000,
      // Line 11 — Contract labor
      "schedule-c.0.line.11": 60000,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 12000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 8000,
      // Line 24a — Travel and meals: Travel
      "schedule-c.0.line.24a": 9000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 6000,
      // Line 27b — Other expenses (from line 48)
      "schedule-c.0.line.27b": 7000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 102000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 88000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 88000,
      // Part V — Other expenses: amount (row 1)
      "schedule-c.1.line.48_amount_1": 7000,
      // Line 48 — Total other expenses
      "schedule-c.1.line.48": 7000,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 4 — Royalties received (Property A)
      "schedule-e.0.line.4_royalties_received_a": 20000,
      // Line 10 — Legal and other professional fees (Property A)
      "schedule-e.0.line.10_legal_professional_fees_a": 2500,
      // Line 19 — Other (list) (Property A)
      "schedule-e.0.line.19_other_a": 5250,
      // Line 20 — Total expenses. Add lines 5 through 19 (Property A)
      "schedule-e.0.line.20_total_expenses_a": 7750,
      // Line 21 — Subtract line 20 from line 3 (rents) and/or 4 (royalties) (Property A)
      "schedule-e.0.line.21_income_or_loss_a": 12250,
      // Line 23b — Total of all amounts reported on line 4 for all royalty properties
      "schedule-e.0.line.23b_total_royalties": 20000,
      // Line 23e — Total of all amounts reported on line 20 for all properties
      "schedule-e.0.line.23e_total_expenses": 7750,
      // Line 24 — Income. Add positive amounts shown on line 21. Do not include any losses
      "schedule-e.0.line.24_income": 12250,
      // Line 26 — Total rental real estate and royalty income or (loss). Combine lines 24 and 25
      "schedule-e.0.line.26_total_income_or_loss": 12250,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 12250,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 88000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 88000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 81268,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 81268,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 81268,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 10077,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 2357,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 12434,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 6217,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 81783,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 81783,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 81783,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 16357,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 16357,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 78283,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 78283,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 15657,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 15657,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 88000,
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 12250,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 100250,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 6217,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 6217,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 12434,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 12434,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 100250,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 100250,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 6217,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 94033,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 94033,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 15657,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31407,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 62626,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 8692,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 8692,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 8692,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 12434,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 21126,
      // Line 37 — Amount you owe
      "form-1040.line.37": 21126,
    },
  },
};

export function ordeithExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
