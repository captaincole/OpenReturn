/*
 * tamra — LOCKED expected values, drafted from the engine's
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
  "form-8993": {
    engineFields: {
      // Line 1 — Gross income
      "form-8993.0.part1.1_gross_income": 2400000,
      // Line 2a — Income included under section 951(a)(1)
      "form-8993.0.part1.2a_income_under_951a1": 120000,
      // Line 2b — Income included under section 951A
      "form-8993.0.part1.2b_income_under_951a": 300000,
      // Line 2c — Financial services income
      "form-8993.0.part1.2c_financial_services_income": 15000,
      // Line 2d — CFC dividends
      "form-8993.0.part1.2d_cfc_dividends": 40000,
      // Line 2e — Domestic oil and gas extraction income
      "form-8993.0.part1.2e_domestic_oil_gas_income": 10000,
      // Line 2f — Foreign branch income
      "form-8993.0.part1.2f_foreign_branch_income": 25000,
      // Line 2g — Income and gain from the sale or other disposition of intangible property under
      "form-8993.0.part1.2g_intangible_property_disposition": 30000,
      // Line 2h — Income and gain from the sale or other disposition of certain other property und
      "form-8993.0.part1.2h_other_property_disposition": 20000,
      // Line 3 — Total exclusions (add lines 2a through 2h)
      "form-8993.0.part1.3_total_exclusions": 560000,
      // Line 4 — Gross DEI (subtract line 3 from line 1)
      "form-8993.0.part1.4_gross_dei": 1840000,
      // Line 5 — Deductions properly allocable to the amount on line 4
      "form-8993.0.part1.5_allocable_deductions": 640000,
      // Line 6 — DEI (subtract line 5 from line 4)
      "form-8993.0.part1.6_dei": 1200000,
      // Line 7a — Deemed tangible income return (DTIR) (10% of QBAI)
      "form-8993.0.part1.7a_dtir": 300000,
      // Line 7b — DTIR (10% of QBAI) from partnerships
      "form-8993.0.part1.7b_dtir_partnerships": 50000,
      // Line 7c — Total DTIR (add lines 7a and 7b)
      "form-8993.0.part1.7c_total_dtir": 350000,
      // Line 8 — DII (subtract line 7c from line 6)
      "form-8993.0.part1.8_dii": 850000,
      // Line 9a, column (A) — Gross receipts: foreign-derived income from all sales of general pro
      "form-8993.0.part2.9a_col_a": 900000,
      // Line 9a, column (B) — Gross receipts: foreign-derived income from all sales of intangible
      "form-8993.0.part2.9a_col_b": 150000,
      // Line 9a, column (C) — Gross receipts: foreign-derived income from all services
      "form-8993.0.part2.9a_col_c": 200000,
      // Line 9a, column (D) — Gross receipts: total (add columns (A) through (C))
      "form-8993.0.part2.9a_col_d": 1250000,
      // Line 9b, column (A) — Gross receipts from partnerships: foreign-derived income from all sa
      "form-8993.0.part2.9b_col_a": 100000,
      // Line 9b, column (B) — Gross receipts from partnerships: foreign-derived income from all sa
      "form-8993.0.part2.9b_col_b": 20000,
      // Line 9b, column (C) — Gross receipts from partnerships: foreign-derived income from all se
      "form-8993.0.part2.9b_col_c": 30000,
      // Line 9b, column (D) — Gross receipts from partnerships: total (add columns (A) through (C)
      "form-8993.0.part2.9b_col_d": 150000,
      // Line 9c, column (A) — Total gross receipts (add lines 9a and 9b): general property
      "form-8993.0.part2.9c_col_a": 1000000,
      // Line 9c, column (B) — Total gross receipts (add lines 9a and 9b): intangible property
      "form-8993.0.part2.9c_col_b": 170000,
      // Line 9c, column (C) — Total gross receipts (add lines 9a and 9b): services
      "form-8993.0.part2.9c_col_c": 230000,
      // Line 9c, column (D) — Total gross receipts (add lines 9a and 9b): total
      "form-8993.0.part2.9c_col_d": 1400000,
      // Line 10a, column (A) — Cost of goods sold (COGS): general property
      "form-8993.0.part2.10a_col_a": 400000,
      // Line 10a, column (B) — Cost of goods sold (COGS): intangible property
      "form-8993.0.part2.10a_col_b": 10000,
      // Line 10a, column (C) — Cost of goods sold (COGS): services
      "form-8993.0.part2.10a_col_c": 40000,
      // Line 10a, column (D) — Cost of goods sold (COGS): total
      "form-8993.0.part2.10a_col_d": 450000,
      // Line 10b, column (A) — COGS from partnerships: general property
      "form-8993.0.part2.10b_col_a": 50000,
      // Line 10b, column (B) — COGS from partnerships: intangible property
      "form-8993.0.part2.10b_col_b": 5000,
      // Line 10b, column (C) — COGS from partnerships: services
      "form-8993.0.part2.10b_col_c": 10000,
      // Line 10b, column (D) — COGS from partnerships: total
      "form-8993.0.part2.10b_col_d": 65000,
      // Line 10c, column (A) — Total COGS (add lines 10a and 10b): general property
      "form-8993.0.part2.10c_col_a": 450000,
      // Line 10c, column (B) — Total COGS (add lines 10a and 10b): intangible property
      "form-8993.0.part2.10c_col_b": 15000,
      // Line 10c, column (C) — Total COGS (add lines 10a and 10b): services
      "form-8993.0.part2.10c_col_c": 50000,
      // Line 10c, column (D) — Total COGS (add lines 10a and 10b): total
      "form-8993.0.part2.10c_col_d": 515000,
      // Line 11, column (A) — Gross FDDEI (subtract line 10c from line 9c): general property
      "form-8993.0.part2.11_col_a": 550000,
      // Line 11, column (B) — Gross FDDEI (subtract line 10c from line 9c): intangible property
      "form-8993.0.part2.11_col_b": 155000,
      // Line 11, column (C) — Gross FDDEI (subtract line 10c from line 9c): services
      "form-8993.0.part2.11_col_c": 180000,
      // Line 11, column (D) — Gross FDDEI (subtract line 10c from line 9c): total
      "form-8993.0.part2.11_col_d": 885000,
      // Line 12, column (A) — Allocable deductions: general property
      "form-8993.0.part2.12_col_a": 60000,
      // Line 12, column (B) — Allocable deductions: intangible property
      "form-8993.0.part2.12_col_b": 15000,
      // Line 12, column (C) — Allocable deductions: services
      "form-8993.0.part2.12_col_c": 25000,
      // Line 12, column (D) — Allocable deductions: total
      "form-8993.0.part2.12_col_d": 100000,
      // Line 13, column (A) — Allocable deductions from partnerships: general property
      "form-8993.0.part2.13_col_a": 8000,
      // Line 13, column (B) — Allocable deductions from partnerships: intangible property
      "form-8993.0.part2.13_col_b": 2000,
      // Line 13, column (C) — Allocable deductions from partnerships: services
      "form-8993.0.part2.13_col_c": 5000,
      // Line 13, column (D) — Allocable deductions from partnerships: total
      "form-8993.0.part2.13_col_d": 15000,
      // Line 14, column (D) — Interest deductions
      "form-8993.0.part2.14_col_d": 45000,
      // Line 15, column (D) — Research and experimental deductions
      "form-8993.0.part2.15_col_d": 30000,
      // Line 16, column (D) — Other apportioned deductions
      "form-8993.0.part2.16_col_d": 20000,
      // Line 17, column (D) — Other apportioned deductions from partnerships
      "form-8993.0.part2.17_col_d": 5000,
      // Line 18, column (D) — Total deductions (add lines 12 through 17)
      "form-8993.0.part2.18_col_d": 215000,
      // Line 19, column (D) — FDDEI (subtract line 18 from line 11)
      "form-8993.0.part2.19_col_d": 670000,
      // Line 21 — FDII (multiply line 8 by line 20)
      "form-8993.0.part3.21_fdii": 474555,
      // Line 22 — GILTI inclusion
      "form-8993.0.part3.22_gilti_inclusion": 250000,
      // Line 23 — Total FDII and GILTI (add lines 21 and 22)
      "form-8993.0.part3.23_total_fdii_and_gilti": 724555,
      // Line 24 — Taxable income
      "form-8993.0.part3.24_taxable_income": 420000,
      // Line 25 — Excess FDII and GILTI over taxable income (subtract line 24 from line 23)
      "form-8993.0.part3.25_excess_over_taxable_income": 304555,
      // Line 26 — FDII reduction (divide line 21 by line 23; multiply by line 25)
      "form-8993.0.part3.26_fdii_reduction": 199472,
      // Line 27 — GILTI reduction (subtract line 26 from line 25)
      "form-8993.0.part3.27_gilti_reduction": 105083,
      // Line 28 — FDII deduction
      "form-8993.0.part3.28_fdii_deduction": 103156,
      // Line 29 — GILTI deduction
      "form-8993.0.part3.29_gilti_deduction": 97459,
    },
    // Line 20: 670,000 / 1,200,000 = 0.558333, printed to 4 places (DECISIONS.md, 8993-1).
    renderedText: {
      "form-8993.0.header.name_of_person_filing": "Tamra Quillfeather",
      "form-8993.0.header.identifying_number": "400-00-8993",
      "form-8993.0.part3.20_foreign_derived_ratio": "0.5583",
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 185000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 185000,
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
      "form-1040.line.25a": 34000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 34000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 34000,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 533,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 533,
    },
  },
};

export function tamraExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
