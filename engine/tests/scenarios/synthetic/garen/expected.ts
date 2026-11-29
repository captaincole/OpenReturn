/*
 * garen — LOCKED expected values, drafted from the engine's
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
  "form-8854": {
    engineFields: {
      // Line 1 — U.S. income tax liability (after foreign tax credits), 1st year before expatriati
      "form-8854.0.part2_seca.1_tax_liability_year_1": 214300,
      // Line 1 — U.S. income tax liability (after foreign tax credits), 2nd year before expatriati
      "form-8854.0.part2_seca.1_tax_liability_year_2": 198750,
      // Line 1 — U.S. income tax liability (after foreign tax credits), 3rd year before expatriati
      "form-8854.0.part2_seca.1_tax_liability_year_3": 221400,
      // Line 1 — U.S. income tax liability (after foreign tax credits), 4th year before expatriati
      "form-8854.0.part2_seca.1_tax_liability_year_4": 205900,
      // Line 1 — U.S. income tax liability (after foreign tax credits), 5th year before expatriati
      "form-8854.0.part2_seca.1_tax_liability_year_5": 189650,
      // Line 2 — Enter your net worth on the date of your expatriation for tax purposes
      "form-8854.0.part2_seca.2_net_worth": 4179000,
      // Section B, Line 1 — Cash, including bank deposits, (a) FMV
      "form-8854.1.part2_secb.1_cash_col_a": 185000,
      // Section B, Line 1 — Cash, including bank deposits, (b) U.S. adjusted basis
      "form-8854.1.part2_secb.1_cash_col_b": 185000,
      // Section B, Line 2 — Marketable stock and securities issued by U.S. companies, (a) FMV
      "form-8854.1.part2_secb.2_us_marketable_stock_col_a": 1450000,
      // Section B, Line 2 — Marketable stock and securities issued by U.S. companies, (b) U.S. adj
      "form-8854.1.part2_secb.2_us_marketable_stock_col_b": 310000,
      // Section B, Line 3 — Marketable stock and securities issued by foreign companies, (a) FMV
      "form-8854.1.part2_secb.3_foreign_marketable_stock_col_a": 380000,
      // Section B, Line 3 — Marketable stock and securities issued by foreign companies, (b) U.S.
      "form-8854.1.part2_secb.3_foreign_marketable_stock_col_b": 455000,
      // Section B, Line 4 — Nonmarketable stock and securities issued by U.S. companies, (a) FMV
      "form-8854.1.part2_secb.4_us_nonmarketable_stock_col_a": 60000,
      // Section B, Line 4 — Nonmarketable stock and securities issued by U.S. companies, (b) U.S.
      "form-8854.1.part2_secb.4_us_nonmarketable_stock_col_b": 25000,
      // Section B, Line 5 — Nonmarketable stock and securities issued by foreign companies, (a) FM
      "form-8854.1.part2_secb.5_foreign_nonmarketable_stock_col_a": 240000,
      // Section B, Line 5 — Nonmarketable stock and securities issued by foreign companies, (b) U.
      "form-8854.1.part2_secb.5_foreign_nonmarketable_stock_col_b": 120000,
      // Section B, Line 5a — Separately state stock issued by foreign companies that would be cont
      "form-8854.1.part2_secb.5a_separately_stated_cfc_stock_col_a": 150000,
      // Section B, Line 5a — Separately state stock issued by foreign companies that would be cont
      "form-8854.1.part2_secb.5a_separately_stated_cfc_stock_col_b": 70000,
      // Section B, Line 6 — Pensions or similar retirement arrangements (both U.S. and foreign), (
      "form-8854.1.part2_secb.6_pensions_col_a": 420000,
      // Section B, Line 6 — Pensions or similar retirement arrangements (both U.S. and foreign), (
      "form-8854.1.part2_secb.6_pensions_col_b": 35000,
      // Section B, Line 7 — Deferred compensation (including stock options), (a) FMV
      "form-8854.1.part2_secb.7_deferred_compensation_col_a": 95000,
      // Section B, Line 7 — Deferred compensation (including stock options), (b) U.S. adjusted bas
      "form-8854.1.part2_secb.7_deferred_compensation_col_b": 12000,
      // Section B, Line 8 — Partnership interests, (a) FMV
      "form-8854.1.part2_secb.8_partnership_interests_col_a": 130000,
      // Section B, Line 8 — Partnership interests, (b) U.S. adjusted basis
      "form-8854.1.part2_secb.8_partnership_interests_col_b": 90000,
      // Section B, Line 9 — Assets held in trust, (a) FMV
      "form-8854.1.part2_secb.9_assets_held_in_trust_col_a": 75000,
      // Section B, Line 9 — Assets held in trust, (b) U.S. adjusted basis
      "form-8854.1.part2_secb.9_assets_held_in_trust_col_b": 60000,
      // Section B, Line 10 — Beneficial interests in trusts not included on line 9, (a) FMV
      "form-8854.1.part2_secb.10_trust_beneficial_interests_col_a": 110000,
      // Section B, Line 11 — Intangibles used in the United States, (a) FMV
      "form-8854.1.part2_secb.11_us_intangibles_col_a": 40000,
      // Section B, Line 11 — Intangibles used in the United States, (b) U.S. adjusted basis
      "form-8854.1.part2_secb.11_us_intangibles_col_b": 8000,
      // Section B, Line 12 — Intangibles used outside the United States, (a) FMV
      "form-8854.1.part2_secb.12_foreign_intangibles_col_a": 15000,
      // Section B, Line 12 — Intangibles used outside the United States, (b) U.S. adjusted basis
      "form-8854.1.part2_secb.12_foreign_intangibles_col_b": 4000,
      // Section B, Line 13 — Loans to U.S. persons, (a) FMV
      "form-8854.1.part2_secb.13_loans_to_us_persons_col_a": 50000,
      // Section B, Line 13 — Loans to U.S. persons, (b) U.S. adjusted basis
      "form-8854.1.part2_secb.13_loans_to_us_persons_col_b": 50000,
      // Section B, Line 14 — Loans to foreign persons, (a) FMV
      "form-8854.1.part2_secb.14_loans_to_foreign_persons_col_a": 20000,
      // Section B, Line 14 — Loans to foreign persons, (b) U.S. adjusted basis
      "form-8854.1.part2_secb.14_loans_to_foreign_persons_col_b": 20000,
      // Section B, Line 15 — Real property located in the United States, (a) FMV
      "form-8854.1.part2_secb.15_us_real_property_col_a": 720000,
      // Section B, Line 15 — Real property located in the United States, (b) U.S. adjusted basis
      "form-8854.1.part2_secb.15_us_real_property_col_b": 402000,
      // Section B, Line 16 — Real property located outside the United States, (a) FMV
      "form-8854.1.part2_secb.16_foreign_real_property_col_a": 515000,
      // Section B, Line 16 — Real property located outside the United States, (b) U.S. adjusted ba
      "form-8854.1.part2_secb.16_foreign_real_property_col_b": 260000,
      // Section B, Line 17 — Business property located in the United States, (a) FMV
      "form-8854.1.part2_secb.17_us_business_property_col_a": 30000,
      // Section B, Line 17 — Business property located in the United States, (b) U.S. adjusted bas
      "form-8854.1.part2_secb.17_us_business_property_col_b": 18000,
      // Section B, Line 18 — Business property located outside the United States, (a) FMV
      "form-8854.1.part2_secb.18_foreign_business_property_col_a": 12000,
      // Section B, Line 18 — Business property located outside the United States, (b) U.S. adjuste
      "form-8854.1.part2_secb.18_foreign_business_property_col_b": 9000,
      // Section B, Line 19 — Other assets, (a) FMV
      "form-8854.1.part2_secb.19_other_assets_col_a": 85000,
      // Section B, Line 19 — Other assets, (b) U.S. adjusted basis
      "form-8854.1.part2_secb.19_other_assets_col_b": 40000,
      // Section B, Line 20 — Total assets. Add lines 1 through 5 and lines 6 through 19. Don't inc
      "form-8854.1.part2_secb.20_total_assets_col_a": 4632000,
      // Section B, Line 20 — Total assets. Add lines 1 through 5 and lines 6 through 19. Don't inc
      "form-8854.1.part2_secb.20_total_assets_col_b": 2103000,
      // Section B, Line 21 — Installment obligations
      "form-8854.1.part2_secb.21_installment_obligations": 25000,
      // Section B, Line 22 — Mortgages, etc.
      "form-8854.1.part2_secb.22_mortgages": 410000,
      // Section B, Line 23 — Other liabilities
      "form-8854.1.part2_secb.23_other_liabilities": 18000,
      // Section B, Line 24 — Total liabilities. Add lines 21 through 23
      "form-8854.1.part2_secb.24_total_liabilities": 453000,
      // Section B, Line 25 — Net worth. Subtract line 24 from line 20, column (a)
      "form-8854.1.part2_secb.25_net_worth": 4179000,
      // Line 2, row 1 — (b) FMV on day before date of expatriation
      "form-8854.2.part2_secc.2_row1_fmv_col_b": 1450000,
      // Line 2, row 1 — (c) Cost or other basis
      "form-8854.2.part2_secc.2_row1_basis_col_c": 310000,
      // Line 2, row 1 — (d) Gain or (loss). Subtract (c) from (b)
      "form-8854.2.part2_secc.2_row1_gain_loss_col_d": 1140000,
      // Line 2, row 1 — (e) Gain after allocation of the exclusion amount
      "form-8854.2.part2_secc.2_row1_gain_after_exclusion_col_e": 573184,
      // Line 2, row 2 — (b) FMV on day before date of expatriation
      "form-8854.2.part2_secc.2_row2_fmv_col_b": 380000,
      // Line 2, row 2 — (c) Cost or other basis
      "form-8854.2.part2_secc.2_row2_basis_col_c": 455000,
      // Line 2, row 2 — (d) Gain or (loss). Subtract (c) from (b)
      "form-8854.2.part2_secc.2_row2_gain_loss_col_d": -75000,
      // Line 2, row 3 — (b) FMV on day before date of expatriation
      "form-8854.2.part2_secc.2_row3_fmv_col_b": 720000,
      // Line 2, row 3 — (c) Cost or other basis
      "form-8854.2.part2_secc.2_row3_basis_col_c": 402000,
      // Line 2, row 3 — (d) Gain or (loss). Subtract (c) from (b)
      "form-8854.2.part2_secc.2_row3_gain_loss_col_d": 318000,
      // Line 2, row 3 — (e) Gain after allocation of the exclusion amount
      "form-8854.2.part2_secc.2_row3_gain_after_exclusion_col_e": 159889,
      // Line 2, row 4 — (b) FMV on day before date of expatriation
      "form-8854.2.part2_secc.2_row4_fmv_col_b": 515000,
      // Line 2, row 4 — (c) Cost or other basis
      "form-8854.2.part2_secc.2_row4_basis_col_c": 300000,
      // Line 2, row 4 — (d) Gain or (loss). Subtract (c) from (b)
      "form-8854.2.part2_secc.2_row4_gain_loss_col_d": 215000,
      // Line 2, row 4 — (e) Gain after allocation of the exclusion amount
      "form-8854.2.part2_secc.2_row4_gain_after_exclusion_col_e": 108100,
      // Line 2, row 5 — (b) FMV on day before date of expatriation
      "form-8854.2.part2_secc.2_row5_fmv_col_b": 40000,
      // Line 2, row 5 — (c) Cost or other basis
      "form-8854.2.part2_secc.2_row5_basis_col_c": 8000,
      // Line 2, row 5 — (d) Gain or (loss). Subtract (c) from (b)
      "form-8854.2.part2_secc.2_row5_gain_loss_col_d": 32000,
      // Line 2, row 5 — (e) Gain after allocation of the exclusion amount
      "form-8854.2.part2_secc.2_row5_gain_after_exclusion_col_e": 16090,
      // Line 2, row 6 — (b) FMV on day before date of expatriation
      "form-8854.2.part2_secc.2_row6_fmv_col_b": 85000,
      // Line 2, row 6 — (c) Cost or other basis
      "form-8854.2.part2_secc.2_row6_basis_col_c": 40000,
      // Line 2, row 6 — (d) Gain or (loss). Subtract (c) from (b)
      "form-8854.2.part2_secc.2_row6_gain_loss_col_d": 45000,
      // Line 2, row 6 — (e) Gain after allocation of the exclusion amount
      "form-8854.2.part2_secc.2_row6_gain_after_exclusion_col_e": 22625,
      // Line 2, row 7 — (b) FMV on day before date of expatriation
      "form-8854.2.part2_secc.2_row7_fmv_col_b": 130000,
      // Line 2, row 7 — (c) Cost or other basis
      "form-8854.2.part2_secc.2_row7_basis_col_c": 90000,
      // Line 2, row 7 — (d) Gain or (loss). Subtract (c) from (b)
      "form-8854.2.part2_secc.2_row7_gain_loss_col_d": 40000,
      // Line 2, row 7 — (e) Gain after allocation of the exclusion amount
      "form-8854.2.part2_secc.2_row7_gain_after_exclusion_col_e": 20112,
      // Line 3 — Total. Add the amounts in column (d)
      "form-8854.2.part2_secc.3_total_gain_loss_col_d": 1715000,
      // Line 3 — Total. Add the amounts in column (e)
      "form-8854.2.part2_secc.3_total_gain_after_exclusion_col_e": 900000,
    },
  },
  "form-8959": {
    engineFields: {
      // Line 1 — Medicare wages and tips from Form W-2, box 5
      "form-8959.0.line.1_medicare_wages_tips": 410000,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 410000,
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-8959.0.line.6_excess_medicare_wages": 210000,
      // Line 7 — Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9% (0.009)
      "form-8959.0.line.7_additional_medicare_tax_wages": 1890,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 1890,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 5945,
      // Line 20 — Enter the amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 410000,
      // Line 21 — Multiply line 20 by 1.45% (0.0145). Regular Medicare tax withholding on Medicare
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 5945,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 1890,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 1890,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 410000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 410000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 1890,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 98000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 98000,
    },
  },
};

export function garenExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
