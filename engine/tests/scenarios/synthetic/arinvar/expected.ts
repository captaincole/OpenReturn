/*
 * arinvar — LOCKED expected values, drafted from the engine's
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
  "form-8949": {
    engineFields: {
      // Row 1 — (d) Proceeds (sales price)
      "form-8949.0.part1.row1_proceeds": 8000,
      // Row 1 — (e) Cost or other basis
      "form-8949.0.part1.row1_cost_basis": 10000,
      // Row 1 — (g) Amount of adjustment
      "form-8949.0.part1.row1_adjustment_amount": 1200,
      // Row 1 — (h) Gain or (loss)
      "form-8949.0.part1.row1_gain_loss": -800,
      // Line 2 Totals — (d) Proceeds (sales price)
      "form-8949.0.part1.totals_proceeds": 8000,
      // Line 2 Totals — (e) Cost or other basis
      "form-8949.0.part1.totals_cost_basis": 10000,
      // Line 2 Totals — (g) Amount of adjustment
      "form-8949.0.part1.totals_adjustment_amount": 1200,
      // Line 2 Totals — (h) Gain or (loss)
      "form-8949.0.part1.totals_gain_loss": -800,
      // Row 1 — (d) Proceeds (sales price)
      "form-8949.1.part2.row1_proceeds": 30000,
      // Row 1 — (e) Cost or other basis
      "form-8949.1.part2.row1_cost_basis": 18000,
      // Row 1 — (h) Gain or (loss)
      "form-8949.1.part2.row1_gain_loss": 12000,
      // Row 2 — (d) Proceeds (sales price)
      "form-8949.1.part2.row2_proceeds": 7000,
      // Row 2 — (e) Cost or other basis
      "form-8949.1.part2.row2_cost_basis": 9000,
      // Row 2 — (g) Amount of adjustment
      "form-8949.1.part2.row2_adjustment_amount": 600,
      // Row 2 — (h) Gain or (loss)
      "form-8949.1.part2.row2_gain_loss": -1400,
      // Line 2 Totals — (d) Proceeds (sales price)
      "form-8949.1.part2.totals_proceeds": 37000,
      // Line 2 Totals — (e) Cost or other basis
      "form-8949.1.part2.totals_cost_basis": 27000,
      // Line 2 Totals — (g) Amount of adjustment
      "form-8949.1.part2.totals_adjustment_amount": 600,
      // Line 2 Totals — (h) Gain or (loss)
      "form-8949.1.part2.totals_gain_loss": 10600,
    },
    renderedChecked: [
      "form-8949.0.part1.box_a_short_term_basis_reported",
      "form-8949.1.part2.box_d_long_term_basis_reported",
    ],
  },
  "schedule-b": {
    engineFields: {
      // Line 5 — Amount (row 1)
      "schedule-b.0.line.5_amount_1": 6000,
      // Line 6 — Add the amounts on line 5. Enter the total here and on Form 1040 or 1040-SR, line
      "schedule-b.0.line.6_total_ordinary_dividends": 6000,
    },
  },
  "schedule-d": {
    engineFields: {
      // Line 1b — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wi
      "schedule-d.0.line.1b_proceeds": 8000,
      // Line 1b — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.1b_cost": 10000,
      // Line 1b — Adjustments to gain or loss from Form(s) 8949, Part I, line 2, column (g) — Tota
      "schedule-d.0.line.1b_adjustments": 1200,
      // Line 1b — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box A
      "schedule-d.0.line.1b_gain_loss": -800,
      // Line 2 — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.2_proceeds": 3000,
      // Line 2 — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 with
      "schedule-d.0.line.2_cost": 4000,
      // Line 2 — Adjustments to gain or loss from Form(s) 8949, Part I, line 2, column (g) — Total
      "schedule-d.0.line.2_adjustments": 500,
      // Line 2 — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box B
      "schedule-d.0.line.2_gain_loss": -500,
      // Line 3 — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.3_proceeds": 9000,
      // Line 3 — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 with
      "schedule-d.0.line.3_cost": 8600,
      // Line 3 — Adjustments to gain or loss from Form(s) 8949, Part I, line 2, column (g) — Total
      "schedule-d.0.line.3_adjustments": -150,
      // Line 3 — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box C
      "schedule-d.0.line.3_gain_loss": 250,
      // Line 6 — Short-term capital loss carryover
      "schedule-d.0.line.6_short_term_loss_carryover": 1000,
      // Line 7 — Net short-term capital gain or (loss). Combine lines 1a through 6 in column (h)
      "schedule-d.0.line.7_net_short_term_gain_loss": -2050,
      // Line 8b — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wi
      "schedule-d.0.line.8b_proceeds": 37000,
      // Line 8b — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.8b_cost": 27000,
      // Line 8b — Adjustments to gain or loss from Form(s) 8949, Part II, line 2, column (g) — Tot
      "schedule-d.0.line.8b_adjustments": 600,
      // Line 8b — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box D
      "schedule-d.0.line.8b_gain_loss": 10600,
      // Line 9 — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.9_proceeds": 12000,
      // Line 9 — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 with
      "schedule-d.0.line.9_cost": 3000,
      // Line 9 — Adjustments to gain or loss from Form(s) 8949, Part II, line 2, column (g) — Tota
      "schedule-d.0.line.9_adjustments": -250,
      // Line 9 — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box E
      "schedule-d.0.line.9_gain_loss": 8750,
      // Line 10 — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wi
      "schedule-d.0.line.10_proceeds": 25000,
      // Line 10 — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.10_cost": 15000,
      // Line 10 — Adjustments to gain or loss from Form(s) 8949, Part II, line 2, column (g) — Tot
      "schedule-d.0.line.10_adjustments": -2000,
      // Line 10 — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box F
      "schedule-d.0.line.10_gain_loss": 8000,
      // Line 13 — Capital gain distributions
      "schedule-d.0.line.13_capital_gain_distributions": 3000,
      // Line 14 — Long-term capital loss carryover
      "schedule-d.0.line.14_long_term_loss_carryover": 500,
      // Line 15 — Net long-term capital gain or (loss). Combine lines 8a through 14 in column (h)
      "schedule-d.0.line.15_net_long_term_gain_loss": 29850,
      // Line 16 — Combine lines 7 and 15 and enter the result
      "schedule-d.1.line.16_combined_gain_loss": 27800,
      // Line 18 — If you are required to complete the 28% Rate Gain Worksheet, enter the amount, i
      "schedule-d.1.line.18_rate_gain_worksheet_amount": 17850,
      // Line 19 — If you are required to complete the Unrecaptured Section 1250 Gain Worksheet, en
      "schedule-d.1.line.19_unrecaptured_sec1250_gain": 1200,
    },
    renderedChecked: [
      // No QOF investment held (decisions.scope.must_file_8997 = false).
      "schedule-d.0.header.qof_disposal_no",
      "schedule-d.1.line.17_both_gains_yes",
      // Lines 18 and 19 have amounts: the Schedule D Tax Worksheet figures Form 1040 line 16.
      "schedule-d.1.line.20_use_qual_div_worksheet_no",
    ],
    renderedBlank: [
      // Every sale goes on Form 8949 (DECISION schedule-d-1).
      "schedule-d.0.line.1a_proceeds",
      "schedule-d.0.line.8a_proceeds",
      "schedule-d.0.line.4_short_term_gain_other_forms",
      "schedule-d.0.line.11_long_term_gain_other_forms",
      "schedule-d.1.line.17_both_gains_no",
      "schedule-d.1.line.20_use_qual_div_worksheet_yes",
      "schedule-d.1.line.21_allowable_loss",
      "schedule-d.1.line.22_qualified_dividends_yes",
    ],
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 140000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 140000,
      // Line 3a — Qualified dividends
      "form-1040.line.3a": 4000,
      // Line 3b — Ordinary dividends
      "form-1040.line.3b": 6000,
      // Line 7a — Capital gain or (loss). Attach Schedule D if required
      "form-1040.line.7a": 27800,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 173800,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 173800,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 173800,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 158050,
      // Line 16 — Tax (see instructions): Schedule D Tax Worksheet line 47 (README.md)
      "form-1040.line.16": 29632,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 29632,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 29632,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 29632,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 22000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 22000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 22000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 7632,
    },
  },
};

export function arinvarExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
