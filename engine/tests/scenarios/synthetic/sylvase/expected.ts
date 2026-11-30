/*
 * sylvase — LOCKED expected values, drafted from the engine's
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
  "form-5713-schedule-a": {
    engineFields: {
      // Row a, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.a_col_3": 184250,
      // Row a, column (4) — Boycott payroll
      "form-5713-schedule-a.0.line.a_col_4": 22400,
      // Row b, column (2) — Boycott purchases
      "form-5713-schedule-a.0.line.b_col_2": 12500,
      // Row b, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.b_col_3": 46800,
      // Row b, column (4) — Boycott payroll
      "form-5713-schedule-a.0.line.b_col_4": 8900,
      // Row c, column (2) — Boycott purchases
      "form-5713-schedule-a.0.line.c_col_2": 8241,
      // Row c, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.c_col_3": 61300,
      // Row d, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.d_col_3": 39750,
      // Row d, column (4) — Boycott payroll
      "form-5713-schedule-a.0.line.d_col_4": 4100,
      // Row e, column (2) — Boycott purchases
      "form-5713-schedule-a.0.line.e_col_2": 15600,
      // Row e, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.e_col_3": 72481,
      // Row e, column (4) — Boycott payroll
      "form-5713-schedule-a.0.line.e_col_4": 11250,
      // Row f, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.f_col_3": 18900,
      // Row f, column (4) — Boycott payroll
      "form-5713-schedule-a.0.line.f_col_4": 3600,
      // Row g, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.g_col_3": 27350,
      // Row g, column (4) — Boycott payroll
      "form-5713-schedule-a.0.line.g_col_4": 6480,
      // Row h, column (2) — Boycott purchases
      "form-5713-schedule-a.0.line.h_col_2": 4875,
      // Row h, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.h_col_3": 9420,
      // Row i, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.i_col_3": 14600,
      // Row j, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.j_col_3": 5980,
      // Row j, column (4) — Boycott payroll
      "form-5713-schedule-a.0.line.j_col_4": 1250,
      // Row k, column (2) — Boycott purchases
      "form-5713-schedule-a.0.line.k_col_2": 3210,
      // Row k, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.k_col_3": 25640,
      // Row k, column (4) — Boycott payroll
      "form-5713-schedule-a.0.line.k_col_4": 7821,
      // Row l, column (2) — Boycott purchases
      "form-5713-schedule-a.0.line.l_col_2": 1980,
      // Row l, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.l_col_3": 16450,
      // Row l, column (4) — Boycott payroll
      "form-5713-schedule-a.0.line.l_col_4": 5300,
      // Row m, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.m_col_3": 11275,
      // Row m, column (4) — Boycott payroll
      "form-5713-schedule-a.0.line.m_col_4": 2960,
      // Row n, column (2) — Boycott purchases
      "form-5713-schedule-a.0.line.n_col_2": 2400,
      // Row n, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.n_col_3": 19800,
      // Row o, column (2) — Boycott purchases
      "form-5713-schedule-a.0.line.o_col_2": 1150,
      // Row o, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.o_col_3": 8760,
      // Row o, column (4) — Boycott payroll
      "form-5713-schedule-a.0.line.o_col_4": 1900,
      // Total, column (2) — Boycott purchases
      "form-5713-schedule-a.0.line.total_col_2": 49956,
      // Total, column (3) — Boycott sales
      "form-5713-schedule-a.0.line.total_col_3": 562756,
      // Total, column (4) — Boycott payroll
      "form-5713-schedule-a.0.line.total_col_4": 75961,
      // Line 1 — Numerator of boycott factor (add totals of columns (2), (3), and (4))
      "form-5713-schedule-a.0.line.1_numerator_boycott_factor": 688673,
      // Line 2a — Total purchases from countries other than United States
      "form-5713-schedule-a.0.line.2a_total_purchases_non_us": 412600,
      // Line 2b — Total sales to or from countries other than United States
      "form-5713-schedule-a.0.line.2b_total_sales_non_us": 2145380,
      // Line 2c — Total payroll paid or accrued for services performed in countries other than Uni
      "form-5713-schedule-a.0.line.2c_total_payroll_non_us": 386200,
      // Line 2d — Total of lines 2a, b, and c
      "form-5713-schedule-a.0.line.2d_total_lines_2a_2b_2c": 2944180,
    },
    // Checked by hand (README.md): the header and line 3 of the first copy, the boycott of Israel.
    renderedText: {
      "form-5713-schedule-a.0.header.name": "Sylvase Ardenhall",
      "form-5713-schedule-a.0.header.identifying_number": "400-00-7135",
      "form-5713-schedule-a.0.line.a_col_1": "Saudi Arabia",
      // Row a has no purchases: a verified 0.
      "form-5713-schedule-a.0.line.a_col_2": "0",
      "form-5713-schedule-a.0.line.e_col_1": "United Arab Emirates",
      // Row k: her share of the partnership's Saudi Arabia operation.
      "form-5713-schedule-a.0.line.k_col_1": "Saudi Arabia",
      "form-5713-schedule-a.0.line.o_col_1": "Bahrain",
      // 688,673 / 2,944,180 = 0.23390995..., to four places.
      "form-5713-schedule-a.0.line.3_international_boycott_factor": "0.2339",
    },
    renderedBlank: ["form-5713-schedule-a.0.header.country_other_name"],
    renderedChecked: ["form-5713-schedule-a.0.header.country_israel"],
  },
  "form-5713": {
    engineFields: {
      // Line 1 — Individuals: Enter adjusted gross income from your tax return
      "form-5713.0.line.1_individual_agi": 218240,
      // Line 6a — Foreign tax credit
      "form-5713.0.line.6a_foreign_tax_credit": 187,
      // Line 13b, row a, column (6) — Number of requests — Total
      "form-5713.3.part2.13b_a_col_6": 2,
      // Line 13b, row a, column (8) — Number of agreements — Total
      "form-5713.3.part2.13b_a_col_8": 1,
      // Line 13b, row b, column (6) — Number of requests — Total
      "form-5713.3.part2.13b_b_col_6": 1,
      // Line 13b, row b, column (8) — Number of agreements — Total
      "form-5713.3.part2.13b_b_col_8": 1,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 212000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 212000,
      // Line 3a — Qualified dividends
      "form-1040.line.3a": 5100,
      // Line 3b — Ordinary dividends
      "form-1040.line.3b": 6240,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 218240,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 218240,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 218240,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 202490,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 40993,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 40993,
      // Lines 20, 21 — Schedule 3 line 8: the election's credit after the boycott reduction
      "form-1040.line.20": 141,
      "form-1040.line.21": 141,
      // Line 22 — 40,993 − 141
      "form-1040.line.22": 40852,
      // Line 23 — Other taxes, from Schedule 2, line 21: 108 + 237
      "form-1040.line.23": 345,
      // Line 24 — 40,852 + 345. Total tax
      "form-1040.line.24": 41197,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 41800,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 41800,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 41800,
      // Lines 34, 35a — 41,800 − 41,197, overpaid and refunded
      "form-1040.line.34": 603,
      "form-1040.line.35a": 603,
    },
  },
  /*
   * Line 1: her agreements (Form 5713 line 12) reduce the $187 credit by the
   * factors of both Schedules A added, 0.2339 + 0.0132 = 0.2471
   * (irs-1116-inst-2025::sec::line-12-2::b04, b05; decision
   * 5713-schedule-c-2): 187 × 0.2471 = 46.21, so 187 − 46.
   */
  "schedule-3": {
    engineFields: {
      "schedule-3.0.line.1": 141,
      "schedule-3.0.line.8": 141,
    },
  },
  /* Schedule C (Form 5713): the factor method, line 2a only (no CFC, no IC-DISC, no Form 8873). */
  "form-5713-schedule-c": {
    engineFields: {
      // Line 2a(1) — the election's credit before the reduction
      "form-5713-schedule-c.0.line.2a1_foreign_tax_credit_before_adjustment": 187,
      // Line 2a(3) — 187 × 0.2471 = 46.21
      "form-5713-schedule-c.0.line.2a3_foreign_tax_credit_reduction": 46,
      // Line 2a(4) — 187 − 46
      "form-5713-schedule-c.0.line.2a4_adjusted_foreign_tax_credit": 141,
    },
    renderedText: {
      // Line 2a(2) — both Schedules A added: 0.2339 + 0.0132
      "form-5713-schedule-c.0.line.2a2_boycott_factor": "0.2471",
    },
    renderedChecked: ["form-5713-schedule-c.0.line.1a_boycott_factor_method"],
    renderedBlank: [
      "form-5713-schedule-c.0.line.1b_specifically_attributable_method",
      "form-5713-schedule-c.0.line.2b_specifically_attributable_amount",
      "form-5713-schedule-c.0.line.3a5_subpart_f_boycott_income",
      "form-5713-schedule-c.0.line.4a3_ic_disc_boycott_income",
    ],
  },
  // Ordinary dividends over $1,500; Part III answered No (decisions.ts).
  "schedule-b": {
    engineFields: {
      // Line 5 — Dividend amount, payer 1
      "schedule-b.0.line.5_amount_1": 6240,
      // Line 6 — Add the amounts on line 5
      "schedule-b.0.line.6_total_ordinary_dividends": 6240,
    },
    renderedChecked: [
      "schedule-b.0.line.7a_foreign_account_no",
      "schedule-b.0.line.8_foreign_trust_no",
    ],
  },
  "schedule-2": {
    engineFields: {
      // Line 11 — Additional Medicare Tax (Form 8959)
      "schedule-2.0.line.11_additional_medicare_tax": 108,
      // Line 12 — Net investment income tax (Form 8960)
      "schedule-2.0.line.12_net_investment_income_tax": 237,
      // Line 21 — Total other taxes
      "schedule-2.1.line.21_total_other_taxes": 345,
    },
  },
  // Medicare wages 212,000 over the single threshold of 200,000: 0.9% of 12,000.
  "form-8959": {
    engineFields: {
      "form-8959.0.line.1_medicare_wages_tips": 212000,
      "form-8959.0.line.4_total_medicare_wages": 212000,
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      "form-8959.0.line.6_excess_medicare_wages": 12000,
      "form-8959.0.line.7_additional_medicare_tax_wages": 108,
      "form-8959.0.line.18_total_additional_medicare_tax": 108,
      "form-8959.0.line.19_medicare_tax_withheld": 3074,
      "form-8959.0.line.20_medicare_wages_from_line1": 212000,
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 3074,
    },
  },
  // Net investment income 6,240 (the dividends); MAGI 218,240 over 200,000 by 18,240: 3.8% of 6,240.
  "form-8960": {
    engineFields: {
      "form-8960.0.line.2": 6240,
      "form-8960.0.line.8": 6240,
      "form-8960.0.line.12": 6240,
      "form-8960.0.line.13": 218240,
      "form-8960.0.line.14": 200000,
      "form-8960.0.line.15": 18240,
      "form-8960.0.line.16": 6240,
      "form-8960.0.line.17": 237,
    },
  },
};

export function sylvaseExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
