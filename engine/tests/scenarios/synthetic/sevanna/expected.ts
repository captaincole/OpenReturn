/*
 * sevanna — LOCKED expected values, drafted from the engine's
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
  "form-1118-schedule-k": {
    engineFields: {
      // Line 1, column (i) — 10th Preceding Tax Year — Foreign tax carryover from the prior tax ye
      "form-1118-schedule-k.0.line.1_col_i": 4000,
      // Line 1, column (ii) — 9th Preceding Tax Year — Foreign tax carryover from the prior tax ye
      "form-1118-schedule-k.0.line.1_col_ii": 1000,
      // Line 1, column (iii) — 8th Preceding Tax Year — Foreign tax carryover from the prior tax y
      "form-1118-schedule-k.0.line.1_col_iii": 6000,
      // Line 1, column (v) — 6th Preceding Tax Year — Foreign tax carryover from the prior tax yea
      "form-1118-schedule-k.0.line.1_col_v": 2500,
      // Line 1, column (vi) — 5th Preceding Tax Year — Foreign tax carryover from the prior tax ye
      "form-1118-schedule-k.0.line.1_col_vi": 1800,
      // Line 1, column (vii) — Subtotal (add columns (i) through (vi)) — Foreign tax carryover fro
      "form-1118-schedule-k.0.line.1_col_vii": 15300,
      // Line 2b, column (iii) — 8th Preceding Tax Year — Adjustments for section 905(c) redetermin
      "form-1118-schedule-k.0.line.2b_col_iii": -500,
      // Line 2b, column (vii) — Subtotal (add columns (i) through (vi)) — Adjustments for section
      "form-1118-schedule-k.0.line.2b_col_vii": -500,
      // Line 2c, column (v) — 6th Preceding Tax Year — Adjustment to line 1 (see description)
      "form-1118-schedule-k.0.line.2c_col_v": 300,
      // Line 2c, column (vii) — Subtotal (add columns (i) through (vi)) — Adjustment to line 1 (se
      "form-1118-schedule-k.0.line.2c_col_vii": 300,
      // Line 2f, column (v) — 6th Preceding Tax Year — Adjustment to line 1 (see description)
      "form-1118-schedule-k.0.line.2f_col_v": 100,
      // Line 2f, column (vii) — Subtotal (add columns (i) through (vi)) — Adjustment to line 1 (se
      "form-1118-schedule-k.0.line.2f_col_vii": 100,
      // Line 2g, column (iii) — 8th Preceding Tax Year — Adjustment to line 1 (see description)
      "form-1118-schedule-k.0.line.2g_col_iii": 250,
      // Line 2g, column (vii) — Subtotal (add columns (i) through (vi)) — Adjustment to line 1 (se
      "form-1118-schedule-k.0.line.2g_col_vii": 250,
      // Line 3, column (i) — 10th Preceding Tax Year — Adjusted foreign tax carryover from prior t
      "form-1118-schedule-k.0.line.3_col_i": 4000,
      // Line 3, column (ii) — 9th Preceding Tax Year — Adjusted foreign tax carryover from prior t
      "form-1118-schedule-k.0.line.3_col_ii": 1000,
      // Line 3, column (iii) — 8th Preceding Tax Year — Adjusted foreign tax carryover from prior
      "form-1118-schedule-k.0.line.3_col_iii": 5750,
      // Line 3, column (v) — 6th Preceding Tax Year — Adjusted foreign tax carryover from prior ta
      "form-1118-schedule-k.0.line.3_col_v": 2900,
      // Line 3, column (vi) — 5th Preceding Tax Year — Adjusted foreign tax carryover from prior t
      "form-1118-schedule-k.0.line.3_col_vi": 1800,
      // Line 3, column (vii) — Subtotal (add columns (i) through (vi)) — Adjusted foreign tax carr
      "form-1118-schedule-k.0.line.3_col_vii": 15450,
      // Line 4, column (i) — 10th Preceding Tax Year — Foreign tax carryover used in current tax y
      "form-1118-schedule-k.0.line.4_col_i": -4000,
      // Line 4, column (ii) — 9th Preceding Tax Year — Foreign tax carryover used in current tax y
      "form-1118-schedule-k.0.line.4_col_ii": -1000,
      // Line 4, column (iii) — 8th Preceding Tax Year — Foreign tax carryover used in current tax
      "form-1118-schedule-k.0.line.4_col_iii": -5750,
      // Line 4, column (v) — 6th Preceding Tax Year — Foreign tax carryover used in current tax ye
      "form-1118-schedule-k.0.line.4_col_v": -2900,
      // Line 4, column (vi) — 5th Preceding Tax Year — Foreign tax carryover used in current tax y
      "form-1118-schedule-k.0.line.4_col_vi": -1800,
      // Line 4, column (vii) — Subtotal (add columns (i) through (vi)) — Foreign tax carryover use
      "form-1118-schedule-k.0.line.4_col_vii": -15450,
      // Line 1, column (viii) — Subtotal from page 1 — Foreign tax carryover from the prior tax ye
      "form-1118-schedule-k.1.line.1_col_viii": 15300,
      // Line 1, column (x) — 3rd Preceding Tax Year — Foreign tax carryover from the prior tax yea
      "form-1118-schedule-k.1.line.1_col_x": 9000,
      // Line 1, column (xii) — 1st Preceding Tax Year — Foreign tax carryover from the prior tax y
      "form-1118-schedule-k.1.line.1_col_xii": 5000,
      // Line 1, column (xiv) — Totals (add columns (viii) through (xiii)) — Foreign tax carryover
      "form-1118-schedule-k.1.line.1_col_xiv": 29300,
      // Line 2a, column (xii) — 1st Preceding Tax Year — Carryback adjustment
      "form-1118-schedule-k.1.line.2a_col_xii": 1200,
      // Line 2a, column (xiv) — Totals — Carryback adjustment
      "form-1118-schedule-k.1.line.2a_col_xiv": 1200,
      // Line 2b, column (viii) — Subtotal from page 1 — Adjustments for section 905(c) redetermina
      "form-1118-schedule-k.1.line.2b_col_viii": -500,
      // Line 2b, column (x) — 3rd Preceding Tax Year — Adjustments for section 905(c) redeterminat
      "form-1118-schedule-k.1.line.2b_col_x": 700,
      // Line 2b, column (xiv) — Totals — Adjustments for section 905(c) redeterminations
      "form-1118-schedule-k.1.line.2b_col_xiv": 200,
      // Line 2c, column (viii) — Subtotal from page 1 — Adjustment to line 1 (see description)
      "form-1118-schedule-k.1.line.2c_col_viii": 300,
      // Line 2c, column (xiv) — Totals — Adjustment to line 1 (see description)
      "form-1118-schedule-k.1.line.2c_col_xiv": 300,
      // Line 2d, column (ix) — 4th Preceding Tax Year — Adjustment to line 1 (see description)
      "form-1118-schedule-k.1.line.2d_col_ix": 2000,
      // Line 2d, column (xiv) — Totals — Adjustment to line 1 (see description)
      "form-1118-schedule-k.1.line.2d_col_xiv": 2000,
      // Line 2e, column (x) — 3rd Preceding Tax Year — Adjustment to line 1 (see description)
      "form-1118-schedule-k.1.line.2e_col_x": -300,
      // Line 2e, column (xiv) — Totals — Adjustment to line 1 (see description)
      "form-1118-schedule-k.1.line.2e_col_xiv": -300,
      // Line 2f, column (viii) — Subtotal from page 1 — Adjustment to line 1 (see description)
      "form-1118-schedule-k.1.line.2f_col_viii": 100,
      // Line 2f, column (xiv) — Totals — Adjustment to line 1 (see description)
      "form-1118-schedule-k.1.line.2f_col_xiv": 100,
      // Line 2g, column (viii) — Subtotal from page 1 — Adjustment to line 1 (see description)
      "form-1118-schedule-k.1.line.2g_col_viii": 250,
      // Line 2g, column (xiv) — Totals — Adjustment to line 1 (see description)
      "form-1118-schedule-k.1.line.2g_col_xiv": 250,
      // Line 3, column (viii) — Subtotal from page 1 — Adjusted foreign tax carryover from prior t
      "form-1118-schedule-k.1.line.3_col_viii": 15450,
      // Line 3, column (ix) — 4th Preceding Tax Year — Adjusted foreign tax carryover from prior t
      "form-1118-schedule-k.1.line.3_col_ix": 2000,
      // Line 3, column (x) — 3rd Preceding Tax Year — Adjusted foreign tax carryover from prior ta
      "form-1118-schedule-k.1.line.3_col_x": 9400,
      // Line 3, column (xii) — 1st Preceding Tax Year — Adjusted foreign tax carryover from prior
      "form-1118-schedule-k.1.line.3_col_xii": 6200,
      // Line 3, column (xiv) — Totals — Adjusted foreign tax carryover from prior tax year
      "form-1118-schedule-k.1.line.3_col_xiv": 33050,
      // Line 4, column (viii) — Subtotal from page 1 — Foreign tax carryover used in current tax y
      "form-1118-schedule-k.1.line.4_col_viii": -15450,
      // Line 4, column (ix) — 4th Preceding Tax Year — Foreign tax carryover used in current tax y
      "form-1118-schedule-k.1.line.4_col_ix": -2000,
      // Line 4, column (x) — 3rd Preceding Tax Year — Foreign tax carryover used in current tax ye
      "form-1118-schedule-k.1.line.4_col_x": -2550,
      // Line 4, column (xiv) — Totals — Foreign tax carryover used in current tax year (negative n
      "form-1118-schedule-k.1.line.4_col_xiv": -20000,
      // Line 8 of each column fully used: 0, checked by hand (line 3 + line 4).
      "form-1118-schedule-k.0.line.8_col_ii": 0,
      "form-1118-schedule-k.0.line.8_col_iii": 0,
      "form-1118-schedule-k.0.line.8_col_v": 0,
      "form-1118-schedule-k.0.line.8_col_vi": 0,
      "form-1118-schedule-k.0.line.8_col_vii": 0,
      "form-1118-schedule-k.1.line.8_col_viii": 0,
      "form-1118-schedule-k.1.line.8_col_ix": 0,
      // Line 8, column (x) — 3rd Preceding Tax Year — Foreign tax carryover to the following tax y
      "form-1118-schedule-k.1.line.8_col_x": 6850,
      // Line 8, column (xii) — 1st Preceding Tax Year — Foreign tax carryover to the following tax
      "form-1118-schedule-k.1.line.8_col_xii": 6200,
      // Line 8, column (xiv) — Totals — Foreign tax carryover to the following tax year
      "form-1118-schedule-k.1.line.8_col_xiv": 13050,
    },
    renderedText: {
      // The header and line a: the general category, the first copy.
      "form-1118-schedule-k.0.header.calendar_year_20": "25",
      "form-1118-schedule-k.0.header.name_of_corporation": "Coldrock Freightways Inc",
      "form-1118-schedule-k.0.header.ein_prefix": "00",
      "form-1118-schedule-k.0.header.ein_suffix": "0004904",
      "form-1118-schedule-k.0.header.a_separate_category": "GEN",
      // Lines 2c to 2g: the descriptions, on both pages.
      "form-1118-schedule-k.0.line.2c_col_description": "Audit adjustment, 2019 return",
      "form-1118-schedule-k.1.line.2g_col_description": "Reallocated from passive",
    },
  },
  "form-1118": {
    engineFields: {
      // Row A, column 8. Gross Income From Performance of Services
      "form-1118.0.sched_a.a_col_8": 1000000,
      // Row A, column 12. Total (add columns 3(a) through 9 and 11)
      "form-1118.0.sched_a.a_col_12": 1000000,
      // Totals, column 8. Gross Income From Performance of Services
      "form-1118.0.sched_a.total_col_8": 1000000,
      // Totals, column 12. Total (add columns 3(a) through 9 and 11)
      "form-1118.0.sched_a.total_col_12": 1000000,
      // Row A, column 17. Total Income or (Loss) Before Adjustments (subtract column 16 from colum
      "form-1118.0.sched_a.a_col_17": 1000000,
      // Totals, column 17. Total Income or (Loss) Before Adjustments (subtract column 16 from colu
      "form-1118.0.sched_a.total_col_17": 1000000,
      // Row A, Column 2(h) — Other foreign taxes paid or accrued on services income
      "form-1118.1.sched_b_part1.a_col_2h": 190000,
      // Row A, Column 2(j) — Total foreign taxes paid or accrued (add columns 2(a) through 2(i))
      "form-1118.1.sched_b_part1.a_col_2j": 190000,
      // Totals, Column 2(h) — Other foreign taxes paid or accrued on services income
      "form-1118.1.sched_b_part1.total_col_2h": 190000,
      // Totals, Column 2(j) — Total foreign taxes paid or accrued (add columns 2(a) through 2(i))
      "form-1118.1.sched_b_part1.total_col_2j": 190000,
      // Line 1a — Total foreign taxes paid or accrued (total from Part I, column 2(j))
      "form-1118.1.sched_b_part2.1a_total_foreign_taxes": 190000,
      // Line 5 — Sum of any carryover of foreign taxes (from Schedule K, line 3, column (xiv), and
      "form-1118.1.sched_b_part2.5_carryover_of_foreign_taxes": 33050,
      // Line 6 — Total foreign taxes (combine lines 1a through 5)
      "form-1118.1.sched_b_part2.6_total_foreign_taxes": 223050,
      // Line 7 — Amount from the applicable column of Schedule J, Part I, line 11 (or the "Totals"
      "form-1118.1.sched_b_part2.7_schedule_j_or_a_income": 1000000,
      // Line 8a — Total taxable income from all sources (enter taxable income from the corporation
      "form-1118.1.sched_b_part2.8a_total_taxable_income": 10000000,
      // Line 8c — Subtract line 8b from line 8a
      "form-1118.1.sched_b_part2.8c_line_8a_minus_8b": 10000000,
      // Line 10 — Total U.S. income tax against which credit is allowed (regular tax liability min
      "form-1118.1.sched_b_part2.10_total_us_tax_liability": 2100000,
      // Line 11 — Multiply line 9 by line 10
      "form-1118.1.sched_b_part2.11_line_9_times_10": 210000,
      // Line 13 — Credit limitation (add lines 11 and 12)
      "form-1118.1.sched_b_part2.13_credit_limitation": 210000,
      // Line 14 — Separate foreign tax credit (enter the smaller of line 6 or line 13)
      "form-1118.1.sched_b_part2.14_separate_foreign_tax_credit": 210000,
      // Line 2 — Credit for taxes on foreign branch category income
      "form-1118.2.sched_b_part3.2_credit_foreign_branch_income": 105000,
      // Line 3 — Credit for taxes on passive category income
      "form-1118.2.sched_b_part3.3_credit_passive_income": 42000,
      // Line 4 — Credit for taxes on general category income
      "form-1118.2.sched_b_part3.4_credit_general_income": 210000,
      // Line 7 — Total (add lines 1 through 6)
      "form-1118.2.sched_b_part3.7_total_credits": 357000,
      // Line 8 — Enter the smaller of Schedule B, Part II, line 10, or Schedule B, Part III, line
      "form-1118.2.sched_b_part3.8_smaller_of_part2_line10_or_part3_line7": 357000,
      // Line 10 — Total foreign tax credit (subtract line 9 from line 8)
      "form-1118.2.sched_b_part3.10_total_foreign_tax_credit": 357000,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 160000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 160000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 160000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 160000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 160000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 144250,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 28000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 28000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 28000,
      // Line 16 — Tax (the tax on line 15, plus the section 962 tax: box 3, "962")
      "form-1040.line.16": 27467,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 27467,
      // Line 22 — Subtract line 21 from line 18
      "form-1040.line.22": 27467,
      // Line 24 — Add lines 22 and 23. This is your total tax
      "form-1040.line.24": 27467,
      // Line 34 — Line 33 minus line 24. Amount overpaid
      "form-1040.line.34": 533,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 533,
    },
    // A section 962 election (Form 1118 files): line 16 adds its tax with box 3 and "962" (federal/section962Tax.ts).
    renderedText: { "form-1040.line.16_other_form_number": "962 0" },
    renderedChecked: ["form-1040.line.16_from_other_form"],
    renderedBlank: ["form-1040.line.37"],
  },
};

export function sevannaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
