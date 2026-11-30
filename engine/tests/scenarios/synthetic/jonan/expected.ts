/*
 * jonan — LOCKED expected values, drafted from the engine's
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
      "form-8949.0.part1.row1_proceeds": 1000,
      // Row 1 — (e) Cost or other basis
      "form-8949.0.part1.row1_cost_basis": 900,
      // Row 1 — (h) Gain or (loss)
      "form-8949.0.part1.row1_gain_loss": 100,
      // Row 2 — (d) Proceeds (sales price)
      "form-8949.0.part1.row2_proceeds": 1000,
      // Row 2 — (e) Cost or other basis
      "form-8949.0.part1.row2_cost_basis": 900,
      // Row 2 — (h) Gain or (loss)
      "form-8949.0.part1.row2_gain_loss": 100,
      // Row 3 — (d) Proceeds (sales price)
      "form-8949.0.part1.row3_proceeds": 1000,
      // Row 3 — (e) Cost or other basis
      "form-8949.0.part1.row3_cost_basis": 900,
      // Row 3 — (h) Gain or (loss)
      "form-8949.0.part1.row3_gain_loss": 100,
      // Row 4 — (d) Proceeds (sales price)
      "form-8949.0.part1.row4_proceeds": 1000,
      // Row 4 — (e) Cost or other basis
      "form-8949.0.part1.row4_cost_basis": 900,
      // Row 4 — (h) Gain or (loss)
      "form-8949.0.part1.row4_gain_loss": 100,
      // Row 5 — (d) Proceeds (sales price)
      "form-8949.0.part1.row5_proceeds": 1000,
      // Row 5 — (e) Cost or other basis
      "form-8949.0.part1.row5_cost_basis": 900,
      // Row 5 — (h) Gain or (loss)
      "form-8949.0.part1.row5_gain_loss": 100,
      // Row 6 — (d) Proceeds (sales price)
      "form-8949.0.part1.row6_proceeds": 1000,
      // Row 6 — (e) Cost or other basis
      "form-8949.0.part1.row6_cost_basis": 900,
      // Row 6 — (h) Gain or (loss)
      "form-8949.0.part1.row6_gain_loss": 100,
      // Row 7 — (d) Proceeds (sales price)
      "form-8949.0.part1.row7_proceeds": 1000,
      // Row 7 — (e) Cost or other basis
      "form-8949.0.part1.row7_cost_basis": 900,
      // Row 7 — (h) Gain or (loss)
      "form-8949.0.part1.row7_gain_loss": 100,
      // Row 8 — (d) Proceeds (sales price)
      "form-8949.0.part1.row8_proceeds": 1000,
      // Row 8 — (e) Cost or other basis
      "form-8949.0.part1.row8_cost_basis": 900,
      // Row 8 — (h) Gain or (loss)
      "form-8949.0.part1.row8_gain_loss": 100,
      // Row 9 — (d) Proceeds (sales price)
      "form-8949.0.part1.row9_proceeds": 1000,
      // Row 9 — (e) Cost or other basis
      "form-8949.0.part1.row9_cost_basis": 900,
      // Row 9 — (h) Gain or (loss)
      "form-8949.0.part1.row9_gain_loss": 100,
      // Row 10 — (d) Proceeds (sales price)
      "form-8949.0.part1.row10_proceeds": 1000,
      // Row 10 — (e) Cost or other basis
      "form-8949.0.part1.row10_cost_basis": 900,
      // Row 10 — (h) Gain or (loss)
      "form-8949.0.part1.row10_gain_loss": 100,
      // Row 11 — (d) Proceeds (sales price)
      "form-8949.0.part1.row11_proceeds": 4200,
      // Row 11 — (e) Cost or other basis
      "form-8949.0.part1.row11_cost_basis": 5000,
      // Row 11 — (g) Amount of adjustment
      "form-8949.0.part1.row11_adjustment_amount": 800,
      // Row 11 — (h): the wash sale disallows the whole loss: 4,200 − 5,000 + 800 (verified zero).
      "form-8949.0.part1.row11_gain_loss": 0,
      // Line 2 Totals — (d) Proceeds (sales price)
      "form-8949.0.part1.totals_proceeds": 14200,
      // Line 2 Totals — (e) Cost or other basis
      "form-8949.0.part1.totals_cost_basis": 14000,
      // Line 2 Totals — (g) Amount of adjustment
      "form-8949.0.part1.totals_adjustment_amount": 800,
      // Line 2 Totals — (h) Gain or (loss)
      "form-8949.0.part1.totals_gain_loss": 1000,
      // Row 1 — (d) Proceeds (sales price)
      "form-8949.1.part2.row1_proceeds": 8000,
      // Row 1 — (e) Cost or other basis
      "form-8949.1.part2.row1_cost_basis": 5000,
      // Row 1 — (h) Gain or (loss)
      "form-8949.1.part2.row1_gain_loss": 3000,
      // Row 2 — (d) Proceeds (sales price)
      "form-8949.1.part2.row2_proceeds": 3700,
      // Row 2 — (e) Cost or other basis
      "form-8949.1.part2.row2_cost_basis": 4000,
      // Row 2 — (g) Amount of adjustment
      "form-8949.1.part2.row2_adjustment_amount": 260,
      // Row 2 — (h) Gain or (loss)
      "form-8949.1.part2.row2_gain_loss": -40,
      // Line 2 Totals — (d) Proceeds (sales price)
      "form-8949.1.part2.totals_proceeds": 11700,
      // Line 2 Totals — (e) Cost or other basis
      "form-8949.1.part2.totals_cost_basis": 9000,
      // Line 2 Totals — (g) Amount of adjustment
      "form-8949.1.part2.totals_adjustment_amount": 260,
      // Line 2 Totals — (h) Gain or (loss)
      "form-8949.1.part2.totals_gain_loss": 2960,
    },
    renderedText: {
      "form-8949.0.part1.row1_description": "10 sh ALDER CREEK SYSTEMS",
      "form-8949.0.part1.row11_description": "60 sh ORCHARD MEDIA INC",
      "form-8949.0.part1.row11_adjustment_code": "W",
      "form-8949.0.part1.row11_adjustment_amount": "800",
      "form-8949.0.part1.row11_gain_loss": "0",
      "form-8949.0.part1.totals_adjustment_amount": "800",
      // "WE" as stated prints in alphabetical order (irs-8949-inst-2025::sec::part-ii::b29).
      "form-8949.1.part2.row2_adjustment_code": "EW",
      "form-8949.1.part2.row2_adjustment_amount": "260",
      "form-8949.1.part2.row2_gain_loss": "-40",
      "form-8949.1.part2.totals_adjustment_amount": "260",
    },
    renderedChecked: [
      "form-8949.0.part1.box_a_short_term_basis_reported",
      "form-8949.1.part2.box_d_long_term_basis_reported",
    ],
    // A row with no adjustment leaves columns (f) and (g) blank (irs-8949-inst-2025::sec::part-ii::b40).
    renderedBlank: [
      "form-8949.0.part1.row1_adjustment_code",
      "form-8949.0.part1.row1_adjustment_amount",
      "form-8949.1.part2.row1_adjustment_code",
      "form-8949.1.part2.row1_adjustment_amount",
    ],
  },
  "schedule-d": {
    engineFields: {
      // Line 1b — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wi
      "schedule-d.0.line.1b_proceeds": 18800,
      // Line 1b — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.1b_cost": 17600,
      // Line 1b — Adjustments to gain or loss from Form(s) 8949, Part I, line 2, column (g) — Tota
      "schedule-d.0.line.1b_adjustments": 765,
      // Line 1b — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box A
      "schedule-d.0.line.1b_gain_loss": 1965,
      // Line 2 — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.2_proceeds": 9400,
      // Line 2 — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 with
      "schedule-d.0.line.2_cost": 7800,
      // Line 2 — Adjustments to gain or loss from Form(s) 8949, Part I, line 2, column (g) — Total
      "schedule-d.0.line.2_adjustments": -12,
      // Line 2 — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box B
      "schedule-d.0.line.2_gain_loss": 1588,
      // Line 3 — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.3_proceeds": 6500,
      // Line 3 — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 with
      "schedule-d.0.line.3_cost": 5800,
      // Line 3 — Adjustments to gain or loss from Form(s) 8949, Part I, line 2, column (g) — Total
      "schedule-d.0.line.3_adjustments": -150,
      // Line 3 — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box C
      "schedule-d.0.line.3_gain_loss": 550,
      // Line 7 — Net short-term capital gain or (loss). Combine lines 1a through 6 in column (h)
      "schedule-d.0.line.7_net_short_term_gain_loss": 4103,
      // Line 8b — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wi
      "schedule-d.0.line.8b_proceeds": 12900,
      // Line 8b — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.8b_cost": 11000,
      // Line 8b — Adjustments to gain or loss from Form(s) 8949, Part II, line 2, column (g) — Tot
      "schedule-d.0.line.8b_adjustments": 260,
      // Line 8b — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box D
      "schedule-d.0.line.8b_gain_loss": 2160,
      // Line 9 — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.9_proceeds": 7900,
      // Line 9 — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 with
      "schedule-d.0.line.9_cost": 5000,
      // Line 9 — Adjustments to gain or loss from Form(s) 8949, Part II, line 2, column (g) — Tota
      "schedule-d.0.line.9_adjustments": -2000,
      // Line 9 — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box E
      "schedule-d.0.line.9_gain_loss": 900,
      // Line 10 — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wi
      "schedule-d.0.line.10_proceeds": 29500,
      // Line 10 — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.10_cost": 12000,
      // Line 10 — Adjustments to gain or loss from Form(s) 8949, Part II, line 2, column (g) — Tot
      "schedule-d.0.line.10_adjustments": -5050,
      // Line 10 — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box F
      "schedule-d.0.line.10_gain_loss": 12450,
      // Line 15 — Net long-term capital gain or (loss). Combine lines 8a through 14 in column (h)
      "schedule-d.0.line.15_net_long_term_gain_loss": 15510,
      // Line 16 — Combine lines 7 and 15 and enter the result
      "schedule-d.1.line.16_combined_gain_loss": 19613,
    },
    renderedText: {
      "schedule-d.0.line.1b_adjustments": "765",
      "schedule-d.0.line.2_adjustments": "-12",
      "schedule-d.0.line.3_adjustments": "-150",
      "schedule-d.0.line.8b_adjustments": "260",
      "schedule-d.0.line.9_adjustments": "-2,000",
      "schedule-d.0.line.10_adjustments": "-5,050",
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 88000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 88000,
      // Line 7a — Capital gain or (loss). Attach Schedule D if required
      "form-1040.line.7a": 19613,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 107613,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 107613,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 107613,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 91863,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 14044,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 14044,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 14044,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 14044,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 11500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 11500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 11500,
      // Line 37 — Amount you owe
      "form-1040.line.37": 2544,
    },
  },
};

export function jonanExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
