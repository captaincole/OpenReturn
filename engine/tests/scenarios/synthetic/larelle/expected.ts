/*
 * larelle — LOCKED expected values, drafted from the engine's
 * output on 2026-11-28 (scripts/draftExpected.ts).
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
  "form-8997": {
    engineFields: {
      // Row 1 — (e) Deferred gain held in QOF: Amount of short-term deferred gain remaining in QOF
      "form-8997.0.part1.row1_short_term_deferred_gain": 8000,
      // Row 2 — (f) Deferred gain held in QOF: Amount of long-term deferred gain remaining in QOF
      "form-8997.0.part1.row2_long_term_deferred_gain": 60000,
      // Row 3 — (f) Deferred gain held in QOF: Amount of long-term deferred gain remaining in QOF
      "form-8997.0.part1.row3_long_term_deferred_gain": 40000,
      // Row 4 — (e) Deferred gain held in QOF: Amount of short-term deferred gain remaining in QOF
      "form-8997.0.part1.row4_short_term_deferred_gain": 12000,
      // Row 5 — (f) Deferred gain held in QOF: Amount of long-term deferred gain remaining in QOF
      "form-8997.0.part1.row5_long_term_deferred_gain": 20000,
      // Line 1 — Enter the totals, if any, from continuation sheet (column (e), short-term)
      "form-8997.0.part1.1_continuation_totals_col_e": 1500,
      // Line 1 — Enter the totals, if any, from continuation sheet (column (f), long-term)
      "form-8997.0.part1.1_continuation_totals_col_f": 6000,
      // Line 2 — Enter the totals from columns (e) and (f) (column (e), short-term)
      "form-8997.0.part1.2_total_deferred_gain_col_e": 21500,
      // Line 2 — Enter the totals from columns (e) and (f) (column (f), long-term)
      "form-8997.0.part1.2_total_deferred_gain_col_f": 126000,
      // Row 1 — (f) Deferred gain invested in QOF: Amount of long-term deferred gain remaining in
      "form-8997.0.part2.row1_long_term_deferred_gain": 10000,
      // Row 2 — (e) Deferred gain invested in QOF: Amount of short-term deferred gain remaining in
      "form-8997.0.part2.row2_short_term_deferred_gain": 6000,
      // Row 3 — (f) Deferred gain invested in QOF: Amount of long-term deferred gain remaining in
      "form-8997.0.part2.row3_long_term_deferred_gain": 8000,
      // Row 4 — (e) Deferred gain invested in QOF: Amount of short-term deferred gain remaining in
      "form-8997.0.part2.row4_short_term_deferred_gain": 5000,
      // Row 5 — (f) Deferred gain invested in QOF: Amount of long-term deferred gain remaining in
      "form-8997.0.part2.row5_long_term_deferred_gain": 1750,
      // Line 1 — Enter the totals, if any, from continuation sheet (column (e), short-term)
      "form-8997.0.part2.1_continuation_totals_col_e": 3000,
      // Line 1 — Enter the totals, if any, from continuation sheet (column (f), long-term)
      "form-8997.0.part2.1_continuation_totals_col_f": 4000,
      // Line 2 — Enter the totals from columns (e) and (f) (column (e), short-term)
      "form-8997.0.part2.2_total_deferred_gain_col_e": 14000,
      // Line 2 — Enter the totals from columns (e) and (f) (column (f), long-term)
      "form-8997.0.part2.2_total_deferred_gain_col_f": 23750,
      // Row 1 — (e) Deferred gain included due to disposition of QOF interest: Amount of previousl
      "form-8997.1.part3.row1_short_term_gain_included": 8000,
      // Row 2 — (f) Deferred gain included due to disposition of QOF interest: Amount of previousl
      "form-8997.1.part3.row2_long_term_gain_included": 12750,
      // Row 3 — (f) Deferred gain included due to disposition of QOF interest: Amount of previousl
      "form-8997.1.part3.row3_long_term_gain_included": 2250,
      // Row 4 — (f) Deferred gain included due to disposition of QOF interest: Amount of previousl
      "form-8997.1.part3.row4_long_term_gain_included": 5000,
      // Row 5 — (e) Deferred gain included due to disposition of QOF interest: Amount of previousl
      "form-8997.1.part3.row5_short_term_gain_included": 4500,
      // Line 1 — Enter the totals, if any, from continuation sheet (column (e), short-term)
      "form-8997.1.part3.1_continuation_totals_col_e": 1500,
      // Line 1 — Enter the totals, if any, from continuation sheet (column (f), long-term)
      "form-8997.1.part3.1_continuation_totals_col_f": 6000,
      // Line 2 — Enter the totals from columns (e) and (f) (column (e), short-term)
      "form-8997.1.part3.2_total_gain_included_col_e": 14000,
      // Line 2 — Enter the totals from columns (e) and (f) (column (f), long-term)
      "form-8997.1.part3.2_total_gain_included_col_f": 26000,
      // Row 1 — (f) Deferred gain invested in QOF investment: Amount of long-term deferred gain in
      "form-8997.1.part4.row1_long_term_deferred_gain": 45000,
      // Row 2 — (f) Deferred gain invested in QOF investment: Amount of long-term deferred gain in
      "form-8997.1.part4.row2_long_term_deferred_gain": 35000,
      // Row 3 — (e) Deferred gain invested in QOF investment: Amount of short-term deferred gain i
      "form-8997.1.part4.row3_short_term_deferred_gain": 7500,
      // Row 4 — (f) Deferred gain invested in QOF investment: Amount of long-term deferred gain in
      "form-8997.1.part4.row4_long_term_deferred_gain": 20000,
      // Row 5 — (f) Deferred gain invested in QOF investment: Amount of long-term deferred gain in
      "form-8997.1.part4.row5_long_term_deferred_gain": 10000,
      // Line 1 — Enter the totals, if any, from continuation sheet (column (e), short-term)
      "form-8997.1.part4.1_continuation_totals_col_e": 14000,
      // Line 1 — Enter the totals, if any, from continuation sheet (column (f), long-term)
      "form-8997.1.part4.1_continuation_totals_col_f": 13750,
      // Line 2 — Enter the totals from columns (e) and (f) (column (e), short-term)
      "form-8997.1.part4.2_total_deferred_gain_col_e": 21500,
      // Line 2 — Enter the totals from columns (e) and (f) (column (f), long-term)
      "form-8997.1.part4.2_total_deferred_gain_col_f": 123750,
    },
    renderedText: {
      "form-8997.0.header.name": "Larelle Quenneville",
      "form-8997.0.header.tin": "400-00-8997",
      "form-8997.0.part1.row1_qof_ein": "00-0899701",
      "form-8997.0.part1.row1_date_acquired": "05/14/2019",
      "form-8997.0.part1.row1_description": "200 shares",
      "form-8997.0.part1.row4_special_gain_code": "F",
      "form-8997.0.part1.row5_special_gain_code": "B",
      "form-8997.0.part2.row1_date_acquired": "04/15/2025",
      "form-8997.1.part3.row2_description": "Gift of 25% interest",
      "form-8997.1.part3.row3_description": "Adjustment to basis 7-year",
      "form-8997.1.part3.row3_special_gain_code": "H",
      "form-8997.1.part3.row5_special_gain_code": "F",
      "form-8997.1.part3.row1_date_of_event": "03/14/2025",
      "form-8997.1.part4.row4_description": "Formerly 00-0899611; 10% interest",
    },
    renderedChecked: [
      "form-8997.0.part2.foreign_eligible_taxpayer_no",
      "form-8997.1.part3.no_1099b_for_disposition",
    ],
    renderedBlank: [
      "form-8997.0.part2.foreign_eligible_taxpayer_yes",
      "form-8997.0.part2.waive_treaty_benefits_yes",
      "form-8997.0.part2.waive_treaty_benefits_no",
      "form-8997.1.part3.row1_special_gain_code",
    ],
  },
  "form-8949": {
    engineFields: {
      // Row 1 — (d) Proceeds (sales price)
      "form-8949.0.part1.row1_proceeds": 32000,
      // Row 1 — (e) Cost or other basis
      "form-8949.0.part1.row1_cost_basis": 12000,
      // Row 1 — (h) Gain or (loss)
      "form-8949.0.part1.row1_gain_loss": 20000,
      // Line 2 Totals — (d) Proceeds (sales price)
      "form-8949.0.part1.totals_proceeds": 32000,
      // Line 2 Totals — (e) Cost or other basis
      "form-8949.0.part1.totals_cost_basis": 12000,
      // Line 2 Totals — (h) Gain or (loss)
      "form-8949.0.part1.totals_gain_loss": 20000,
      // Row 1 — (d) Proceeds (sales price)
      "form-8949.1.part2.row1_proceeds": 85000,
      // Row 1 — (e) Cost or other basis
      "form-8949.1.part2.row1_cost_basis": 35000,
      // Row 1 — (h) Gain or (loss)
      "form-8949.1.part2.row1_gain_loss": 50000,
      // Line 2 Totals — (d) Proceeds (sales price)
      "form-8949.1.part2.totals_proceeds": 85000,
      // Line 2 Totals — (e) Cost or other basis
      "form-8949.1.part2.totals_cost_basis": 35000,
      // Line 2 Totals — (h) Gain or (loss)
      "form-8949.1.part2.totals_gain_loss": 50000,
    },
  },
  "schedule-d": {
    engineFields: {
      // Line 1b — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wi
      "schedule-d.0.line.1b_proceeds": 32000,
      // Line 1b — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.1b_cost": 12000,
      // Line 1b — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box A
      "schedule-d.0.line.1b_gain_loss": 20000,
      /*
       * Lines 3 and 10, column (g): the code Y inclusions less the code Z deferrals (Form 8997).
       * Short-term 14,000 − 14,000; long-term 23,750 − 23,750.
       */
      "schedule-d.0.line.3_adjustments": 0,
      "schedule-d.0.line.3_gain_loss": 0,
      "schedule-d.0.line.10_adjustments": 0,
      "schedule-d.0.line.10_gain_loss": 0,
      // Line 7 — Net short-term capital gain or (loss). Combine lines 1a through 6 in column (h)
      "schedule-d.0.line.7_net_short_term_gain_loss": 20000,
      // Line 8b — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wi
      "schedule-d.0.line.8b_proceeds": 85000,
      // Line 8b — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.8b_cost": 35000,
      // Line 8b — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box D
      "schedule-d.0.line.8b_gain_loss": 50000,
      // Line 15 — Net long-term capital gain or (loss). Combine lines 8a through 14 in column (h)
      "schedule-d.0.line.15_net_long_term_gain_loss": 50000,
      // Line 16 — Combine lines 7 and 15 and enter the result
      "schedule-d.1.line.16_combined_gain_loss": 70000,
    },
    // The gift of a QOF interest is a disposition (irs-1040sd-inst-2025::sec::disposal-of-qof::b01).
    renderedChecked: ["schedule-d.0.header.qof_disposal_yes"],
    // Lines 3 and 10 have no trade, so columns (d) and (e) stay blank.
    renderedBlank: [
      "schedule-d.0.header.qof_disposal_no",
      "schedule-d.0.line.3_proceeds",
      "schedule-d.0.line.10_proceeds",
    ],
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 60000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 60000,
      // Line 7a — Capital gain or (loss). Attach Schedule D if required
      "form-1040.line.7a": 70000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 130000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 130000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 130000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 114250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 16555,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 16555,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 16555,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 16555,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 6500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 6500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 6500,
      // Line 37 — Amount you owe
      "form-1040.line.37": 10055,
    },
  },
};

export function larelleExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
