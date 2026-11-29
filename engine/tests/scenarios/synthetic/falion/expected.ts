/*
 * falion — LOCKED expected values, drafted from the engine's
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
  /* One schedule, the boycott of Israel: Qatar and Kuwait (Form 5713 line 8). */
  "form-5713-schedule-a": {
    engineFields: {
      // Row a, columns (2) to (4) — Qatar: boycott purchases, sales and payroll
      "form-5713-schedule-a.0.line.a_col_2": 2000,
      "form-5713-schedule-a.0.line.a_col_3": 12000,
      "form-5713-schedule-a.0.line.a_col_4": 1250,
      // Row b, column (3) — Kuwait: boycott sales
      "form-5713-schedule-a.0.line.b_col_3": 6000,
      // Total row, columns (2) to (4)
      "form-5713-schedule-a.0.line.total_col_2": 2000,
      "form-5713-schedule-a.0.line.total_col_3": 18000,
      "form-5713-schedule-a.0.line.total_col_4": 1250,
      // Line 1 — 2,000 + 18,000 + 1,250
      "form-5713-schedule-a.0.line.1_numerator_boycott_factor": 21250,
      // Lines 2a to 2d — stated; 10,000 + 80,000 + 10,000
      "form-5713-schedule-a.0.line.2a_total_purchases_non_us": 10000,
      "form-5713-schedule-a.0.line.2b_total_sales_non_us": 80000,
      "form-5713-schedule-a.0.line.2c_total_payroll_non_us": 10000,
      "form-5713-schedule-a.0.line.2d_total_lines_2a_2b_2c": 100000,
    },
    renderedText: {
      "form-5713-schedule-a.0.header.name": "Falion Teskar",
      "form-5713-schedule-a.0.line.a_col_1": "Qatar",
      "form-5713-schedule-a.0.line.b_col_1": "Kuwait",
      // Line 3 — 21,250 / 100,000
      "form-5713-schedule-a.0.line.3_international_boycott_factor": "0.2125",
    },
    renderedChecked: ["form-5713-schedule-a.0.header.country_israel"],
    renderedBlank: [
      "form-5713-schedule-a.0.header.country_other",
      "form-5713-schedule-a.0.line.c_col_1",
    ],
  },
  "form-5713-schedule-c": {
    engineFields: {
      // Line 2a(1) — Foreign tax credit before adjustment from Form 1116 or 1118
      "form-5713-schedule-c.0.line.2a1_foreign_tax_credit_before_adjustment": 6400,
      // Line 2a(3) — Reduction of foreign tax credit (line 2a(1) times line 2a(2))
      "form-5713-schedule-c.0.line.2a3_foreign_tax_credit_reduction": 1360,
      // Line 2a(4) — Adjusted foreign tax credit (line 2a(1) minus line 2a(3))
      "form-5713-schedule-c.0.line.2a4_adjusted_foreign_tax_credit": 5040,
      // Line 3a(1) — Prorated share of total income of controlled foreign corporations
      "form-5713-schedule-c.0.line.3a1_prorated_cfc_total_income": 31800,
      // Line 3a(2) — Prorated share of income attributable to earnings and profits of controlled f
      "form-5713-schedule-c.0.line.3a2_prorated_cfc_included_income": 9300,
      // Line 3a(3) — Subtract line 3a(2) from line 3a(1)
      "form-5713-schedule-c.0.line.3a3_line_3a1_minus_3a2": 22500,
      // Line 3a(5) — Prorated share of subpart F international boycott income (line 3a(3) times li
      "form-5713-schedule-c.0.line.3a5_subpart_f_boycott_income": 4781,
      // Line 4a(1) — Prorated share of section 995(b)(1)(F)(i) amount
      "form-5713-schedule-c.0.line.4a1_prorated_section_995_amount": 3641,
      // Line 4a(3) — Prorated share of IC-DISC international boycott income (line 4a(1) times line
      "form-5713-schedule-c.0.line.4a3_ic_disc_boycott_income": 774,
    },
    renderedText: {
      // Lines 2a(2), 3a(4), 4a(2) — the factor of Schedule A line 3: 21,250 / 100,000
      "form-5713-schedule-c.0.line.2a2_boycott_factor": "0.2125",
      "form-5713-schedule-c.0.line.3a4_boycott_factor": "0.2125",
      "form-5713-schedule-c.0.line.4a2_boycott_factor": "0.2125",
    },
    // Line 1a — the factor method
    renderedChecked: ["form-5713-schedule-c.0.line.1a_boycott_factor_method"],
    renderedBlank: [
      "form-5713-schedule-c.0.line.1b_specifically_attributable_method",
      "form-5713-schedule-c.0.line.2b_specifically_attributable_amount",
      "form-5713-schedule-c.0.line.5a3_exempt_fsc_boycott_income",
      "form-5713-schedule-c.1.line.6c_qualifying_foreign_trade_income_reduction",
    ],
  },
  "form-1116": {
    engineFields: {
      // Line 1a — Gross income from sources within country shown above and of the type checked abo
      "form-1116.0.line.1a_gross_foreign_income_col_a": 40000,
      // Line 1a — Gross income from sources within country shown above and of the type checked abo
      "form-1116.0.line.1a_gross_foreign_income_total": 40000,
      // Line 3a — Certain itemized deductions or standard deduction, column A
      "form-1116.0.line.3a_itemized_or_standard_deduction_col_a": 15750,
      // Line 3c — Add lines 3a and 3b, column A
      "form-1116.0.line.3c_add_lines_3a_3b_col_a": 15750,
      // Line 3d — Gross foreign source income, column A
      "form-1116.0.line.3d_gross_foreign_source_income_col_a": 40000,
      // Line 3e — Gross income from all sources, column A
      "form-1116.0.line.3e_gross_income_all_sources_col_a": 172000,
      // Line 3g — Multiply line 3c by line 3f, column A
      "form-1116.0.line.3g_multiply_3c_by_3f_col_a": 3663,
      // Line 6 — Add lines 2, 3g, 4a, 4b, and 5, column A
      "form-1116.0.line.6_total_deductions_and_losses_col_a": 3663,
      // Line 6 — Add lines 2, 3g, 4a, 4b, and 5, Total (add cols. A, B, and C)
      "form-1116.0.line.6_total_deductions_and_losses_total": 3663,
      // Line 7 — Subtract line 6 from line 1a
      "form-1116.0.line.7_net_foreign_source_income": 36337,
      // Country A — In foreign currency, (p) Other foreign taxes paid or accrued (EUR, stated)
      "form-1116.0.line.row_a_foreign_currency_other_taxes_col_p": 5660,
      // Country A — In U.S. dollars, (t) Other foreign taxes paid or accrued
      "form-1116.0.line.row_a_usd_other_taxes_col_t": 6400,
      // Country A — (u) Total foreign taxes paid or accrued (add cols. (q) through (t))
      "form-1116.0.line.row_a_total_foreign_taxes_col_u": 6400,
      // Line 8 — Add lines A through C, column (u)
      "form-1116.0.line.8_total_foreign_taxes_paid": 6400,
      // Line 9 — Enter the amount from line 8. These are your total foreign taxes paid or accrued
      "form-1116.1.line.9_foreign_taxes_from_line_8": 6400,
      // Line 11 — Add lines 9 and 10
      "form-1116.1.line.11_add_lines_9_10": 6400,
      // Line 14 — Combine lines 11, 12, and 13. This is the total amount of foreign taxes availabl
      "form-1116.1.line.14_foreign_taxes_available_for_credit": 6400,
      // Line 15 — Enter the amount from line 7. This is your taxable income or (loss) from sources
      "form-1116.1.line.15_foreign_taxable_income_from_line_7": 36337,
      // Line 17 — Combine the amounts on lines 15 and 16. This is your net foreign source taxable
      "form-1116.1.line.17_net_foreign_source_taxable_income": 36337,
      // Line 18 — Individuals: Enter the sum of (i) Form 1040, 1040-SR, or 1040-NR, line 11b, minu
      "form-1116.1.line.18_taxable_income_all_sources": 156250,
      // Line 20 — Individuals: Enter the total of Form 1040, 1040-SR, or 1040-NR, line 16, and Sch
      "form-1116.1.line.20_tax_before_credits": 30347,
      // Line 21 — Multiply line 20 by line 19 (maximum amount of credit)
      "form-1116.1.line.21_maximum_amount_of_credit": 7059,
      // Line 23 — Add lines 21 and 22
      "form-1116.1.line.23_add_lines_21_22": 7059,
      // Line 24 — Enter the smaller of line 14 or line 23
      "form-1116.1.line.24_smaller_of_line_14_or_23": 6400,
      // Line 28 — Credit for taxes on general category income
      "form-1116.1.line.28_credit_general_category_income": 6400,
      // Line 32 — Add lines 25 through 31
      "form-1116.1.line.32_add_lines_25_through_31": 6400,
      // Line 33 — Enter the smaller of line 20 or line 32
      "form-1116.1.line.33_smaller_of_line_20_or_32": 6400,
      // Line 34 — Reduction of credit for international boycott operations
      "form-1116.1.line.34_reduction_international_boycott": 1360,
      // Line 35 — Subtract line 34 from line 33. This is your foreign tax credit
      "form-1116.1.line.35_foreign_tax_credit": 5040,
    },
  },
  "form-5713": {
    engineFields: {
      // Line 1 — Individuals: Enter adjusted gross income from your tax return
      "form-5713.0.line.1_individual_agi": 172000,
      // Line 6a — Foreign tax credit
      "form-5713.0.line.6a_foreign_tax_credit": 6400,
      // Line 6b — Deferral of earnings of controlled foreign corporations
      "form-5713.0.line.6b_cfc_deferral": 22500,
      // Line 6c — Deferral of IC-DISC income
      "form-5713.0.line.6c_ic_disc_deferral": 3641,
      // Line 13b, row a, column (6) — Number of requests — Total
      "form-5713.3.part2.13b_a_col_6": 2,
      // Line 13b, row a, column (8) — Number of agreements — Total
      "form-5713.3.part2.13b_a_col_8": 1,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 1 — Foreign tax credit. Attach Form 1116 if required
      "schedule-3.0.line.1": 5040,
      // Line 8 — Add lines 1 through 4, 5a, 5b, and 7. Enter here and on Form 1040, line 20
      "schedule-3.0.line.8": 5040,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 172000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 172000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 172000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 172000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 172000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 156250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 30347,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 30347,
      // Line 20 — Amount from Schedule 3, line 8
      "form-1040.line.20": 5040,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 5040,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 25307,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 25307,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 31800,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 31800,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 31800,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 6493,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 6493,
    },
  },
};

export function falionExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
