/*
 * davram — LOCKED expected values, drafted from the engine's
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
  "form-1065-schedule-d": {
    engineFields: {
      // Line 1a (d) Proceeds (sales price) — Totals for all short-term transactions reported on Fo
      "form-1065-schedule-d.0.line.1a_short_term_basis_reported_col_d": 48250,
      // Line 1a (e) Cost (or other basis) — Totals for all short-term transactions reported on For
      "form-1065-schedule-d.0.line.1a_short_term_basis_reported_col_e": 41101,
      // Line 1a (h) Gain or (loss) — Totals for all short-term transactions reported on Form 1099-
      "form-1065-schedule-d.0.line.1a_short_term_basis_reported_col_h": 7149,
      // Line 1b (d) Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949
      "form-1065-schedule-d.0.line.1b_short_term_box_a_g_col_d": 22400,
      // Line 1b (e) Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 w
      "form-1065-schedule-d.0.line.1b_short_term_box_a_g_col_e": 25151,
      // Line 1b (g) Adjustments to gain or loss from Form(s) 8949, Part I, line 2, column (g) — To
      "form-1065-schedule-d.0.line.1b_short_term_box_a_g_col_g": 1320,
      // Line 1b (h) Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box
      "form-1065-schedule-d.0.line.1b_short_term_box_a_g_col_h": -1431,
      // Line 2 (d) Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 w
      "form-1065-schedule-d.0.line.2_short_term_box_b_h_col_d": 9800,
      // Line 2 (e) Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 wi
      "form-1065-schedule-d.0.line.2_short_term_box_b_h_col_e": 6200,
      // Line 2 (g) Adjustments to gain or loss from Form(s) 8949, Part I, line 2, column (g) — Tot
      "form-1065-schedule-d.0.line.2_short_term_box_b_h_col_g": -450,
      // Line 2 (h) Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box
      "form-1065-schedule-d.0.line.2_short_term_box_b_h_col_h": 3150,
      // Line 3 (d) Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 w
      "form-1065-schedule-d.0.line.3_short_term_box_c_i_col_d": 5000,
      // Line 3 (e) Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 wi
      "form-1065-schedule-d.0.line.3_short_term_box_c_i_col_e": 7250,
      // Line 3 (g) Adjustments to gain or loss from Form(s) 8949, Part I, line 2, column (g) — Tot
      "form-1065-schedule-d.0.line.3_short_term_box_c_i_col_g": 300,
      // Line 3 (h) Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box
      "form-1065-schedule-d.0.line.3_short_term_box_c_i_col_h": -1950,
      // Line 4 — Short-term capital gain from installment sales from Form 6252, line 26 or 37
      "form-1065-schedule-d.0.line.4_short_term_installment_sales": 2413,
      // Line 5 — Short-term capital gain or (loss) from like-kind exchanges from Form 8824
      "form-1065-schedule-d.0.line.5_short_term_like_kind": -830,
      // Line 6 — Partnership's share of net short-term capital gain (loss), including specially al
      "form-1065-schedule-d.0.line.6_short_term_other_partnerships": 1276,
      // Line 7 — Net short-term capital gain or (loss). Combine lines 1a through 6 in column (h)
      "form-1065-schedule-d.0.line.7_net_short_term_gain_loss": 9777,
      // Line 8a (d) Proceeds (sales price) — Totals for all long-term transactions reported on For
      "form-1065-schedule-d.0.line.8a_long_term_basis_reported_col_d": 120500,
      // Line 8a (e) Cost (or other basis) — Totals for all long-term transactions reported on Form
      "form-1065-schedule-d.0.line.8a_long_term_basis_reported_col_e": 84300,
      // Line 8a (h) Gain or (loss) — Totals for all long-term transactions reported on Form 1099-B
      "form-1065-schedule-d.0.line.8a_long_term_basis_reported_col_h": 36200,
      // Line 8b (d) Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949
      "form-1065-schedule-d.0.line.8b_long_term_box_d_j_col_d": 64000,
      // Line 8b (e) Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 w
      "form-1065-schedule-d.0.line.8b_long_term_box_d_j_col_e": 70500,
      // Line 8b (g) Adjustments to gain or loss from Form(s) 8949, Part II, line 2, column (g) — T
      "form-1065-schedule-d.0.line.8b_long_term_box_d_j_col_g": 2100,
      // Line 8b (h) Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box
      "form-1065-schedule-d.0.line.8b_long_term_box_d_j_col_h": -4400,
      // Line 9 (d) Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 w
      "form-1065-schedule-d.0.line.9_long_term_box_e_k_col_d": 18751,
      // Line 9 (e) Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 wi
      "form-1065-schedule-d.0.line.9_long_term_box_e_k_col_e": 11200,
      // Line 9 (g) Adjustments to gain or loss from Form(s) 8949, Part II, line 2, column (g) — To
      "form-1065-schedule-d.0.line.9_long_term_box_e_k_col_g": -600,
      // Line 9 (h) Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box
      "form-1065-schedule-d.0.line.9_long_term_box_e_k_col_h": 6951,
      // Line 10 (d) Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949
      "form-1065-schedule-d.0.line.10_long_term_box_f_l_col_d": 31000,
      // Line 10 (e) Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 w
      "form-1065-schedule-d.0.line.10_long_term_box_f_l_col_e": 12400,
      // Line 10 (g) Adjustments to gain or loss from Form(s) 8949, Part II, line 2, column (g) — T
      "form-1065-schedule-d.0.line.10_long_term_box_f_l_col_g": -2500,
      // Line 10 (h) Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box
      "form-1065-schedule-d.0.line.10_long_term_box_f_l_col_h": 16100,
      // Line 11 — Long-term capital gain from installment sales from Form 6252, line 26 or 37
      "form-1065-schedule-d.0.line.11_long_term_installment_sales": 8640,
      // Line 12 — Long-term capital gain or (loss) from like-kind exchanges from Form 8824
      "form-1065-schedule-d.0.line.12_long_term_like_kind": 15300,
      // Line 13 — Partnership's share of net long-term capital gain (loss), including specially al
      "form-1065-schedule-d.0.line.13_long_term_other_partnerships": -2180,
      // Line 14 — Capital gain distributions
      "form-1065-schedule-d.0.line.14_capital_gain_distributions": 3426,
      // Line 15 — Net long-term capital gain or (loss). Combine lines 8a through 14 in column (h)
      "form-1065-schedule-d.0.line.15_net_long_term_gain_loss": 80037,
    },
    renderedText: {
      // Header: the partnership's name and EIN, not Davram's.
      "form-1065-schedule-d.0.header.partnership_name": "Kestrel Ridge Partners LP",
      "form-1065-schedule-d.0.header.partnership_ein": "00-0001065",
      // A loss prints with its minus sign.
      "form-1065-schedule-d.0.line.1b_short_term_box_a_g_col_h": "-1,431",
    },
    // The partnership disposed of a qualified opportunity fund investment.
    renderedChecked: ["form-1065-schedule-d.0.header.disposed_qof_investment_yes"],
    renderedBlank: ["form-1065-schedule-d.0.header.disposed_qof_investment_no"],
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 96000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 96000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 96000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 96000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 96000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 80250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 12575,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 12575,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 12575,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 12575,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 12900,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 12900,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 12900,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 325,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 325,
    },
  },
};

export function davramExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
