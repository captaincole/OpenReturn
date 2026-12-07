/*
 * bryne — LOCKED expected values, drafted from the engine's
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
  "form-8865": {
    engineFields: {
      // Line C — Filer's share of liabilities: Nonrecourse
      "form-8865.0.line.c_share_nonrecourse": 94808,
      // Line C — Filer's share of liabilities: Qualified nonrecourse financing
      "form-8865.0.line.c_share_qualified_nonrecourse": 396163,
      // Line C — Filer's share of liabilities: Other
      "form-8865.0.line.c_share_other": 201129,
      // Line H5 — If "Yes," enter the total amount of the disallowed deductions
      "form-8865.0.line.h5_disallowed_deductions": 3950,
      // Schedule A-3, row 1, Total ordinary income or loss
      "form-8865.1.sched_a3.row_1_col_total_ordinary_income": 47404,
      // Schedule A-3, row 2, Total ordinary income or loss
      "form-8865.1.sched_a3.row_2_col_total_ordinary_income": -9029,
      // Schedule B, line 1a — Gross receipts or sales
      "form-8865.2.sched_b.1a_gross_receipts_sales": 1399549,
      // Schedule B, line 1b — Less returns and allowances
      "form-8865.2.sched_b.1b_returns_allowances": 20880,
      // Schedule B, line 1c — Gross receipts or sales less returns and allowances
      "form-8865.2.sched_b.1c_net_receipts": 1378669,
      // Schedule B, line 2 — Cost of goods sold
      "form-8865.2.sched_b.2_cost_of_goods_sold": 578217,
      // Schedule B, line 3 — Gross profit. Subtract line 2 from line 1c
      "form-8865.2.sched_b.3_gross_profit": 800452,
      // Schedule B, line 4 — Ordinary income (loss) from other partnerships, estates, and trusts
      "form-8865.2.sched_b.4_income_other_partnerships": 38375,
      // Schedule B, line 5 — Net farm profit (loss)
      "form-8865.2.sched_b.5_net_farm_profit": 29797,
      // Schedule B, line 6 — Net gain (loss) from Form 4797, Part II, line 17
      "form-8865.2.sched_b.6_net_gain_form_4797": 8183,
      // Schedule B, line 7 — Other income (loss)
      "form-8865.2.sched_b.7_other_income": 3589,
      // Schedule B, line 8 — Total income (loss). Combine lines 3 through 7
      "form-8865.2.sched_b.8_total_income": 880396,
      // Schedule B, line 9 — Salaries and wages (other than to partners) (less employment credits)
      "form-8865.2.sched_b.9_salaries_wages": 241535,
      // Schedule B, line 10 — Guaranteed payments to partners
      "form-8865.2.sched_b.10_guaranteed_payments": 67720,
      // Schedule B, line 11 — Repairs and maintenance
      "form-8865.2.sched_b.11_repairs_maintenance": 21332,
      // Schedule B, line 12 — Bad debts
      "form-8865.2.sched_b.12_bad_debts": 2765,
      // Schedule B, line 13 — Rent
      "form-8865.2.sched_b.13_rent": 40632,
      // Schedule B, line 14 — Taxes and licenses
      "form-8865.2.sched_b.14_taxes_licenses": 25621,
      // Schedule B, line 15 — Interest
      "form-8865.2.sched_b.15_interest": 16140,
      // Schedule B, line 16a — Depreciation (if required, attach Form 4562)
      "form-8865.2.sched_b.16a_depreciation": 54853,
      // Schedule B, line 16b — Less depreciation reported elsewhere on return
      "form-8865.2.sched_b.16b_depreciation_elsewhere": 6885,
      // Schedule B, line 16c — Depreciation less depreciation reported elsewhere on return
      "form-8865.2.sched_b.16c_net_depreciation": 47968,
      // Schedule B, line 17 — Depletion (don't deduct oil and gas depletion)
      "form-8865.2.sched_b.17_depletion": 1298,
      // Schedule B, line 18 — Retirement plans, etc.
      "form-8865.2.sched_b.18_retirement_plans": 11061,
      // Schedule B, line 19 — Employee benefit programs
      "form-8865.2.sched_b.19_employee_benefits": 13995,
      // Schedule B, line 20 — Other deductions
      "form-8865.2.sched_b.20_other_deductions": 47065,
      // Schedule B, line 21 — Total deductions. Add the amounts in the far right column for lines
      "form-8865.2.sched_b.21_total_deductions": 537132,
      // Schedule B, line 22 — Ordinary business income (loss) from trade or business activities. S
      "form-8865.2.sched_b.22_ordinary_business_income": 343264,
      // Schedule K, line 1 — Ordinary business income (loss) (Schedule B, line 22)
      "form-8865.2.sched_k.1_ordinary_business_income": 343264,
      // Schedule K, line 2 — Net rental real estate income (loss)
      "form-8865.2.sched_k.2_net_rental_real_estate": 17607,
      // Schedule K, line 3a — Other gross rental income (loss)
      "form-8865.2.sched_k.3a_other_gross_rental": 9255,
      // Schedule K, line 3b — Expenses from other rental activities
      "form-8865.2.sched_k.3b_other_rental_expenses": 3273,
      // Schedule K, line 3c — Other net rental income (loss). Subtract line 3b from line 3a
      "form-8865.2.sched_k.3c_other_net_rental": 5982,
      // Schedule K, line 4a — Guaranteed payments: Services
      "form-8865.2.sched_k.4a_guaranteed_services": 67720,
      // Schedule K, line 4b — Guaranteed payments: Capital
      "form-8865.2.sched_k.4b_guaranteed_capital": 5643,
      // Schedule K, line 4c — Total guaranteed payments. Add line 4a and line 4b
      "form-8865.2.sched_k.4c_guaranteed_total": 73363,
      // Schedule K, line 5 — Interest income
      "form-8865.2.sched_k.5_interest_income": 2077,
      // Schedule K, line 6a — Dividends and dividend equivalents: Ordinary dividends
      "form-8865.2.sched_k.6a_ordinary_dividends": 4063,
      // Schedule K, line 6b — Dividends and dividend equivalents: Qualified dividends
      "form-8865.2.sched_k.6b_qualified_dividends": 3330,
      // Schedule K, line 6c — Dividends and dividend equivalents: Dividend equivalents
      "form-8865.2.sched_k.6c_dividend_equivalents": 463,
      // Schedule K, line 7 — Royalties
      "form-8865.2.sched_k.7_royalties": 8465,
      // Schedule K, line 8 — Net short-term capital gain (loss)
      "form-8865.2.sched_k.8_net_short_term_gain": -1490,
      // Schedule K, line 9a — Net long-term capital gain (loss)
      "form-8865.2.sched_k.9a_net_long_term_gain": 14447,
      // Schedule K, line 9b — Collectibles (28%) gain (loss)
      "form-8865.2.sched_k.9b_collectibles_gain": 1242,
      // Schedule K, line 9c — Unrecaptured section 1250 gain
      "form-8865.2.sched_k.9c_unrecaptured_1250_gain": 2709,
      // Schedule K, line 10 — Net section 1231 gain (loss)
      "form-8865.2.sched_k.10_net_section_1231_gain": 10497,
      // Schedule K, line 11, column (2) — Other income (loss): Amount
      "form-8865.2.sched_k.11_2_other_income_amount": 722,
      // Schedule K, line 13a — Contributions
      "form-8865.2.sched_k.13a_contributions": 2822,
      // Schedule K, line 13b — Investment interest expense
      "form-8865.2.sched_k.13b_investment_interest_expense": 429,
      // Schedule K, line 13c, column (2) — Section 59(e)(2) expenditures: Amount
      "form-8865.2.sched_k.13c_2_section_59e2_amount": 2144,
      // Schedule K, line 13d, column (2) — Other deductions: Amount
      "form-8865.2.sched_k.13d_2_other_deductions_amount": 722,
      // Schedule K, Line 14a — Net earnings (loss) from self-employment
      "form-8865.3.sched_k.14a_net_se_earnings": 416625,
      // Schedule K, Line 14b — Gross farming or fishing income
      "form-8865.3.sched_k.14b_gross_farming_income": 29797,
      // Schedule K, Line 14c — Gross nonfarm income
      "form-8865.3.sched_k.14c_gross_nonfarm_income": 1378668,
      // Schedule K, Line 17a — Post-1986 depreciation adjustment
      "form-8865.3.sched_k.17a_post_1986_depreciation": 2370,
      // Schedule K, Line 17b — Adjusted gain or loss
      "form-8865.3.sched_k.17b_adjusted_gain_loss": -339,
      // Schedule K, Line 17c — Depletion (other than oil and gas)
      "form-8865.3.sched_k.17c_depletion": 1298,
      // Schedule K, Line 18a — Tax-exempt interest income
      "form-8865.3.sched_k.18a_tax_exempt_interest": 587,
      // Schedule K, Line 18c — Nondeductible expenses
      "form-8865.3.sched_k.18c_nondeductible_expenses": 4402,
      // Schedule K, Line 19a — Distributions of cash and marketable securities
      "form-8865.3.sched_k.19a_distributions_cash": 169300,
      // Schedule K, Line 19b — Distributions of other property
      "form-8865.3.sched_k.19b_distributions_other_property": 4628,
      // Schedule K, Line 20a — Investment income
      "form-8865.3.sched_k.20a_investment_income": 6140,
      // Schedule K, Line 20b — Investment expenses
      "form-8865.3.sched_k.20b_investment_expenses": 429,
      // Schedule K, Line 21 — Total foreign taxes paid or accrued
      "form-8865.3.sched_k.21_total_foreign_taxes": 69074,
      // Schedule L, line 1, column (b) — Cash, Beginning of tax year
      "form-8865.3.sched_l.1_col_b": 205418,
      // Schedule L, line 1, column (d) — Cash, End of tax year
      "form-8865.3.sched_l.1_col_d": 312099,
      // Schedule L, line 2a, column (a) — Trade notes and accounts receivable, Beginning of tax ye
      "form-8865.3.sched_l.2a_col_a": 241535,
      // Schedule L, line 2a, column (c) — Trade notes and accounts receivable, End of tax year
      "form-8865.3.sched_l.2a_col_c": 266366,
      // Schedule L, line 2b, column (a) — Less allowance for bad debts, Beginning of tax year
      "form-8865.3.sched_l.2b_col_a": 7223,
      // Schedule L, line 2b, column (b) — Less allowance for bad debts, Beginning of tax year
      "form-8865.3.sched_l.2b_col_b": 234312,
      // Schedule L, line 2b, column (c) — Less allowance for bad debts, End of tax year
      "form-8865.3.sched_l.2b_col_c": 8014,
      // Schedule L, line 2b, column (d) — Less allowance for bad debts, End of tax year
      "form-8865.3.sched_l.2b_col_d": 258352,
      // Schedule L, line 3, column (b) — Inventories, Beginning of tax year
      "form-8865.3.sched_l.3_col_b": 437923,
      // Schedule L, line 3, column (d) — Inventories, End of tax year
      "form-8865.3.sched_l.3_col_d": 454289,
      // Schedule L, line 4, column (b) — U.S. Government obligations, Beginning of tax year
      "form-8865.3.sched_l.4_col_b": 22573,
      // Schedule L, line 4, column (d) — U.S. Government obligations, End of tax year
      "form-8865.3.sched_l.4_col_d": 22573,
      // Schedule L, line 5, column (b) — Tax-exempt securities, Beginning of tax year
      "form-8865.3.sched_l.5_col_b": 16930,
      // Schedule L, line 5, column (d) — Tax-exempt securities, End of tax year
      "form-8865.3.sched_l.5_col_d": 16930,
      // Schedule L, line 6, column (b) — Other current assets (attach statement), Beginning of tax
      "form-8865.3.sched_l.6_col_b": 11061,
      // Schedule L, line 6, column (d) — Other current assets (attach statement), End of tax year
      "form-8865.3.sched_l.6_col_d": 12641,
      // Schedule L, line 7a, column (b) — Loans to partners (or persons related to partners), Begi
      "form-8865.3.sched_l.7a_col_b": 13544,
      // Schedule L, line 7a, column (d) — Loans to partners (or persons related to partners), End
      "form-8865.3.sched_l.7a_col_d": 13544,
      // Schedule L, line 7b, column (b) — Mortgage and real estate loans, Beginning of tax year
      "form-8865.3.sched_l.7b_col_b": 9029,
      // Schedule L, line 7b, column (d) — Mortgage and real estate loans, End of tax year
      "form-8865.3.sched_l.7b_col_d": 8126,
      // Schedule L, line 8, column (b) — Other investments (attach statement), Beginning of tax ye
      "form-8865.3.sched_l.8_col_b": 293454,
      // Schedule L, line 8, column (d) — Other investments (attach statement), End of tax year
      "form-8865.3.sched_l.8_col_d": 302483,
      // Schedule L, line 9a, column (a) — Buildings and other depreciable assets, Beginning of tax
      "form-8865.3.sched_l.9a_col_a": 1636569,
      // Schedule L, line 9a, column (c) — Buildings and other depreciable assets, End of tax year
      "form-8865.3.sched_l.9a_col_c": 1817156,
      // Schedule L, line 9b, column (a) — Less accumulated depreciation, Beginning of tax year
      "form-8865.3.sched_l.9b_col_a": 462754,
      // Schedule L, line 9b, column (b) — Less accumulated depreciation, Beginning of tax year
      "form-8865.3.sched_l.9b_col_b": 1173815,
      // Schedule L, line 9b, column (c) — Less accumulated depreciation, End of tax year
      "form-8865.3.sched_l.9b_col_c": 510158,
      // Schedule L, line 9b, column (d) — Less accumulated depreciation, End of tax year
      "form-8865.3.sched_l.9b_col_d": 1306998,
      // Schedule L, line 10a, column (a) — Depletable assets, Beginning of tax year
      "form-8865.3.sched_l.10a_col_a": 45147,
      // Schedule L, line 10a, column (c) — Depletable assets, End of tax year
      "form-8865.3.sched_l.10a_col_c": 45147,
      // Schedule L, line 10b, column (a) — Less accumulated depletion, Beginning of tax year
      "form-8865.3.sched_l.10b_col_a": 6998,
      // Schedule L, line 10b, column (b) — Less accumulated depletion, Beginning of tax year
      "form-8865.3.sched_l.10b_col_b": 38149,
      // Schedule L, line 10b, column (c) — Less accumulated depletion, End of tax year
      "form-8865.3.sched_l.10b_col_c": 8296,
      // Schedule L, line 10b, column (d) — Less accumulated depletion, End of tax year
      "form-8865.3.sched_l.10b_col_d": 36851,
      // Schedule L, line 11, column (b) — Land (net of any amortization), Beginning of tax year
      "form-8865.3.sched_l.11_col_b": 699774,
      // Schedule L, line 11, column (d) — Land (net of any amortization), End of tax year
      "form-8865.3.sched_l.11_col_d": 699774,
      // Schedule L, line 12a, column (a) — Intangible assets (amortizable only), Beginning of tax
      "form-8865.3.sched_l.12a_col_a": 95937,
      // Schedule L, line 12a, column (c) — Intangible assets (amortizable only), End of tax year
      "form-8865.3.sched_l.12a_col_c": 95937,
      // Schedule L, line 12b, column (a) — Less accumulated amortization, Beginning of tax year
      "form-8865.3.sched_l.12b_col_a": 23702,
      // Schedule L, line 12b, column (b) — Less accumulated amortization, Beginning of tax year
      "form-8865.3.sched_l.12b_col_b": 72235,
      // Schedule L, line 12b, column (c) — Less accumulated amortization, End of tax year
      "form-8865.3.sched_l.12b_col_c": 30135,
      // Schedule L, line 12b, column (d) — Less accumulated amortization, End of tax year
      "form-8865.3.sched_l.12b_col_d": 65802,
      // Schedule L, Line 13, column (b) — Other assets (attach statement), beginning of tax year
      "form-8865.4.sched_l.13_col_b": 8352,
      // Schedule L, Line 13, column (d) — Other assets (attach statement), end of tax year
      "form-8865.4.sched_l.13_col_d": 7788,
      // Schedule L, Line 14, column (b) — Total assets, beginning of tax year
      "form-8865.4.sched_l.14_col_b": 3236569,
      // Schedule L, Line 14, column (d) — Total assets, end of tax year
      "form-8865.4.sched_l.14_col_d": 3518250,
      // Schedule L, Line 15, column (b) — Accounts payable, beginning of tax year
      "form-8865.4.sched_l.15_col_b": 108352,
      // Schedule L, Line 15, column (d) — Accounts payable, end of tax year
      "form-8865.4.sched_l.15_col_d": 117946,
      // Schedule L, Line 16, column (b) — Mortgages, notes, bonds payable in less than 1 year, beg
      "form-8865.4.sched_l.16_col_b": 135440,
      // Schedule L, Line 16, column (d) — Mortgages, notes, bonds payable in less than 1 year, end
      "form-8865.4.sched_l.16_col_d": 107223,
      // Schedule L, Line 17, column (b) — Other current liabilities (attach statement), beginning
      "form-8865.4.sched_l.17_col_b": 43454,
      // Schedule L, Line 17, column (d) — Other current liabilities (attach statement), end of tax
      "form-8865.4.sched_l.17_col_d": 46501,
      // Schedule L, Line 18, column (b) — All nonrecourse loans, beginning of tax year
      "form-8865.4.sched_l.18_col_b": 169300,
      // Schedule L, Line 18, column (d) — All nonrecourse loans, end of tax year
      "form-8865.4.sched_l.18_col_d": 158014,
      // Schedule L, Line 19a, column (b) — Loans from partners (or persons related to partners), b
      "form-8865.4.sched_l.19a_col_b": 45147,
      // Schedule L, Line 19a, column (d) — Loans from partners (or persons related to partners), e
      "form-8865.4.sched_l.19a_col_d": 50790,
      // Schedule L, Line 19b, column (b) — Mortgages, notes, bonds payable in 1 year or more, begi
      "form-8865.4.sched_l.19b_col_b": 688488,
      // Schedule L, Line 19b, column (d) — Mortgages, notes, bonds payable in 1 year or more, end
      "form-8865.4.sched_l.19b_col_d": 660271,
      // Schedule L, Line 20, column (b) — Other liabilities (attach statement), beginning of tax y
      "form-8865.4.sched_l.20_col_b": 14334,
      // Schedule L, Line 20, column (d) — Other liabilities (attach statement), end of tax year
      "form-8865.4.sched_l.20_col_d": 12754,
      // Schedule L, Line 21, column (b) — Partners' capital accounts, beginning of tax year
      "form-8865.4.sched_l.21_col_b": 2032054,
      // Schedule L, Line 21, column (d) — Partners' capital accounts, end of tax year
      "form-8865.4.sched_l.21_col_d": 2364752,
      // Schedule L, Line 22, column (b) — Total liabilities and capital, beginning of tax year
      "form-8865.4.sched_l.22_col_b": 3236569,
      // Schedule L, Line 22, column (d) — Total liabilities and capital, end of tax year
      "form-8865.4.sched_l.22_col_d": 3518251,
      // Schedule M, Line 1, column (a) — Total U.S. assets, beginning of tax year
      "form-8865.4.sched_m.1_col_a": 107223,
      // Schedule M, Line 1, column (b) — Total U.S. assets, end of tax year
      "form-8865.4.sched_m.1_col_b": 113995,
      // Schedule M, Line 2a, column (a) — Total foreign assets, passive category, beginning of tax
      "form-8865.4.sched_m.2a_col_a": 340858,
      // Schedule M, Line 2a, column (b) — Total foreign assets, passive category, end of tax year
      "form-8865.4.sched_m.2a_col_b": 358916,
      // Schedule M, Line 2b, column (a) — Total foreign assets, general category, beginning of tax
      "form-8865.4.sched_m.2b_col_a": 2774944,
      // Schedule M, Line 2b, column (b) — Total foreign assets, general category, end of tax year
      "form-8865.4.sched_m.2b_col_b": 3031795,
      // Schedule M, Line 2c, column (a) — Total foreign assets, other (attach statement), beginnin
      "form-8865.4.sched_m.2c_col_a": 13544,
      // Schedule M, Line 2c, column (b) — Total foreign assets, other (attach statement), end of t
      "form-8865.4.sched_m.2c_col_b": 13544,
      // Schedule M-1, Line 1 — Net income (loss) per books
      "form-8865.4.sched_m1.1_net_income_per_books": 334278,
      // Schedule M-1, Line 6a — Tax-exempt interest
      "form-8865.4.sched_m1.6a_tax_exempt_interest": 587,
      // Schedule M-1, Line 6 — Total income recorded on books not included on Schedule K (amount)
      "form-8865.4.sched_m1.6_total_income_on_books": 2506,
      // Schedule M-1, Line 2 — Total income included on Schedule K not recorded on books (amount)
      "form-8865.4.sched_m1.2_total_income_not_on_books": 248,
      // Schedule M-1, Line 3 — Guaranteed payments (other than health insurance)
      "form-8865.4.sched_m1.3_guaranteed_payments": 73363,
      // Schedule M-1, Line 7a — Deductions on Schedule K not charged against book income: Deprecia
      "form-8865.4.sched_m1.7a_depreciation": 6659,
      // Schedule M-1, Line 4a — Expenses recorded on books not included on Schedule K: Depreciatio
      "form-8865.4.sched_m1.4a_depreciation": 3612,
      // Schedule M-1, Line 7 — Total deductions on Schedule K not charged against book income (amo
      "form-8865.4.sched_m1.7_total_deductions": 9593,
      // Schedule M-1, Line 4b — Expenses recorded on books not included on Schedule K: Travel and
      "form-8865.4.sched_m1.4b_travel_entertainment": 3160,
      // Schedule M-1, Line 8 — Add lines 6 and 7
      "form-8865.4.sched_m1.8_add_lines_6_and_7": 12099,
      // Schedule M-1, Line 4 — Total expenses recorded on books not included on Schedule K (amount
      "form-8865.4.sched_m1.4_total_expenses_on_books": 8014,
      // Schedule M-1, Line 5 — Add lines 1 through 4
      "form-8865.4.sched_m1.5_add_lines_1_through_4": 415903,
      // Schedule M-1, Line 9 — Income (loss): subtract line 8 from line 5
      "form-8865.4.sched_m1.9_income_loss": 403804,
      // Schedule M-2, Line 1 — Balance at beginning of tax year
      "form-8865.4.sched_m2.1_balance_beginning": 2032054,
      // Schedule M-2, Line 6a — Distributions: Cash
      "form-8865.4.sched_m2.6a_distributions_cash": 169300,
      // Schedule M-2, Line 6b — Distributions: Property
      "form-8865.4.sched_m2.6b_distributions_property": 4628,
      // Schedule M-2, Line 2a — Capital contributed: Cash
      "form-8865.4.sched_m2.2a_capital_cash": 22573,
      // Schedule M-2, Line 7 — Other decreases (itemize), amount
      "form-8865.4.sched_m2.7_other_decreases_amount": 3047,
      // Schedule M-2, Line 2b — Capital contributed: Property
      "form-8865.4.sched_m2.2b_capital_property": 150000,
      // Schedule M-2, Line 3 — Net income (loss) per books
      "form-8865.4.sched_m2.3_net_income_per_books": 334278,
      // Schedule M-2, Line 4 — Other increases (itemize), amount
      "form-8865.4.sched_m2.4_other_increases_amount": 3837,
      // Schedule M-2, Line 7 — Total of other decreases (amount)
      "form-8865.4.sched_m2.7_total_other_decreases": 4063,
      // Schedule M-2, Line 4 — Total of other increases (amount)
      "form-8865.4.sched_m2.4_total_other_increases": 3837,
      // Schedule M-2, Line 8 — Add lines 6 and 7
      "form-8865.4.sched_m2.8_add_lines_6_and_7": 177991,
      // Schedule M-2, Line 5 — Add lines 1 through 4
      "form-8865.4.sched_m2.5_add_lines_1_through_4": 2542742,
      // Schedule M-2, Line 9 — Balance at end of tax year: subtract line 8 from line 5
      "form-8865.4.sched_m2.9_balance_end": 2364751,
      // Line 1, column (b) — Sales of inventory (Any domestic corporation or partnership controlli
      "form-8865.5.sched_n.1_col_b": 349887,
      // Line 5, column (b) — Rents, royalties, and license fees received (Any domestic corporation
      "form-8865.5.sched_n.5_col_b": 8465,
      // Line 7, column (a) — Interest received (U.S. person filing this return)
      "form-8865.5.sched_n.7_col_a": 542,
      // Line 9, column (a) — Add lines 1 through 8 (U.S. person filing this return)
      "form-8865.5.sched_n.9_col_a": 542,
      // Line 9, column (b) — Add lines 1 through 8 (Any domestic corporation or partnership contro
      "form-8865.5.sched_n.9_col_b": 358352,
      // Line 11, column (c) — Purchases of tangible property other than inventory (Any other forei
      "form-8865.5.sched_n.11_col_c": 27088,
      // Line 13, column (a) — Compensation paid for technical, managerial, engineering, constructi
      "form-8865.5.sched_n.13_col_a": 67720,
      // Line 13, column (c) — Compensation paid for technical, managerial, engineering, constructi
      "form-8865.5.sched_n.13_col_c": 21106,
      // Line 14, column (b) — Commissions paid (Any domestic corporation or partnership controllin
      "form-8865.5.sched_n.14_col_b": 10497,
      // Line 16, column (a) — Distributions paid (U.S. person filing this return)
      "form-8865.5.sched_n.16_col_a": 101580,
      // Line 16, column (d) — Distributions paid (Any U.S. person with a 10% or more direct intere
      "form-8865.5.sched_n.16_col_d": 33860,
      // Line 17, column (a) — Interest paid (U.S. person filing this return)
      "form-8865.5.sched_n.17_col_a": 1806,
      // Line 19, column (a) — Add lines 10 through 18 (U.S. person filing this return)
      "form-8865.5.sched_n.19_col_a": 171106,
      // Line 19, column (b) — Add lines 10 through 18 (Any domestic corporation or partnership con
      "form-8865.5.sched_n.19_col_b": 10497,
      // Line 19, column (c) — Add lines 10 through 18 (Any other foreign corporation or partnershi
      "form-8865.5.sched_n.19_col_c": 48194,
      // Line 19, column (d) — Add lines 10 through 18 (Any U.S. person with a 10% or more direct i
      "form-8865.5.sched_n.19_col_d": 33860,
      // Line 20, column (a) — Amounts borrowed (enter the maximum loan balance during the tax year
      "form-8865.5.sched_n.20_col_a": 50790,
      // Line 21, column (a) — Amounts loaned (enter the maximum loan balance during the tax year)
      "form-8865.5.sched_n.21_col_a": 13544,
    },
  },
  /*
   * Schedule G from his answers (scheduleG.ts); added when the 8865 family
   * was joined. The land (2023) leads by value; the 2025 building is line 2.
   * Land is not depreciated, so its gain stays; the building's column (b) is
   * 60,000 less book over tax depreciation (2,500 − 1,500).
   */
  "form-8865-schedule-g": {
    engineFields: {
      // Line 1, column (6)(c) — 400,000 − 250,000
      "form-8865-schedule-g.0.part1.1_col_6c": 150000,
      // Line 2, column (6)(a) — the contribution of his Form 8865
      "form-8865-schedule-g.0.part1.2_col_6a": 150000,
      // Line 2, column (6)(c) — 150,000 − 90,000
      "form-8865-schedule-g.0.part1.2_col_6c": 60000,
      // Part II line 1, column (b) — land: nothing decreases
      "form-8865-schedule-g.0.part2.1_col_b": 150000,
      // Part II line 2, column (a) — contributed this year: column 6(c)
      "form-8865-schedule-g.0.part2.2_col_a": 60000,
      // Part II line 2, column (b) — 60,000 − (2,500 − 1,500)
      "form-8865-schedule-g.0.part2.2_col_b": 59000,
      // Total row, column (b) — Remaining built-in gain at end of tax year
      "form-8865-schedule-g.0.part2.total_col_b": 209000,
      // Total row, column (c) — Remedial income allocated to U.S. transferor
      "form-8865-schedule-g.0.part2.total_col_c": 200,
      // Part IV line 2, column 3(a) — 60% of the book depreciation of 2,500
      "form-8865-schedule-g.1.part4.2_col_3a": 1500,
    },
    renderedText: {
      "form-8865-schedule-g.0.header.name_of_filer": "Bryne Castellane",
      "form-8865-schedule-g.0.header.partnership_name": "Montebrisa Vineyards S.a.s.",
      "form-8865-schedule-g.0.part1.1_col_1": "2023",
      "form-8865-schedule-g.0.part1.2_col_2":
        "Wine cellar building at Localita Poggio Alto 3, Montalcino",
      "form-8865-schedule-g.0.part1.2_col_3": "30 years",
      "form-8865-schedule-g.1.part3.2_col_1c": "20",
    },
    renderedBlank: [
      "form-8865-schedule-g.0.part1.1_col_3",
      "form-8865-schedule-g.0.part2.total_col_d",
      "form-8865-schedule-g.0.header.successor_partnership",
    ],
    renderedChecked: [
      "form-8865-schedule-g.0.header.filing_year_tax_year_of_contribution",
      "form-8865-schedule-g.0.header.filing_year_annual_reporting",
      "form-8865-schedule-g.0.part1.tiered_partnership_rules_no",
      "form-8865-schedule-g.1.part5.1_acceleration_event_no",
      "form-8865-schedule-g.1.part5.6a_additional_721c_property_yes",
      "form-8865-schedule-g.1.part5.7a_treaty_waiver_filed_no",
    ],
  },
  // Added by hand: the purchase of 15% is his section 6046A event (README.md).
  "form-8865-schedule-p": {
    engineFields: {
      // Part I Row 1, column (c) — 255,000 euros × 1.1714 (H.10, 09/12/2025)
      "form-8865-schedule-p.0.part1.row_1_col_c": 298707,
      // Part I Row 1, column (d) — Basis in interest acquired
      "form-8865-schedule-p.0.part1.row_1_col_d": 298707,
    },
    renderedText: {
      "form-8865-schedule-p.0.header.1_filer_name": "Bryne Castellane",
      "form-8865-schedule-p.0.header.3_foreign_partnership_name": "Montebrisa Vineyards S.a.s.",
      "form-8865-schedule-p.0.header.4_foreign_partnership_ein": "00-0008865",
      "form-8865-schedule-p.0.header.5_reference_id_number": "MONTEBRISA2019",
      "form-8865-schedule-p.0.part1.row_1_col_a":
        "Corrado Belvento, Via del Castello 9, Montalcino, Siena, Italy",
      "form-8865-schedule-p.0.part1.row_1_col_b": "09/12/2025",
      "form-8865-schedule-p.0.part1.row_1_col_e": "45%",
      "form-8865-schedule-p.0.part1.row_1_col_f": "60%",
      "form-8865-schedule-p.0.part4.row_1":
        "Part I, row 1, column (c): converted from EUR at 1.1714 (Federal Reserve H.10, 2025-09-12)",
    },
    renderedBlank: [
      // No disposition, no change by other partners.
      "form-8865-schedule-p.0.part2.row_1_col_a",
      "form-8865-schedule-p.0.part3.row_1_col_a",
    ],
  },
  /*
   * Schedule O from his answers (facts.ts): the building of his March 3,
   * 2025 contribution, line 2 of his Schedule G. Section 721(c) property
   * under the gain deferral method, used in his business in Italy, with no
   * overall foreign loss: column (g) is 0.
   */
  "form-8865-schedule-o": {
    engineFields: {
      // Row 10 (Tangible property used in trade or business), column (c) — the contribution of his Form 8865
      "form-8865-schedule-o.0.part1.row_10_col_c": 150000,
      // Row 10, column (d) — Cost or other basis
      "form-8865-schedule-o.0.part1.row_10_col_d": 90000,
      // Row 10, column (g) — no section 721(c) gain, no overall foreign loss
      "form-8865-schedule-o.0.part1.row_10_col_g": 0,
      // Totals, column (g) — Gain recognized on transfer
      "form-8865-schedule-o.0.part1.total_col_g": 0,
    },
    renderedText: {
      "form-8865-schedule-o.0.header.name_of_transferor": "Bryne Castellane",
      "form-8865-schedule-o.0.part1.row_10_col_a": "03/03/2025",
      "form-8865-schedule-o.0.part1.row_10_col_e": "30 years",
      "form-8865-schedule-o.0.part1.3a_percent_before_transfer": "40",
      "form-8865-schedule-o.0.part1.3b_percent_after_transfer": "45",
    },
    renderedChecked: [
      "form-8865-schedule-o.0.header.1a_section_721c_partnership_yes",
      "form-8865-schedule-o.0.header.1b_gain_deferral_method_yes",
      "form-8865-schedule-o.0.header.2_platform_contribution_no",
      "form-8865-schedule-o.0.part3.904f3_gain_recognition_no",
    ],
  },
  /*
   * His Schedule K-1 (Form 8865) with no amounts (facts.ts): the partnership's
   * row prints, and no amount reaches Form 1040.
   */
  "schedule-e": {
    engineFields: {
      // Line 32 — Total partnership and S corporation income or (loss)
      "schedule-e.1.line.32_total_partnership_s_corp_income": 0,
      // Line 41 — Total income or (loss)
      "schedule-e.1.line.41_total_income_or_loss": 0,
    },
    renderedText: {
      "schedule-e.1.line.28_row_a_col_a_name": "Montebrisa Vineyards S.a.s.",
      "schedule-e.1.line.28_row_a_col_b_entity_type": "P",
      "schedule-e.1.line.28_row_a_col_d_ein": "00-0008865",
    },
    renderedChecked: [
      "schedule-e.1.line.27_no",
      // (c) the partnership is a foreign partnership
      "schedule-e.1.line.28_row_a_col_c_foreign_partnership",
    ],
  },
  "schedule-1": {
    engineFields: {
      // Line 5 — Schedule E, line 41
      "schedule-1.0.line.5": 0,
      // Line 10 — Combine lines 1 through 7 and 9
      "schedule-1.0.line.10": 0,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 185000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 185000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 0,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 185000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 185000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 185000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 169250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 33467,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 33467,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 33467,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 33467,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 32400,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 32400,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 32400,
      // Line 37 — Amount you owe
      "form-1040.line.37": 1067,
    },
  },
};

export function bryneExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
