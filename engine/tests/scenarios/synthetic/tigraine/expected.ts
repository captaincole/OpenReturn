/*
 * tigraine — LOCKED expected values, drafted from the engine's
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
  "form-1118-schedule-j": {
    engineFields: {
      // Line 1, column (iii) — Income or (loss) before adjustments (Passive category income)
      "form-1118-schedule-j.0.part1.1_col_iii": 100000,
      // Line 1, column (iv) — Income or (loss) before adjustments (General category income)
      "form-1118-schedule-j.0.part1.1_col_iv": 500000,
      // Line 1, column (vi) — Income or (loss) before adjustments (U.S. income)
      "form-1118-schedule-j.0.part1.1_col_vi": -150000,
      // Line 3, column (iii) — Subtotal — Combine lines 1 through 2e (Passive category income)
      "form-1118-schedule-j.0.part1.3_col_iii": 100000,
      // Line 3, column (iv) — Subtotal — Combine lines 1 through 2e (General category income)
      "form-1118-schedule-j.0.part1.3_col_iv": 500000,
      // Line 3, column (vi) — Subtotal — Combine lines 1 through 2e (U.S. income)
      "form-1118-schedule-j.0.part1.3_col_vi": -150000,
      // Line 5, column (iii) — Allocation of domestic losses (Passive category income)
      "form-1118-schedule-j.0.part1.5_col_iii": 25000,
      // Line 5, column (iv) — Allocation of domestic losses (General category income)
      "form-1118-schedule-j.0.part1.5_col_iv": 125000,
      // Line 5, column (vi) — Allocation of domestic losses (U.S. income)
      "form-1118-schedule-j.0.part1.5_col_vi": 150000,
      // Line 6, column (iii) — Subtotal — Combine lines 3 through 5 (Passive category income)
      "form-1118-schedule-j.0.part1.6_col_iii": 75000,
      // Line 6, column (iv) — Subtotal — Combine lines 3 through 5 (General category income)
      "form-1118-schedule-j.0.part1.6_col_iv": 375000,
      // Line 7, column (iv) — Recapture of overall foreign losses (General category income)
      "form-1118-schedule-j.0.part1.7_col_iv": 40000,
      // Line 7, column (vi) — Recapture of overall foreign losses (U.S. income)
      "form-1118-schedule-j.0.part1.7_col_vi": 40000,
      // Line 8, column (iii) — Subtotal — Combine lines 6 and 7 (Passive category income)
      "form-1118-schedule-j.0.part1.8_col_iii": 75000,
      // Line 8, column (iv) — Subtotal — Combine lines 6 and 7 (General category income)
      "form-1118-schedule-j.0.part1.8_col_iv": 335000,
      // Line 8, column (vi) — Subtotal — Combine lines 6 and 7 (U.S. income)
      "form-1118-schedule-j.0.part1.8_col_vi": 40000,
      // Line 9c, column (iii) — Recharacterization of separate limitation income: Passive category
      "form-1118-schedule-j.0.part1.9c_col_iii": 20000,
      // Line 9c, column (iv) — Recharacterization of separate limitation income: Passive category
      "form-1118-schedule-j.0.part1.9c_col_iv": 20000,
      // Line 11, column (iii) — Numerator of Limitation Fraction — Combine lines 8 through 10 (Pas
      "form-1118-schedule-j.0.part1.11_col_iii": 55000,
      // Line 11, column (iv) — Numerator of Limitation Fraction — Combine lines 8 through 10 (Gene
      "form-1118-schedule-j.0.part1.11_col_iv": 355000,
      // Line 1, column (iv) — Overall foreign loss account: Beginning balance (General category in
      "form-1118-schedule-j.1.part3.1_col_iv": 40000,
      // Line 4, column (iv) — Overall foreign loss account: Current year recapture (from Part I, l
      "form-1118-schedule-j.1.part3.4_col_iv": 40000,
      // Line 2, column (iii) — Overall domestic loss account: Current year additions (Passive cate
      "form-1118-schedule-j.1.part4.2_col_iii": 25000,
      // Line 2, column (iv) — Overall domestic loss account: Current year additions (General categ
      "form-1118-schedule-j.1.part4.2_col_iv": 125000,
      // Line 4, column (iii) — Overall domestic loss account: Subtotal — Combine lines 1 through 3
      "form-1118-schedule-j.1.part4.4_col_iii": 25000,
      // Line 4, column (iv) — Overall domestic loss account: Subtotal — Combine lines 1 through 3
      "form-1118-schedule-j.1.part4.4_col_iv": 125000,
      // Line 6, column (iii) — Overall domestic loss account: Ending balance — Subtract line 5 fro
      "form-1118-schedule-j.1.part4.6_col_iii": 25000,
      // Line 6, column (iv) — Overall domestic loss account: Ending balance — Subtract line 5 from
      "form-1118-schedule-j.1.part4.6_col_iv": 125000,
      /* Verified zeros (README.md): U.S. income after the U.S. loss is shared, the general account after its recapture, and the two domestic loss accounts that open this year. */
      "form-1118-schedule-j.0.part1.6_col_vi": 0,
      "form-1118-schedule-j.1.part3.5_col_iv": 0,
      "form-1118-schedule-j.1.part4.1_col_iii": 0,
      "form-1118-schedule-j.1.part4.1_col_iv": 0,
    },
    // The header (hand-checked: README.md).
    renderedText: {
      "form-1118-schedule-j.0.header.calendar_year": "25",
      "form-1118-schedule-j.0.header.name_of_corporation": "Pellwick Instruments Inc",
      "form-1118-schedule-j.0.header.employer_identification_number": "00-0004118",
    },
  },
  "form-1118": {
    engineFields: {
      // Row A, column 8. Gross Income From Performance of Services
      "form-1118.0.sched_a.a_col_8": 650000,
      // Row A, column 12. Total (add columns 3(a) through 9 and 11)
      "form-1118.0.sched_a.a_col_12": 650000,
      // Totals, column 8. Gross Income From Performance of Services
      "form-1118.0.sched_a.total_col_8": 650000,
      // Totals, column 12. Total (add columns 3(a) through 9 and 11)
      "form-1118.0.sched_a.total_col_12": 650000,
      // Row A, column 13(g). Expenses Allocable to Gross Income From Performance of Services
      "form-1118.0.sched_a.a_col_13g": 150000,
      // Totals, column 13(g). Expenses Allocable to Gross Income From Performance of Services
      "form-1118.0.sched_a.total_col_13g": 150000,
      // Row A, column 13(k). Total Allocable Deductions (add columns 13(a) through 13(h) and 13(j)
      "form-1118.0.sched_a.a_col_13k": 150000,
      // Row A, column 16. Total Deductions (add columns 13(k) through 15)
      "form-1118.0.sched_a.a_col_16": 150000,
      // Row A, column 17. Total Income or (Loss) Before Adjustments (subtract column 16 from colum
      "form-1118.0.sched_a.a_col_17": 500000,
      // Totals, column 13(k). Total Allocable Deductions (add columns 13(a) through 13(h) and 13(j
      "form-1118.0.sched_a.total_col_13k": 150000,
      // Totals, column 16. Total Deductions (add columns 13(k) through 15)
      "form-1118.0.sched_a.total_col_16": 150000,
      // Totals, column 17. Total Income or (Loss) Before Adjustments (subtract column 16 from colu
      "form-1118.0.sched_a.total_col_17": 500000,
      // Line 7 — Amount from the applicable column of Schedule J, Part I, line 11 (or the "Totals"
      "form-1118.1.sched_b_part2.7_schedule_j_or_a_income": 355000,
      // Line 8a — Total taxable income from all sources (enter taxable income from the corporation
      "form-1118.1.sched_b_part2.8a_total_taxable_income": 450000,
      // Line 8c — Subtract line 8b from line 8a
      "form-1118.1.sched_b_part2.8c_line_8a_minus_8b": 450000,
      // Line 10 — Total U.S. income tax against which credit is allowed (regular tax liability min
      "form-1118.1.sched_b_part2.10_total_us_tax_liability": 94500,
      // Line 11 — Multiply line 9 by line 10
      "form-1118.1.sched_b_part2.11_line_9_times_10": 74550,
      // Line 13 — Credit limitation (add lines 11 and 12)
      "form-1118.1.sched_b_part2.13_credit_limitation": 74550,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 156000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 156000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 156000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 156000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 156000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 140250,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 26000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 26000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 26000,
      // Line 16 — Tax (the tax on line 15, plus the section 962 tax: box 3, "962")
      "form-1040.line.16": 26507,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 26507,
      // Line 22 — Subtract line 21 from line 18
      "form-1040.line.22": 26507,
      // Line 24 — Add lines 22 and 23. This is your total tax
      "form-1040.line.24": 26507,
      // Line 37 — Subtract line 33 from line 24. Amount you owe
      "form-1040.line.37": 507,
    },
    // A section 962 election (Form 1118 files): line 16 adds its tax with box 3 and "962" (federal/section962Tax.ts).
    renderedText: { "form-1040.line.16_other_form_number": "962 0" },
    renderedChecked: ["form-1040.line.16_from_other_form"],
    renderedBlank: ["form-1040.line.34", "form-1040.line.35a"],
  },
};

export function tigraineExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
