/*
 * coiren — LOCKED expected values, drafted from the engine's
 * output on 2026-11-30 (scripts/draftExpected.ts).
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
  "form-7203": {
    engineFields: {
      // Line 1 — Stock basis at the beginning of the corporation's tax year
      "form-7203.0.line.1_stock_basis_beginning": 30000,
      // Line 2 — Basis from any capital contributions made or additional stock acquired during the
      "form-7203.0.line.2_capital_contributions_additional_stock": 5000,
      // Line 3d — Interest income
      "form-7203.0.line.3d_interest_income": 600,
      // Line 3e — Ordinary dividends
      "form-7203.0.line.3e_ordinary_dividends": 400,
      // Line 3k — Tax-exempt income
      "form-7203.0.line.3k_tax_exempt_income": 200,
      // Line 3m — Other items that increase stock basis
      "form-7203.0.line.3m_other_items_increase_basis": 250,
      // Line 4 — Add lines 3a through 3m
      "form-7203.0.line.4_total_basis_increases": 1450,
      // Line 5 — Stock basis before distributions. Add lines 1, 2, and 4
      "form-7203.0.line.5_stock_basis_before_distributions": 36450,
      // Line 6 — Distributions (excluding dividend distributions)
      "form-7203.0.line.6_distributions": 5000,
      // Line 7 — Stock basis after distributions. Subtract line 6 from line 5
      "form-7203.0.line.7_stock_basis_after_distributions": 31450,
      // Line 8a — Nondeductible expenses
      "form-7203.0.line.8a_nondeductible_expenses": 700,
      // Line 9 — Add lines 8a through 8c
      "form-7203.0.line.9_total_basis_decreases": 700,
      // Line 10 — Stock basis before loss and deduction items. Subtract line 9 from line 7
      "form-7203.0.line.10_stock_basis_before_loss_items": 30750,
      // Line 11 — Allowable loss and deduction items. Enter the amount from line 47, column (c)
      "form-7203.0.line.11_allowable_loss_deduction_items": 30750,
      // Line 13 — Other items that decrease stock basis
      "form-7203.0.line.13_other_items_decrease_basis": 400,
      // Line 14 — Add lines 11, 12, and 13
      "form-7203.0.line.14_total_loss_restoration_other": 31150,
      // Line 16 — Loan balance at the beginning of the corporation's tax year — (a) Debt 1
      "form-7203.0.line.16_loan_balance_beginning_col_a": 20000,
      // Line 16 — Loan balance at the beginning of the corporation's tax year — (b) Debt 2
      "form-7203.0.line.16_loan_balance_beginning_col_b": 10000,
      // Line 16 — Loan balance at the beginning of the corporation's tax year — (c) Debt 3
      "form-7203.0.line.16_loan_balance_beginning_col_c": 3000,
      // Line 16 — Loan balance at the beginning of the corporation's tax year — (d) Total
      "form-7203.0.line.16_loan_balance_beginning_col_d": 33000,
      // Line 17 — Additional loans — (c) Debt 3
      "form-7203.0.line.17_additional_loans_col_c": 2000,
      // Line 17 — Additional loans — (d) Total
      "form-7203.0.line.17_additional_loans_col_d": 2000,
      // Line 18 — Loan balance before repayment. Add lines 16 and 17 — (a) Debt 1
      "form-7203.0.line.18_loan_balance_before_repayment_col_a": 20000,
      // Line 18 — Loan balance before repayment. Add lines 16 and 17 — (b) Debt 2
      "form-7203.0.line.18_loan_balance_before_repayment_col_b": 10000,
      // Line 18 — Loan balance before repayment. Add lines 16 and 17 — (c) Debt 3
      "form-7203.0.line.18_loan_balance_before_repayment_col_c": 5000,
      // Line 18 — Loan balance before repayment. Add lines 16 and 17 — (d) Total
      "form-7203.0.line.18_loan_balance_before_repayment_col_d": 35000,
      // Line 19 — Principal portion of debt repayment (this line doesn't include interest) — (a) D
      "form-7203.0.line.19_principal_debt_repayment_col_a": 6000,
      // Line 19 — Principal portion of debt repayment (this line doesn't include interest) — (d) T
      "form-7203.0.line.19_principal_debt_repayment_col_d": 6000,
      // Line 20 — Loan balance at the end of the corporation's tax year. Subtract line 19 from lin
      "form-7203.0.line.20_loan_balance_end_col_a": 14000,
      // Line 20 — Loan balance at the end of the corporation's tax year. Subtract line 19 from lin
      "form-7203.0.line.20_loan_balance_end_col_b": 10000,
      // Line 20 — Loan balance at the end of the corporation's tax year. Subtract line 19 from lin
      "form-7203.0.line.20_loan_balance_end_col_c": 5000,
      // Line 20 — Loan balance at the end of the corporation's tax year. Subtract line 19 from lin
      "form-7203.0.line.20_loan_balance_end_col_d": 29000,
      // Line 21 — Debt basis at the beginning of the corporation's tax year — (a) Debt 1
      "form-7203.1.line.21_debt_basis_beginning_col_a": 20000,
      // Line 21 — Debt basis at the beginning of the corporation's tax year — (b) Debt 2
      "form-7203.1.line.21_debt_basis_beginning_col_b": 4000,
      // Line 21 — Debt basis at the beginning of the corporation's tax year — (c) Debt 3
      "form-7203.1.line.21_debt_basis_beginning_col_c": 3000,
      // Line 21 — Debt basis at the beginning of the corporation's tax year — (d) Total
      "form-7203.1.line.21_debt_basis_beginning_col_d": 27000,
      // Line 22 — Enter the amount, if any, from line 17 — (c) Debt 3
      "form-7203.1.line.22_amount_from_line_17_col_c": 2000,
      // Line 22 — Enter the amount, if any, from line 17 — (d) Total
      "form-7203.1.line.22_amount_from_line_17_col_d": 2000,
      // Line 24 — Debt basis before repayment. Add lines 21, 22, and 23 — (a) Debt 1
      "form-7203.1.line.24_debt_basis_before_repayment_col_a": 20000,
      // Line 24 — Debt basis before repayment. Add lines 21, 22, and 23 — (b) Debt 2
      "form-7203.1.line.24_debt_basis_before_repayment_col_b": 4000,
      // Line 24 — Debt basis before repayment. Add lines 21, 22, and 23 — (c) Debt 3
      "form-7203.1.line.24_debt_basis_before_repayment_col_c": 5000,
      // Line 24 — Debt basis before repayment. Add lines 21, 22, and 23 — (d) Total
      "form-7203.1.line.24_debt_basis_before_repayment_col_d": 29000,
      // Line 26 — Nontaxable debt repayment. Multiply line 25 by line 19 — (a) Debt 1
      "form-7203.1.line.26_nontaxable_debt_repayment_col_a": 6000,
      // Line 26 — Nontaxable debt repayment. Multiply line 25 by line 19 — (d) Total
      "form-7203.1.line.26_nontaxable_debt_repayment_col_d": 6000,
      // Line 27 — Debt basis before nondeductible expenses and losses. Subtract line 26 from line
      "form-7203.1.line.27_debt_basis_before_nondeductible_col_a": 14000,
      // Line 27 — Debt basis before nondeductible expenses and losses. Subtract line 26 from line
      "form-7203.1.line.27_debt_basis_before_nondeductible_col_b": 4000,
      // Line 27 — Debt basis before nondeductible expenses and losses. Subtract line 26 from line
      "form-7203.1.line.27_debt_basis_before_nondeductible_col_c": 5000,
      // Line 27 — Debt basis before nondeductible expenses and losses. Subtract line 26 from line
      "form-7203.1.line.27_debt_basis_before_nondeductible_col_d": 23000,
      // Line 29 — Debt basis before losses and deductions. Subtract line 28 from line 27 — (a) Deb
      "form-7203.1.line.29_debt_basis_before_losses_col_a": 14000,
      // Line 29 — Debt basis before losses and deductions. Subtract line 28 from line 27 — (b) Deb
      "form-7203.1.line.29_debt_basis_before_losses_col_b": 4000,
      // Line 29 — Debt basis before losses and deductions. Subtract line 28 from line 27 — (c) Deb
      "form-7203.1.line.29_debt_basis_before_losses_col_c": 5000,
      // Line 29 — Debt basis before losses and deductions. Subtract line 28 from line 27 — (d) Tot
      "form-7203.1.line.29_debt_basis_before_losses_col_d": 23000,
      // Line 30 — Allowable losses in excess of stock basis. Enter the amount from line 47, column
      "form-7203.1.line.30_allowable_losses_excess_col_a": 14000,
      // Line 30 — Allowable losses in excess of stock basis. Enter the amount from line 47, column
      "form-7203.1.line.30_allowable_losses_excess_col_b": 4000,
      // Line 30 — Allowable losses in excess of stock basis. Enter the amount from line 47, column
      "form-7203.1.line.30_allowable_losses_excess_col_c": 5000,
      // Line 30 — Allowable losses in excess of stock basis. Enter the amount from line 47, column
      "form-7203.1.line.30_allowable_losses_excess_col_d": 23000,
      // Line 32 — Repayment. Enter the amount from line 19 — (a) Debt 1
      "form-7203.1.line.32_repayment_col_a": 6000,
      // Line 32 — Repayment. Enter the amount from line 19 — (d) Total
      "form-7203.1.line.32_repayment_col_d": 6000,
      // Line 33 — Nontaxable repayments. Enter the amount from line 26 — (a) Debt 1
      "form-7203.1.line.33_nontaxable_repayments_col_a": 6000,
      // Line 33 — Nontaxable repayments. Enter the amount from line 26 — (d) Total
      "form-7203.1.line.33_nontaxable_repayments_col_d": 6000,
      // Line 35 — Ordinary business loss — (a) Current year losses and deductions
      "form-7203.1.line.35_ordinary_business_loss_col_a": 48000,
      // Line 35 — Ordinary business loss — (b) Carryover amounts (column (e)) from the previous ye
      "form-7203.1.line.35_ordinary_business_loss_col_b": 4000,
      // Line 35 — Ordinary business loss — (c) Allowable loss from stock basis
      "form-7203.1.line.35_ordinary_business_loss_col_c": 28811,
      // Line 35 — Ordinary business loss — (d) Allowable loss from debt basis
      "form-7203.1.line.35_ordinary_business_loss_col_d": 21549,
      // Line 35 — Ordinary business loss — (e) Carryover amounts
      "form-7203.1.line.35_ordinary_business_loss_col_e": 1640,
      // Line 38 — Net capital loss — (a) Current year losses and deductions
      "form-7203.1.line.38_net_capital_loss_col_a": 2000,
      // Line 38 — Net capital loss — (c) Allowable loss from stock basis
      "form-7203.1.line.38_net_capital_loss_col_c": 1108,
      // Line 38 — Net capital loss — (d) Allowable loss from debt basis
      "form-7203.1.line.38_net_capital_loss_col_d": 829,
      // Line 38 — Net capital loss — (e) Carryover amounts
      "form-7203.1.line.38_net_capital_loss_col_e": 63,
      // Line 42 — Charitable contributions — (a) Current year losses and deductions
      "form-7203.1.line.42_charitable_contributions_col_a": 1500,
      // Line 42 — Charitable contributions — (c) Allowable loss from stock basis
      "form-7203.1.line.42_charitable_contributions_col_c": 831,
      // Line 42 — Charitable contributions — (d) Allowable loss from debt basis
      "form-7203.1.line.42_charitable_contributions_col_d": 622,
      // Line 42 — Charitable contributions — (e) Carryover amounts
      "form-7203.1.line.42_charitable_contributions_col_e": 47,
      // Line 47 — Total loss. Add lines 35 through 46 for each column — (a) Current year losses an
      "form-7203.1.line.47_total_loss_col_a": 51500,
      // Line 47 — Total loss. Add lines 35 through 46 for each column — (b) Carryover amounts (col
      "form-7203.1.line.47_total_loss_col_b": 4000,
      // Line 47 — Total loss. Add lines 35 through 46 for each column — (c) Allowable loss from st
      "form-7203.1.line.47_total_loss_col_c": 30750,
      // Line 47 — Total loss. Add lines 35 through 46 for each column — (d) Allowable loss from de
      "form-7203.1.line.47_total_loss_col_d": 23000,
      // Line 47 — Total loss. Add lines 35 through 46 for each column — (e) Carryover amounts
      "form-7203.1.line.47_total_loss_col_e": 1750,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 28 row A — (i) Nonpassive loss allowed (see Schedule K-1)
      "schedule-e.1.line.28_row_a_col_i_nonpassive_loss_allowed": 46487,
      // Line 28 row B — (i) Nonpassive loss allowed (see Schedule K-1)
      "schedule-e.1.line.28_row_b_col_i_nonpassive_loss_allowed": 3873,
      // Line 29b — Totals, column (i) nonpassive loss allowed
      "schedule-e.1.line.29b_totals_col_i": 50360,
      // Line 31 — Add columns (g), (i), and (j) of line 29b
      "schedule-e.1.line.31_add_loss_columns": 50360,
      // Line 32 — Total partnership and S corporation income or (loss). Combine lines 30 and 31
      "schedule-e.1.line.32_total_partnership_s_corp_income": -50360,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": -50360,
    },
  },
  "schedule-d": {
    engineFields: {
      // Line 12 — Net long-term gain or (loss) from partnerships, S corporations, estates, and tru
      "schedule-d.0.line.12_net_long_term_passthrough": -1937,
      // Line 15 — Net long-term capital gain or (loss). Combine lines 8a through 14 in column (h)
      "schedule-d.0.line.15_net_long_term_gain_loss": -1937,
      // Line 16 — Combine lines 7 and 15 and enter the result
      "schedule-d.1.line.16_combined_gain_loss": -1937,
      // Line 21 — If line 16 is a loss, enter here and on Form 1040, 1040-SR, or 1040-NR, line 7a,
      "schedule-d.1.line.21_allowable_loss": 1937,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": -46487,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": -46487,
      // Line 3 — Qualified business net (loss) carryforward from the prior year
      "form-8995.0.line.3": 3873,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 22953,
      // Line 12 — Enter your net capital gain, if any, increased by any qualified dividends
      "form-8995.0.line.12": 300,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 22653,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 4531,
      // Line 16 — Total qualified business (loss) carryforward. Combine lines 2 and 3. If greater
      "form-8995.0.line.16": 50360,
    },
  },
  "form-172": {
    engineFields: {
      // Line 1 — Form 1040 line 11 less line 14 (38,703 - 15,750): positive, so no NOL
      "form-172.0.part1.1_agi_less_deductions": 22953,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": -50360,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": -50360,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 90000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 90000,
      // Line 2a — Tax-exempt interest
      "form-1040.line.2a": 200,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 600,
      // Line 3a — Qualified dividends
      "form-1040.line.3a": 300,
      // Line 3b — Ordinary dividends
      "form-1040.line.3b": 400,
      // Line 7a — Capital gain or (loss). Attach Schedule D if required
      "form-1040.line.7a": -1937,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": -50360,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 38703,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 38703,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 38703,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 22953,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 2483,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 2483,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 2483,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 2483,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 11000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 11000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 11000,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 8517,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 8517,
    },
  },
};

export function coirenExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
