/*
 * ivara — LOCKED expected values, drafted from the engine's
 * output on 2026-12-02 (scripts/draftExpected.ts).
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
      "schedule-c.0.line.1": 180000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 180000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 180000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 180000,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 12000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 30000,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 60000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 102000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 78000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 78000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 78000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 78000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 72033,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 72033,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 72033,
      // Line 8a — Total social security wages and tips (total of boxes 3 and 7 on Form(s) W-2) and
      "schedule-se.0.line.8a": 176100,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 2089,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 2089,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 1045,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 2 — Fair Rental Days (Property A)
      "schedule-e.0.line.2_fair_rental_days_a": 365,
      // Line 3 — Rents received (Property A)
      "schedule-e.0.line.3_rents_received_a": 42000,
      // Line 9 — Insurance (Property A)
      "schedule-e.0.line.9_insurance_a": 3000,
      // Line 14 — Repairs (Property A)
      "schedule-e.0.line.14_repairs_a": 4000,
      // Line 16 — Taxes (Property A)
      "schedule-e.0.line.16_taxes_a": 5000,
      // Line 20 — Total expenses. Add lines 5 through 19 (Property A)
      "schedule-e.0.line.20_total_expenses_a": 12000,
      // Line 21 — Subtract line 20 from line 3 (rents) and/or 4 (royalties) (Property A)
      "schedule-e.0.line.21_income_or_loss_a": 30000,
      // Line 23a — Total of all amounts reported on line 3 for all rental properties
      "schedule-e.0.line.23a_total_rents": 42000,
      // Line 23e — Total of all amounts reported on line 20 for all properties
      "schedule-e.0.line.23e_total_expenses": 12000,
      // Line 24 — Income. Add positive amounts shown on line 21. Do not include any losses
      "schedule-e.0.line.24_income": 30000,
      // Line 26 — Total rental real estate and royalty income or (loss). Combine lines 24 and 25
      "schedule-e.0.line.26_total_income_or_loss": 30000,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 30000,
    },
  },
  "form-8582": {
    engineFields: {
      // Line 1a — Rental real estate activities with active participation: activities with net inc
      "form-8582.0.line.1a_rental_net_income": 30000,
      // Line 1d — Combine lines 1a, 1b, and 1c
      "form-8582.0.line.1d_rental_combined": 30000,
      // Line 3 — Combine lines 1d and 2d and subtract any prior year unallowed CRD
      "form-8582.0.line.3_combined": 30000,
      // Part IV Row 1 — (a) Current year net income (line 1a)
      "form-8582.0.part4.row_1_col_a_net_income": 30000,
      // Part IV Row 1 — (d) Overall gain
      "form-8582.0.part4.row_1_col_d_gain": 30000,
      // Part IV Total — (a) Current year net income (line 1a)
      "form-8582.0.part4.total_col_a_net_income": 30000,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 78000,
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 30000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 108000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 1045,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 1045,
    },
  },
  "form-8995-a-schedule-c": {
    engineFields: {
      // Line 1, row A (a) — Qualified business income/(loss)
      "form-8995-a-schedule-c.0.line.1_col_a_qbi_a": 30000,
      // Line 1, row A (b) — Reduction for loss netting
      "form-8995-a-schedule-c.0.line.1_col_b_loss_netting_a": 6732,
      // Line 1, row A (c) — Adjusted qualified business income. Combine (a) and (b). If zero or le
      "form-8995-a-schedule-c.0.line.1_col_c_adjusted_qbi_a": 23268,
      // Line 1, row B (a) — Qualified business income/(loss)
      "form-8995-a-schedule-c.0.line.1_col_a_qbi_b": 76955,
      // Line 1, row B (b) — Reduction for loss netting
      "form-8995-a-schedule-c.0.line.1_col_b_loss_netting_b": 17268,
      // Line 1, row B (c) — Adjusted qualified business income. Combine (a) and (b). If zero or le
      "form-8995-a-schedule-c.0.line.1_col_c_adjusted_qbi_b": 59687,
      // Line 2 — Qualified business net (loss) carryforward from prior years
      "form-8995-a-schedule-c.0.line.2_prior_year_carryforward": 24000,
      // Line 3 — Total of the trades, businesses, or aggregations losses. Combine the negative amo
      "form-8995-a-schedule-c.0.line.3_total_losses": 24000,
      // Line 4 — Total of the trades, businesses, or aggregations income. Add the positive amounts
      "form-8995-a-schedule-c.0.line.4_total_income": 106955,
      // Line 5 — Losses netted with income of other trades, businesses, or aggregations. Enter in
      "form-8995-a-schedule-c.0.line.5_losses_netted": 24000,
      // Line 6 — verified by hand: line 3 less line 5 is 0, nothing carries to 2026
      "form-8995-a-schedule-c.0.line.6_net_loss_carryforward": 0,
    },
  },
  "form-8995-a": {
    engineFields: {
      // Line 2 — Qualified business income from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.2_a": 23268,
      // Line 2 — Qualified business income from the trade, business, or aggregation (Column B)
      "form-8995-a.0.line.2_b": 59687,
      // Line 3 — Multiply line 2 by 20% (0.20) (Column A)
      "form-8995-a.0.line.3_a": 4654,
      // Line 3 — Multiply line 2 by 20% (0.20) (Column B)
      "form-8995-a.0.line.3_b": 11937,
      // Line 4 — Allocable share of W-2 wages from the trade, business, or aggregation (Column B)
      "form-8995-a.0.line.4_b": 60000,
      // Line 5 — Multiply line 4 by 50% (0.50) (Column B)
      "form-8995-a.0.line.5_b": 30000,
      // Line 6 — Multiply line 4 by 25% (0.25) (Column B)
      "form-8995-a.0.line.6_b": 15000,
      // Line 7 — Allocable share of the unadjusted basis immediately after acquisition (UBIA) of a
      "form-8995-a.0.line.7_a": 300000,
      // Line 7 — Allocable share of the unadjusted basis immediately after acquisition (UBIA) of a
      "form-8995-a.0.line.7_b": 40000,
      // Line 8 — Multiply line 7 by 2.5% (0.025) (Column A)
      "form-8995-a.0.line.8_a": 7500,
      // Line 8 — Multiply line 7 by 2.5% (0.025) (Column B)
      "form-8995-a.0.line.8_b": 1000,
      // Line 9 — Add lines 6 and 8 (Column A)
      "form-8995-a.0.line.9_a": 7500,
      // Line 9 — Add lines 6 and 8 (Column B)
      "form-8995-a.0.line.9_b": 16000,
      // Line 10 — Enter the greater of line 5 or line 9 (Column A)
      "form-8995-a.0.line.10_a": 7500,
      // Line 10 — Enter the greater of line 5 or line 9 (Column B)
      "form-8995-a.0.line.10_b": 30000,
      // Line 11 — W-2 wage and UBIA of qualified property limitation. Enter the smaller of line 3
      "form-8995-a.0.line.11_a": 4654,
      // Line 11 — W-2 wage and UBIA of qualified property limitation. Enter the smaller of line 3
      "form-8995-a.0.line.11_b": 11937,
      // Line 13 — Qualified business income deduction before patron reduction. Enter the greater o
      "form-8995-a.0.line.13_a": 4654,
      // Line 13 — Qualified business income deduction before patron reduction. Enter the greater o
      "form-8995-a.0.line.13_b": 11937,
      // Line 15 — Qualified business income component. Subtract line 14 from line 13 (Column A)
      "form-8995-a.0.line.15_a": 4654,
      // Line 15 — Qualified business income component. Subtract line 14 from line 13 (Column B)
      "form-8995-a.0.line.15_b": 11937,
      // Line 16 — Total qualified business income component. Add all amounts reported on line 15
      "form-8995-a.0.line.16": 16591,
      // Line 27 — Total qualified business income component from all qualified trades, businesses,
      "form-8995-a.1.line.27": 16591,
      // Line 32 — Qualified business income deduction before the income limitation. Add lines 27 a
      "form-8995-a.1.line.32": 16591,
      // Line 33 — Taxable income before qualified business income deduction
      "form-8995-a.1.line.33": 351205,
      // Line 35 — Subtract line 34 from line 33. If zero or less, enter -0-
      "form-8995-a.1.line.35": 351205,
      // Line 36 — Income limitation. Multiply line 35 by 20% (0.20)
      "form-8995-a.1.line.36": 70241,
      // Line 37 — Qualified business income deduction before the domestic production activities de
      "form-8995-a.1.line.37": 16591,
      // Line 39 — Total qualified business income deduction. Add lines 37 and 38
      "form-8995-a.1.line.39": 16591,
    },
  },
  "form-8959": {
    engineFields: {
      // Line 1 — Medicare wages and tips from Form W-2, box 5
      "form-8959.0.line.1_medicare_wages_tips": 260000,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 260000,
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-8959.0.line.6_excess_medicare_wages": 60000,
      // Line 7 — Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9% (0.009)
      "form-8959.0.line.7_additional_medicare_tax_wages": 540,
      // Line 8 — Self-employment income from Schedule SE (Form 1040), Part I, line 6
      "form-8959.0.line.8_self_employment_income": 72033,
      // Line 9 — Enter the following amount for your filing status
      "form-8959.0.line.9_filing_status_threshold_se": 200000,
      // Line 10 — Enter the amount from line 4
      "form-8959.0.line.10_medicare_wages_from_line4": 260000,
      // Line 12 — Subtract line 11 from line 8. If zero or less, enter -0-
      "form-8959.0.line.12_excess_se_income": 72033,
      // Line 13 — Additional Medicare Tax on self-employment income. Multiply line 12 by 0.9% (0.0
      "form-8959.0.line.13_additional_medicare_tax_se": 648,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 1188,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 3770,
      // Line 20 — Enter the amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 260000,
      // Line 21 — Multiply line 20 by 1.45% (0.0145). Regular Medicare tax withholding on Medicare
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 3770,
    },
  },
  "form-8960": {
    engineFields: {
      // Line 4a — Rental real estate, royalties, partnerships, S corporations, trusts, trades or bu
      "form-8960.0.line.4a": 108000,
      // Line 4b — Adjustment for net income or loss derived in the ordinary course of a non-section
      "form-8960.0.line.4b": -78000,
      // Line 4c — Combine lines 4a and 4b
      "form-8960.0.line.4c": 30000,
      // Line 8 — Total investment income. Combine lines 1, 2, 3, 4c, 5d, 6, and 7
      "form-8960.0.line.8": 30000,
      // Line 12 — Net investment income. Subtract Part II, line 11, from Part I, line 8. If zero o
      "form-8960.0.line.12": 30000,
      // Line 13 — Modified adjusted gross income (see instructions)
      "form-8960.0.line.13": 366955,
      // Line 14 — Threshold based on filing status (see instructions)
      "form-8960.0.line.14": 200000,
      // Line 15 — Subtract line 14 from line 13. If zero or less, enter -0-
      "form-8960.0.line.15": 166955,
      // Line 16 — Enter the smaller of line 12 or line 15
      "form-8960.0.line.16": 30000,
      // Line 17 — Net investment income tax for individuals. Multiply line 16 by 3.8% (0.038)
      "form-8960.0.line.17": 1140,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 2089,
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 1188,
      // Line 12 — Net investment income tax. Attach Form 8960
      "schedule-2.0.line.12_net_investment_income_tax": 1140,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 4417,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 260000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 260000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 108000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 368000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 1045,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 366955,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 366955,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 16591,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 32341,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 334614,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 86662,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 86662,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 86662,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 4417,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 91079,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 52000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 52000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 52000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 39079,
    },
  },
};

export function ivaraExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
