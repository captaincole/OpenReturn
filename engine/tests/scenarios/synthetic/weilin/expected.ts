/*
 * weilin — LOCKED expected values, drafted from the engine's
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
  /*
   * Form 7204 has no amounts. The golden copy is the first contested tax, the
   * German assessment (facts.ts); the Japanese copy is checked in
   * tests/unit/federal/7204/form.test.ts. Checked by hand against the
   * rendered PDF (README.md).
   */
  "form-7204": {
    renderedText: {
      "form-7204.0.header.consenting_taxpayer_names": "Weilin Tamsworth & Odalys Tamsworth",
      "form-7204.0.header.identifying_number": "400-00-7204",
      "form-7204.0.header.spouse_ssn": "400-00-7205",
      "form-7204.0.header.street_address": "4410 Linden Ave N Apt 3B",
      "form-7204.0.header.city_state_zip": "Seattle, WA 98103",
      "form-7204.0.line.1_tax_year_ended_month": "12",
      "form-7204.0.line.1_tax_year_ended_day": "31",
      "form-7204.0.line.1_tax_year_ended_year": "2025",
      "form-7204.0.line.6a_contest_description_1":
        "Foreign initiated audit of 2024 wages for services in Munich; German individual income tax",
      "form-7204.0.line.6a_contest_description_2":
        "(Einkommensteuer); objection (Einspruch) at the Munich tax office.",
      "form-7204.0.line.6b_payor_name": "Weilin Tamsworth",
      "form-7204.0.line.6b_payor_ein_or_reference_id": "400-00-7204",
      "form-7204.0.line.6c_contested_tax_reference_id": "202512GM0001",
      "form-7204.0.line.6d_country_code": "GM",
      "form-7204.0.line.6e_amount_remitted_local_currency": "EUR 10,000.00",
      "form-7204.0.line.6e_remittance_details_continued":
        "Remitted 03/14/2025 (EUR 6,000.00); 09/15/2025 (EUR 4,000.00)",
    },
    // Cash basis: Form 1116 checks box (j), "Paid".
    renderedChecked: ["form-7204.0.header.reason_cash_basis"],
    renderedBlank: ["form-7204.0.header.reason_accrual_basis"],
  },
  "form-1116": {
    engineFields: {
      // Line 1a — Gross income from sources within country shown above and of the type checked abo
      "form-1116.0.line.1a_gross_foreign_income_col_a": 65000,
      // Line 1a — Gross income from sources within country shown above and of the type checked abo
      "form-1116.0.line.1a_gross_foreign_income_col_b": 28000,
      // Line 1a — Gross income from sources within country shown above and of the type checked abo
      "form-1116.0.line.1a_gross_foreign_income_total": 93000,
      // Line 3a — Certain itemized deductions or standard deduction, column A
      "form-1116.0.line.3a_itemized_or_standard_deduction_col_a": 31500,
      // Line 3a — Certain itemized deductions or standard deduction, column B
      "form-1116.0.line.3a_itemized_or_standard_deduction_col_b": 31500,
      // Line 3c — Add lines 3a and 3b, column A
      "form-1116.0.line.3c_add_lines_3a_3b_col_a": 31500,
      // Line 3c — Add lines 3a and 3b, column B
      "form-1116.0.line.3c_add_lines_3a_3b_col_b": 31500,
      // Line 3d — Gross foreign source income, column A
      "form-1116.0.line.3d_gross_foreign_source_income_col_a": 65000,
      // Line 3d — Gross foreign source income, column B
      "form-1116.0.line.3d_gross_foreign_source_income_col_b": 28000,
      // Line 3e — Gross income from all sources, column A
      "form-1116.0.line.3e_gross_income_all_sources_col_a": 403000,
      // Line 3e — Gross income from all sources, column B
      "form-1116.0.line.3e_gross_income_all_sources_col_b": 403000,
      // Line 3g — Multiply line 3c by line 3f, column A
      "form-1116.0.line.3g_multiply_3c_by_3f_col_a": 5081,
      // Line 3g — Multiply line 3c by line 3f, column B
      "form-1116.0.line.3g_multiply_3c_by_3f_col_b": 2189,
      // Line 6 — Add lines 2, 3g, 4a, 4b, and 5, column A
      "form-1116.0.line.6_total_deductions_and_losses_col_a": 5081,
      // Line 6 — Add lines 2, 3g, 4a, 4b, and 5, column B
      "form-1116.0.line.6_total_deductions_and_losses_col_b": 2189,
      // Line 6 — Add lines 2, 3g, 4a, 4b, and 5, Total (add cols. A, B, and C)
      "form-1116.0.line.6_total_deductions_and_losses_total": 7270,
      // Line 7 — Subtract line 6 from line 1a
      "form-1116.0.line.7_net_foreign_source_income": 85730,
      // Country A — In foreign currency, (p) Other foreign taxes paid or accrued
      "form-1116.0.line.row_a_foreign_currency_other_taxes_col_p": 24000,
      // Country A — In U.S. dollars, (t) Other foreign taxes paid or accrued
      "form-1116.0.line.row_a_usd_other_taxes_col_t": 27040,
      // Country A — (u) Total foreign taxes paid or accrued (add cols. (q) through (t))
      "form-1116.0.line.row_a_total_foreign_taxes_col_u": 27040,
      // Country B — In foreign currency, (p) Other foreign taxes paid or accrued
      "form-1116.0.line.row_b_foreign_currency_other_taxes_col_p": 1700000,
      // Country B — In U.S. dollars, (t) Other foreign taxes paid or accrued
      "form-1116.0.line.row_b_usd_other_taxes_col_t": 11480,
      // Country B — (u) Total foreign taxes paid or accrued (add cols. (q) through (t))
      "form-1116.0.line.row_b_total_foreign_taxes_col_u": 11480,
      // Line 8 — Add lines A through C, column (u)
      "form-1116.0.line.8_total_foreign_taxes_paid": 38520,
      // Line 9 — Enter the amount from line 8. These are your total foreign taxes paid or accrued
      "form-1116.1.line.9_foreign_taxes_from_line_8": 38520,
      // Line 11 — Add lines 9 and 10
      "form-1116.1.line.11_add_lines_9_10": 38520,
      // Line 14 — Combine lines 11, 12, and 13. This is the total amount of foreign taxes availabl
      "form-1116.1.line.14_foreign_taxes_available_for_credit": 38520,
      // Line 15 — Enter the amount from line 7. This is your taxable income or (loss) from sources
      "form-1116.1.line.15_foreign_taxable_income_from_line_7": 85730,
      // Line 17 — Combine the amounts on lines 15 and 16. This is your net foreign source taxable
      "form-1116.1.line.17_net_foreign_source_taxable_income": 85730,
      // Line 18 — Individuals: Enter the sum of (i) Form 1040, 1040-SR, or 1040-NR, line 11b, minu
      "form-1116.1.line.18_taxable_income_all_sources": 371500,
      // Line 20 — Individuals: Enter the total of Form 1040, 1040-SR, or 1040-NR, line 16, and Sch
      "form-1116.1.line.20_tax_before_credits": 74854,
      // Line 21 — Multiply line 20 by line 19 (maximum amount of credit)
      "form-1116.1.line.21_maximum_amount_of_credit": 17276,
      // Line 23 — Add lines 21 and 22
      "form-1116.1.line.23_add_lines_21_22": 17276,
      // Line 24 — Enter the smaller of line 14 or line 23
      "form-1116.1.line.24_smaller_of_line_14_or_23": 17276,
      // Line 28 — Credit for taxes on general category income
      "form-1116.1.line.28_credit_general_category_income": 17276,
      // Line 32 — Add lines 25 through 31
      "form-1116.1.line.32_add_lines_25_through_31": 17276,
      // Line 33 — Enter the smaller of line 20 or line 32
      "form-1116.1.line.33_smaller_of_line_20_or_32": 17276,
      // Line 35 — Subtract line 34 from line 33. This is your foreign tax credit
      "form-1116.1.line.35_foreign_tax_credit": 17276,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 1 — Foreign tax credit. Attach Form 1116 if required
      "schedule-3.0.line.1": 17276,
      // Line 8 — Add lines 1 through 4, 5a, 5b, and 7. Enter here and on Form 1040, line 20
      "schedule-3.0.line.8": 17276,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 403000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 403000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 403000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 403000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 403000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 371500,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 74854,
      // Line 17 — Schedule 2 line 3: Form 6251 files, and its line 11 is 0 (form-6251 below).
      "form-1040.line.17": 0,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 74854,
      // Line 20 — Amount from Schedule 3, line 8
      "form-1040.line.20": 17276,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 17276,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 57578,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 1377,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 58955,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 70300,
      // Line 25c — Federal income tax withheld from other forms (see instructions)
      "form-1040.line.25c": 558,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 70858,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 70858,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 11903,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 11903,
    },
  },
  "schedule-2": {
    engineFields: {
      // Lines 2 and 3: Form 6251 line 11 (form-6251 below).
      "schedule-2.0.line.2_alternative_minimum_tax": 0,
      "schedule-2.0.line.3_total_lines_1z_and_2": 0,

      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 1377,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 1377,
    },
  },
  // Added by hand: Form 8959 carries the Additional Medicare Tax and its withholding (README.md).
  "form-8959": {
    engineFields: {
      "form-8959.0.line.1_medicare_wages_tips": 403000,
      "form-8959.0.line.4_total_medicare_wages": 403000,
      "form-8959.0.line.5_filing_status_threshold_wages": 250000,
      "form-8959.0.line.6_excess_medicare_wages": 153000,
      "form-8959.0.line.7_additional_medicare_tax_wages": 1377,
      "form-8959.0.line.18_total_additional_medicare_tax": 1377,
      "form-8959.0.line.19_medicare_tax_withheld": 6402,
      "form-8959.0.line.20_medicare_wages_from_line1": 403000,
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 5844,
      "form-8959.0.line.22_additional_medicare_tax_withholding_wages": 558,
      "form-8959.0.line.24_total_additional_medicare_tax_withholding": 558,
    },
  },
  /*
   * Added by hand: Form 6251 files by its own lines (line 7 is more than line 10,
   * who must file statement 1). Line 8, the AMT foreign tax credit, is line 35 of
   * the AMT Forms 1116: 16,086 (93,000 / 403,000 × 69,698).
   * Line 9 is less than line 10, so line 11 is 0 (README.md).
   */
  "form-6251": {
    engineFields: {
      "form-6251.0.line.1a_deductions_less_schedule_1a": 31500,
      "form-6251.0.line.1b_taxable_income_start": 371500,
      "form-6251.0.line.2a_taxes_or_standard_deduction": 31500,
      "form-6251.0.line.4_alternative_minimum_taxable_income": 403000,
      "form-6251.0.line.5_exemption": 137000,
      "form-6251.0.line.6_amti_less_exemption": 266000,
      "form-6251.0.line.7_tax_on_line_6": 69698,
      "form-6251.0.line.8_amt_foreign_tax_credit": 16086,
      "form-6251.0.line.9_tentative_minimum_tax": 53612,
      "form-6251.0.line.10_regular_tax_less_credits": 57578,
      "form-6251.0.line.11_amt": 0,
    },
  },
};

export function weilinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
