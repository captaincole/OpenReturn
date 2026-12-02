/*
 * jaichim — LOCKED expected values, drafted from the engine's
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
  "form-6781": {
    engineFields: {
      // Line 1, row 1 — (b) (Loss)
      "form-6781.0.line.1_row1_col_b": 19700,
      // Line 1, row 2 — (c) Gain
      "form-6781.0.line.1_row2_col_c": 6250,
      // Line 1, row 3 — (b) (Loss)
      "form-6781.0.line.1_row3_col_b": 2130,
      // Line 2 — Add the amounts on line 1 in columns (b) and (c): (b) (Loss)
      "form-6781.0.line.2_total_col_b": 21830,
      // Line 2 — Add the amounts on line 1 in columns (b) and (c): (c) Gain
      "form-6781.0.line.2_total_col_c": 6250,
      // Line 3 — Net gain or (loss). Combine line 2, columns (b) and (c)
      "form-6781.0.line.3_net_gain_or_loss": -15580,
      // Line 4 — Form 1099-B adjustments
      "form-6781.0.line.4_form_1099b_adjustments": 3100,
      // Line 5 — Combine lines 3 and 4
      "form-6781.0.line.5_combine_lines_3_and_4": -12480,
      // Line 6 — If you have a net section 1256 contracts loss and checked box D above, enter the
      "form-6781.0.line.6_loss_carried_back": 0,
      // Line 7 — Combine lines 5 and 6
      "form-6781.0.line.7_combine_lines_5_and_6": -12480,
      // Line 8 — Short-term capital gain or (loss). Multiply line 7 by 40% (0.40)
      "form-6781.0.line.8_short_term_capital_gain_loss": -4992,
      // Line 9 — Long-term capital gain or (loss). Multiply line 7 by 60% (0.60)
      "form-6781.0.line.9_long_term_capital_gain_loss": -7488,
      // Line 10, row 1 — (d) Gross sales price
      "form-6781.0.line.10_row1_col_d": 48300,
      // Line 10, row 1 — (e) Cost or other basis plus expense of sale
      "form-6781.0.line.10_row1_col_e": 52700,
      // Line 10, row 1 — (f) Loss. If column (e) is more than (d), enter difference. Otherwise, en
      "form-6781.0.line.10_row1_col_f": 4400,
      // Line 10, row 1 — (g) Unrecognized gain on offsetting positions
      "form-6781.0.line.10_row1_col_g": 3100,
      // Line 10, row 1 — (h) Recognized loss. If column (f) is more than (g), enter difference. Ot
      "form-6781.0.line.10_row1_col_h": 1300,
      // Line 10, row 2 — (d) Gross sales price
      "form-6781.0.line.10_row2_col_d": 7800,
      // Line 10, row 2 — (e) Cost or other basis plus expense of sale
      "form-6781.0.line.10_row2_col_e": 9950,
      // Line 10, row 2 — (f) Loss. If column (e) is more than (d), enter difference. Otherwise, en
      "form-6781.0.line.10_row2_col_f": 2150,
      // Line 10, row 2 — (g) Unrecognized gain on offsetting positions
      "form-6781.0.line.10_row2_col_g": 650,
      // Line 10, row 2 — (h) Recognized loss. If column (f) is more than (g), enter difference. Ot
      "form-6781.0.line.10_row2_col_h": 1500,
      // Line 11a — Enter the short-term portion of losses from line 10, column (h)
      "form-6781.0.line.11a_short_term_straddle_losses": 1500,
      // Line 12, row 1 — (d) Gross sales price
      "form-6781.0.line.12_row1_col_d": 12400,
      // Line 12, row 1 — (e) Cost or other basis plus expense of sale
      "form-6781.0.line.12_row1_col_e": 10100,
      // Line 12, row 1 — (f) Gain. If column (d) is more than (e), enter difference. Otherwise, en
      "form-6781.0.line.12_row1_col_f": 2300,
      // Line 12, row 2 — (d) Gross sales price
      "form-6781.0.line.12_row2_col_d": 18900,
      // Line 12, row 2 — (e) Cost or other basis plus expense of sale
      "form-6781.0.line.12_row2_col_e": 11600,
      // Line 12, row 2 — (f) Gain. If column (d) is more than (e), enter difference. Otherwise, en
      "form-6781.0.line.12_row2_col_f": 7300,
      // Line 13a — Enter the short-term portion of gains from line 12, column (f)
      "form-6781.0.line.13a_short_term_straddle_gains": 2300,
      // Line 13b — Enter the long-term portion of gains from line 12, column (f)
      "form-6781.0.line.13b_long_term_straddle_gains": 7300,
      // Line 14, row 1 — (c) Fair market value on last business day of tax year
      "form-6781.0.line.14_row1_col_c": 21600,
      // Line 14, row 1 — (d) Cost or other basis as adjusted
      "form-6781.0.line.14_row1_col_d": 18500,
      // Line 14, row 1 — (e) Unrecognized gain. If column (c) is more than (d), enter difference.
      "form-6781.0.line.14_row1_col_e": 3100,
      // Line 14, row 2 — (c) Fair market value on last business day of tax year
      "form-6781.0.line.14_row2_col_c": 9400,
      // Line 14, row 2 — (d) Cost or other basis as adjusted
      "form-6781.0.line.14_row2_col_d": 8750,
      // Line 14, row 2 — (e) Unrecognized gain. If column (c) is more than (d), enter difference.
      "form-6781.0.line.14_row2_col_e": 650,
      // Line 14, row 3 — (c) Fair market value on last business day of tax year
      "form-6781.0.line.14_row3_col_c": 4880,
      // Line 14, row 3 — (d) Cost or other basis as adjusted
      "form-6781.0.line.14_row3_col_d": 4610,
      // Line 14, row 3 — (e) Unrecognized gain. If column (c) is more than (d), enter difference.
      "form-6781.0.line.14_row3_col_e": 270,
    },
    renderedText: {
      "form-6781.0.header.identifying_number": "400-00-6782",
      "form-6781.0.line.1_row1_col_a": "Form 1099-B, Cedar Ridge Futures LLC",
      "form-6781.0.line.1_row2_col_a": "Form 1099-B, Saltmarsh Clearing Corp",
      "form-6781.0.line.1_row3_col_a": "Euro FX forward, Harbor Bank (no 1099-B)",
      "form-6781.0.line.10_row1_col_a": "2 E-mini S&P 500 futures, Mar 2026 (short)",
      "form-6781.0.line.10_row1_col_b": "04/07/2025",
      "form-6781.0.line.10_row1_col_c": "10/20/2025",
      "form-6781.0.line.10_row2_col_a": "100 sh Brightwater Mining (long)",
      "form-6781.0.line.12_row1_col_a": "Gold forward, Feb 2026 delivery (short)",
      "form-6781.0.line.12_row2_col_a": "200 sh Halvard Steel (long)",
      "form-6781.0.line.12_row2_col_b": "01/15/2023",
      "form-6781.0.line.14_row1_col_a": "400 sh Tamsin Index Fund (long)",
      "form-6781.0.line.14_row3_col_b": "09/22/2025",
    },
    // Boxes A to C: no straddle election; box D: no carryback.
    renderedChecked: [],
    // The section 1256 part of the straddle stays off line 11, so 11b is blank (no long-term loss row).
    renderedBlank: [
      "form-6781.0.header.box_a_mixed_straddle_election",
      "form-6781.0.header.box_b_straddle_by_straddle_identification_election",
      "form-6781.0.header.box_c_mixed_straddle_account_election",
      "form-6781.0.header.box_d_net_section_1256_loss_election",
      "form-6781.0.line.11b_long_term_straddle_losses",
    ],
  },
  "schedule-d": {
    engineFields: {
      // Line 4 — Short-term gain from Form 6252 and short-term gain or (loss) from Forms 4684, 678
      "schedule-d.0.line.4_short_term_gain_other_forms": -4192,
      // Line 7 — Net short-term capital gain or (loss). Combine lines 1a through 6 in column (h)
      "schedule-d.0.line.7_net_short_term_gain_loss": -4192,
      // Line 11 — Gain from Form 4797, Part I; long-term gain from Forms 2439 and 6252; and long-t
      "schedule-d.0.line.11_long_term_gain_other_forms": -188,
      // Line 15 — Net long-term capital gain or (loss). Combine lines 8a through 14 in column (h)
      "schedule-d.0.line.15_net_long_term_gain_loss": -188,
      // Line 16 — Combine lines 7 and 15 and enter the result
      "schedule-d.1.line.16_combined_gain_loss": -4380,
      // Line 21 — the loss on line 16, limited to $3,000
      "schedule-d.1.line.21_allowable_loss": 3000,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 88000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 88000,
      // Line 7a — Capital gain or (loss). Attach Schedule D if required
      "form-1040.line.7a": -3000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 85000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 85000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 85000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 69250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 10155,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 10155,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 10155,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 10155,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 9800,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 9800,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 9800,
      // Line 37 — Amount you owe
      "form-1040.line.37": 355,
    },
  },
};

export function jaichimExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
