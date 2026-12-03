/*
 * narishma — LOCKED expected values, drafted from the engine's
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
      // Line 1, column (ii) — Income or (loss) before adjustments (Foreign branch income)
      "form-1118-schedule-j.0.part1.1_col_ii": 100000,
      // Line 1, column (iii) — Income or (loss) before adjustments (Passive category income)
      "form-1118-schedule-j.0.part1.1_col_iii": -300000,
      // Line 1, column (vi) — Income or (loss) before adjustments (U.S. income)
      "form-1118-schedule-j.0.part1.1_col_vi": 400000,
      // Line 2c, column (ii) — Allocation of separate limitation losses: Passive category income (
      "form-1118-schedule-j.0.part1.2c_col_ii": 100000,
      // Line 2c, column (iii) — Allocation of separate limitation losses: Passive category income
      "form-1118-schedule-j.0.part1.2c_col_iii": 100000,
      // Line 3, column (iii) — Subtotal — Combine lines 1 through 2e (Passive category income)
      "form-1118-schedule-j.0.part1.3_col_iii": -200000,
      // Line 3, column (vi) — Subtotal — Combine lines 1 through 2e (U.S. income)
      "form-1118-schedule-j.0.part1.3_col_vi": 400000,
      // Line 4, column (iii) — Allocation of overall foreign losses (Passive category income)
      "form-1118-schedule-j.0.part1.4_col_iii": 200000,
      // Line 4, column (vi) — Allocation of overall foreign losses (U.S. income)
      "form-1118-schedule-j.0.part1.4_col_vi": 200000,
      // Line 6, column (vi) — Subtotal — Combine lines 3 through 5 (U.S. income)
      "form-1118-schedule-j.0.part1.6_col_vi": 200000,
      // Line 8, column (vi) — Subtotal — Combine lines 6 and 7 (U.S. income)
      "form-1118-schedule-j.0.part1.8_col_vi": 200000,
      // Line 10, column (ii) — Recapture of overall domestic losses (Foreign branch income)
      "form-1118-schedule-j.0.part1.10_col_ii": 50000,
      // Line 10, column (vi) — Recapture of overall domestic losses (U.S. income)
      "form-1118-schedule-j.0.part1.10_col_vi": 50000,
      // Line 11, column (ii) — Numerator of Limitation Fraction — Combine lines 8 through 10 (Fore
      "form-1118-schedule-j.0.part1.11_col_ii": 50000,
      // Row c, column (ii) — Year-end balance to recharacterize: Passive category income (Foreign
      "form-1118-schedule-j.1.part2.c_col_ii": 100000,
      // Line 1, column (iii) — Overall foreign loss account: Beginning balance (Passive category i
      "form-1118-schedule-j.1.part3.1_col_iii": 30000,
      // Line 2, column (iii) — Overall foreign loss account: Current year additions (Passive categ
      "form-1118-schedule-j.1.part3.2_col_iii": 200000,
      // Line 5, column (iii) — Overall foreign loss account: Ending balance — Combine lines 1 thro
      "form-1118-schedule-j.1.part3.5_col_iii": 230000,
      // Line 1, column (ii) — Overall domestic loss account: Beginning balance (Foreign branch inc
      "form-1118-schedule-j.1.part4.1_col_ii": 50000,
      // Line 4, column (ii) — Overall domestic loss account: Subtotal — Combine lines 1 through 3
      "form-1118-schedule-j.1.part4.4_col_ii": 50000,
      // Line 5, column (ii) — Overall domestic loss account: Current year recapture (from Part I,
      "form-1118-schedule-j.1.part4.5_col_ii": 50000,
      /* Verified zeros (README.md): the branch income after the passive loss, the passive loss after line 4, and the branch's domestic loss account after its recapture. */
      "form-1118-schedule-j.0.part1.3_col_ii": 0,
      "form-1118-schedule-j.0.part1.6_col_ii": 0,
      "form-1118-schedule-j.0.part1.6_col_iii": 0,
      "form-1118-schedule-j.0.part1.8_col_ii": 0,
      "form-1118-schedule-j.0.part1.8_col_iii": 0,
      "form-1118-schedule-j.0.part1.11_col_iii": 0,
      "form-1118-schedule-j.1.part4.6_col_ii": 0,
    },
    // The header (hand-checked: README.md).
    renderedText: {
      "form-1118-schedule-j.0.header.calendar_year": "25",
      "form-1118-schedule-j.0.header.name_of_corporation": "Halvenrook Optics Inc",
      "form-1118-schedule-j.0.header.employer_identification_number": "00-0003118",
    },
  },
  "form-1118": {
    engineFields: {
      // Row A, column 7. Sales
      "form-1118.0.sched_a.a_col_7": 900000,
      // Row A, column 12. Total (add columns 3(a) through 9 and 11)
      "form-1118.0.sched_a.a_col_12": 900000,
      // Totals, column 7. Sales
      "form-1118.0.sched_a.total_col_7": 900000,
      // Totals, column 12. Total (add columns 3(a) through 9 and 11)
      "form-1118.0.sched_a.total_col_12": 900000,
      // Row A, column 13(f). Expenses Allocable to Sales Income
      "form-1118.0.sched_a.a_col_13f": 800000,
      // Totals, column 13(f). Expenses Allocable to Sales Income
      "form-1118.0.sched_a.total_col_13f": 800000,
      // Row A, column 13(k). Total Allocable Deductions (add columns 13(a) through 13(h) and 13(j)
      "form-1118.0.sched_a.a_col_13k": 800000,
      // Row A, column 16. Total Deductions (add columns 13(k) through 15)
      "form-1118.0.sched_a.a_col_16": 800000,
      // Row A, column 17. Total Income or (Loss) Before Adjustments (subtract column 16 from colum
      "form-1118.0.sched_a.a_col_17": 100000,
      // Totals, column 13(k). Total Allocable Deductions (add columns 13(a) through 13(h) and 13(j
      "form-1118.0.sched_a.total_col_13k": 800000,
      // Totals, column 16. Total Deductions (add columns 13(k) through 15)
      "form-1118.0.sched_a.total_col_16": 800000,
      // Totals, column 17. Total Income or (Loss) Before Adjustments (subtract column 16 from colu
      "form-1118.0.sched_a.total_col_17": 100000,
      // Line 7 — Amount from the applicable column of Schedule J, Part I, line 11 (or the "Totals"
      "form-1118.1.sched_b_part2.7_schedule_j_or_a_income": 50000,
      // Line 8a — Total taxable income from all sources (enter taxable income from the corporation
      "form-1118.1.sched_b_part2.8a_total_taxable_income": 200000,
      // Line 8c — Subtract line 8b from line 8a
      "form-1118.1.sched_b_part2.8c_line_8a_minus_8b": 200000,
      // Line 10 — Total U.S. income tax against which credit is allowed (regular tax liability min
      "form-1118.1.sched_b_part2.10_total_us_tax_liability": 42000,
      // Line 11 — Multiply line 9 by line 10
      "form-1118.1.sched_b_part2.11_line_9_times_10": 10500,
      // Line 13 — Credit limitation (add lines 11 and 12)
      "form-1118.1.sched_b_part2.13_credit_limitation": 10500,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 128000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 128000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 128000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 128000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 128000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 112250,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 18900,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 18900,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 18900,
      // Line 16 — Tax (the tax on line 15, plus the section 962 tax: box 3, "962")
      "form-1040.line.16": 19787,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 19787,
      // Line 22 — Subtract line 21 from line 18
      "form-1040.line.22": 19787,
      // Line 24 — Add lines 22 and 23. This is your total tax
      "form-1040.line.24": 19787,
      // Line 37 — Subtract line 33 from line 24. Amount you owe
      "form-1040.line.37": 887,
    },
    // A section 962 election (Form 1118 files): line 16 adds its tax with box 3 and "962" (federal/section962Tax.ts).
    renderedText: { "form-1040.line.16_other_form_number": "962 0" },
    renderedChecked: ["form-1040.line.16_from_other_form"],
    renderedBlank: ["form-1040.line.34", "form-1040.line.35a"],
  },
};

export function narishmaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
