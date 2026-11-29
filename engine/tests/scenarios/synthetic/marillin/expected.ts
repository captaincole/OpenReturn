/*
 * marillin — LOCKED expected values, drafted from the engine's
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
  /* One schedule, the boycott of Israel: his engineering work and Tigris's pump sales, both in Iraq. */
  "form-5713-schedule-b": {
    engineFields: {
      // Line a, column (4) — his Iraqi tax on the engineering work
      "form-5713-schedule-b.0.line.a_col_4": 2600,
      // Line b, column (5) — his share of Tigris's boycott income
      "form-5713-schedule-b.0.line.b_col_5": 7400,
      // Line b, column (6) — the IC-DISC: (5,000 − 397.60) × 0.25 = 1,150.60
      "form-5713-schedule-b.0.line.b_col_6": 1151,
      // Line o, columns (4) to (6) — Schedule C lines 2b, 3b and 4b
      "form-5713-schedule-b.0.line.o_col_4": 2600,
      "form-5713-schedule-b.0.line.o_col_5": 7400,
      "form-5713-schedule-b.0.line.o_col_6": 1151,
    },
    renderedText: {
      "form-5713-schedule-b.0.header.name": "Marillin Ostrava",
      "form-5713-schedule-b.0.line.a_col_1": "Iraq",
      "form-5713-schedule-b.0.line.a_col_2": "541330",
      "form-5713-schedule-b.0.line.b_col_2": "423830",
    },
    renderedChecked: ["form-5713-schedule-b.0.header.boycott_country_israel"],
    renderedBlank: [
      "form-5713-schedule-b.0.header.boycott_country_other",
      "form-5713-schedule-b.0.line.c_col_1",
      "form-5713-schedule-b.0.line.o_col_7",
    ],
  },
  "form-5713-schedule-c": {
    engineFields: {
      // Line 2b — Specifically attributable taxes and income: amount from line o, column (4), Sche
      "form-5713-schedule-c.0.line.2b_specifically_attributable_amount": 2600,
      // Line 3b — Specifically attributable taxes and income: amount from line o, column (5), Sche
      "form-5713-schedule-c.0.line.3b_specifically_attributable_amount": 7400,
      // Line 4b — Specifically attributable taxes and income: amount from line o, column (6), Sche
      "form-5713-schedule-c.0.line.4b_specifically_attributable_amount": 1151,
    },
    // Line 1b — specifically attributable taxes and income
    renderedChecked: ["form-5713-schedule-c.0.line.1b_specifically_attributable_method"],
    renderedBlank: [
      "form-5713-schedule-c.0.line.1a_boycott_factor_method",
      "form-5713-schedule-c.0.line.2a1_foreign_tax_credit_before_adjustment",
      "form-5713-schedule-c.0.line.2a2_boycott_factor",
      "form-5713-schedule-c.0.line.3a5_subpart_f_boycott_income",
      "form-5713-schedule-c.0.line.4a3_ic_disc_boycott_income",
    ],
  },
  "form-1116": {
    engineFields: {
      // Line 1a — Gross income from sources within country shown above and of the type checked abo
      "form-1116.0.line.1a_gross_foreign_income_col_a": 46000,
      // Line 1a — Gross income from sources within country shown above and of the type checked abo
      "form-1116.0.line.1a_gross_foreign_income_total": 46000,
      // Line 3a — Certain itemized deductions or standard deduction, column A
      "form-1116.0.line.3a_itemized_or_standard_deduction_col_a": 15750,
      // Line 3c — Add lines 3a and 3b, column A
      "form-1116.0.line.3c_add_lines_3a_3b_col_a": 15750,
      // Line 3d — Gross foreign source income, column A
      "form-1116.0.line.3d_gross_foreign_source_income_col_a": 46000,
      // Line 3e — Gross income from all sources, column A
      "form-1116.0.line.3e_gross_income_all_sources_col_a": 138000,
      // Line 3g — Multiply line 3c by line 3f, column A
      "form-1116.0.line.3g_multiply_3c_by_3f_col_a": 5249,
      // Line 6 — Add lines 2, 3g, 4a, 4b, and 5, column A
      "form-1116.0.line.6_total_deductions_and_losses_col_a": 5249,
      // Line 6 — Add lines 2, 3g, 4a, 4b, and 5, Total (add cols. A, B, and C)
      "form-1116.0.line.6_total_deductions_and_losses_total": 5249,
      // Line 7 — Subtract line 6 from line 1a
      "form-1116.0.line.7_net_foreign_source_income": 40751,
      // Country A — In foreign currency, (p) Other foreign taxes paid or accrued (IQD, stated)
      "form-1116.0.line.row_a_foreign_currency_other_taxes_col_p": 5502000,
      // Country A — In U.S. dollars, (t) Other foreign taxes paid or accrued
      "form-1116.0.line.row_a_usd_other_taxes_col_t": 4200,
      // Country A — (u) Total foreign taxes paid or accrued (add cols. (q) through (t))
      "form-1116.0.line.row_a_total_foreign_taxes_col_u": 4200,
      // Line 8 — Add lines A through C, column (u)
      "form-1116.0.line.8_total_foreign_taxes_paid": 4200,
      // Line 9 — Enter the amount from line 8. These are your total foreign taxes paid or accrued
      "form-1116.1.line.9_foreign_taxes_from_line_8": 4200,
      // Line 11 — Add lines 9 and 10
      "form-1116.1.line.11_add_lines_9_10": 4200,
      // Line 12 — Reduction in foreign taxes
      "form-1116.1.line.12_reduction_in_foreign_taxes": 2600,
      // Line 14 — Combine lines 11, 12, and 13. This is the total amount of foreign taxes availabl
      "form-1116.1.line.14_foreign_taxes_available_for_credit": 1600,
      // Line 15 — Enter the amount from line 7. This is your taxable income or (loss) from sources
      "form-1116.1.line.15_foreign_taxable_income_from_line_7": 40751,
      // Line 17 — Combine the amounts on lines 15 and 16. This is your net foreign source taxable
      "form-1116.1.line.17_net_foreign_source_taxable_income": 40751,
      // Line 18 — Individuals: Enter the sum of (i) Form 1040, 1040-SR, or 1040-NR, line 11b, minu
      "form-1116.1.line.18_taxable_income_all_sources": 122250,
      // Line 20 — Individuals: Enter the total of Form 1040, 1040-SR, or 1040-NR, line 16, and Sch
      "form-1116.1.line.20_tax_before_credits": 22187,
      // Line 21 — Multiply line 20 by line 19 (maximum amount of credit)
      "form-1116.1.line.21_maximum_amount_of_credit": 7395,
      // Line 23 — Add lines 21 and 22
      "form-1116.1.line.23_add_lines_21_22": 7395,
      // Line 24 — Enter the smaller of line 14 or line 23
      "form-1116.1.line.24_smaller_of_line_14_or_23": 1600,
      // Line 28 — Credit for taxes on general category income
      "form-1116.1.line.28_credit_general_category_income": 1600,
      // Line 32 — Add lines 25 through 31
      "form-1116.1.line.32_add_lines_25_through_31": 1600,
      // Line 33 — Enter the smaller of line 20 or line 32
      "form-1116.1.line.33_smaller_of_line_20_or_32": 1600,
      // Line 35 — Subtract line 34 from line 33. This is your foreign tax credit
      "form-1116.1.line.35_foreign_tax_credit": 1600,
    },
  },
  "form-5713": {
    engineFields: {
      // Line 1 — Individuals: Enter adjusted gross income from your tax return
      "form-5713.0.line.1_individual_agi": 138000,
      // Line 6a — Foreign tax credit before the boycott reduction: Form 1116 line 32 without line 12's $2,600
      "form-5713.0.line.6a_foreign_tax_credit": 4200,
      // Line 6b — Deferral of earnings of controlled foreign corporations
      "form-5713.0.line.6b_cfc_deferral": 15200,
      // Line 6c — Deferral of IC-DISC income
      "form-5713.0.line.6c_ic_disc_deferral": 2210,
      // Line 13b, row a, column (6) — Number of requests — Total
      "form-5713.3.part2.13b_a_col_6": 1,
      // Line 13b, row a, column (8) — Number of agreements — Total
      "form-5713.3.part2.13b_a_col_8": 1,
      // Line 13b, row b, column (6) — Number of requests — Total
      "form-5713.3.part2.13b_b_col_6": 1,
      // Line 13b, row b, column (8) — Number of agreements — Total
      "form-5713.3.part2.13b_b_col_8": 1,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 1 — Foreign tax credit. Attach Form 1116 if required
      "schedule-3.0.line.1": 1600,
      // Line 8 — Add lines 1 through 4, 5a, 5b, and 7. Enter here and on Form 1040, line 20
      "schedule-3.0.line.8": 1600,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 138000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 138000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 138000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 138000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 138000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 122250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 22187,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 22187,
      // Line 20 — Amount from Schedule 3, line 8
      "form-1040.line.20": 1600,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 1600,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 20587,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 20587,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 22900,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 22900,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 22900,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 2313,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 2313,
    },
  },
};

export function marillinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
