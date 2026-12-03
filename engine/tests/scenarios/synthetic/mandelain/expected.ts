/*
 * mandelain — LOCKED expected values, drafted from the engine's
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
      // Line 1, column (i) — Income or (loss) before adjustments (Section 951A income)
      "form-1118-schedule-j.0.part1.1_col_i": 300000,
      // Line 1, column (ii) — Income or (loss) before adjustments (Foreign branch income)
      "form-1118-schedule-j.0.part1.1_col_ii": -60000,
      // Line 1, column (iii) — Income or (loss) before adjustments (Passive category income)
      "form-1118-schedule-j.0.part1.1_col_iii": 100000,
      // Line 1, column (iv) — Income or (loss) before adjustments (General category income)
      "form-1118-schedule-j.0.part1.1_col_iv": 400000,
      // Line 1, column (v) — Income or (loss) before adjustments (Other income)
      "form-1118-schedule-j.0.part1.1_col_v": 200000,
      // Line 1, column (vi) — Income or (loss) before adjustments (U.S. income)
      "form-1118-schedule-j.0.part1.1_col_vi": 1060000,
      // Line 2b, column (i) — Allocation of separate limitation losses: Foreign branch income (Sec
      "form-1118-schedule-j.0.part1.2b_col_i": 18000,
      // Line 2b, column (ii) — Allocation of separate limitation losses: Foreign branch income (Fo
      "form-1118-schedule-j.0.part1.2b_col_ii": 60000,
      // Line 2b, column (iii) — Allocation of separate limitation losses: Foreign branch income (P
      "form-1118-schedule-j.0.part1.2b_col_iii": 6000,
      // Line 2b, column (iv) — Allocation of separate limitation losses: Foreign branch income (Ge
      "form-1118-schedule-j.0.part1.2b_col_iv": 24000,
      // Line 2b, column (v) — Allocation of separate limitation losses: Foreign branch income (Oth
      "form-1118-schedule-j.0.part1.2b_col_v": 12000,
      // Line 3, column (i) — Subtotal — Combine lines 1 through 2e (Section 951A income)
      "form-1118-schedule-j.0.part1.3_col_i": 282000,
      // Line 3, column (iii) — Subtotal — Combine lines 1 through 2e (Passive category income)
      "form-1118-schedule-j.0.part1.3_col_iii": 94000,
      // Line 3, column (iv) — Subtotal — Combine lines 1 through 2e (General category income)
      "form-1118-schedule-j.0.part1.3_col_iv": 376000,
      // Line 3, column (v) — Subtotal — Combine lines 1 through 2e (Other income)
      "form-1118-schedule-j.0.part1.3_col_v": 188000,
      // Line 3, column (vi) — Subtotal — Combine lines 1 through 2e (U.S. income)
      "form-1118-schedule-j.0.part1.3_col_vi": 1060000,
      // Line 6, column (i) — Subtotal — Combine lines 3 through 5 (Section 951A income)
      "form-1118-schedule-j.0.part1.6_col_i": 282000,
      // Line 6, column (iii) — Subtotal — Combine lines 3 through 5 (Passive category income)
      "form-1118-schedule-j.0.part1.6_col_iii": 94000,
      // Line 6, column (iv) — Subtotal — Combine lines 3 through 5 (General category income)
      "form-1118-schedule-j.0.part1.6_col_iv": 376000,
      // Line 6, column (v) — Subtotal — Combine lines 3 through 5 (Other income)
      "form-1118-schedule-j.0.part1.6_col_v": 188000,
      // Line 6, column (vi) — Subtotal — Combine lines 3 through 5 (U.S. income)
      "form-1118-schedule-j.0.part1.6_col_vi": 1060000,
      // Line 7, column (i) — Recapture of overall foreign losses (Section 951A income)
      "form-1118-schedule-j.0.part1.7_col_i": 77049,
      // Line 7, column (iii) — Recapture of overall foreign losses (Passive category income)
      "form-1118-schedule-j.0.part1.7_col_iii": 72426,
      // Line 7, column (iv) — Recapture of overall foreign losses (General category income)
      "form-1118-schedule-j.0.part1.7_col_iv": 289705,
      // Line 7, column (v) — Recapture of overall foreign losses (Other income)
      "form-1118-schedule-j.0.part1.7_col_v": 30820,
      // Line 7, column (vi) — Recapture of overall foreign losses (U.S. income)
      "form-1118-schedule-j.0.part1.7_col_vi": 470000,
      // Line 8, column (i) — Subtotal — Combine lines 6 and 7 (Section 951A income)
      "form-1118-schedule-j.0.part1.8_col_i": 204951,
      // Line 8, column (iii) — Subtotal — Combine lines 6 and 7 (Passive category income)
      "form-1118-schedule-j.0.part1.8_col_iii": 21574,
      // Line 8, column (iv) — Subtotal — Combine lines 6 and 7 (General category income)
      "form-1118-schedule-j.0.part1.8_col_iv": 86295,
      // Line 8, column (v) — Subtotal — Combine lines 6 and 7 (Other income)
      "form-1118-schedule-j.0.part1.8_col_v": 157180,
      // Line 8, column (vi) — Subtotal — Combine lines 6 and 7 (U.S. income)
      "form-1118-schedule-j.0.part1.8_col_vi": 1530000,
      // Line 9a, column (i) — Recharacterization of separate limitation income: Section 951A incom
      "form-1118-schedule-j.0.part1.9a_col_i": 204951,
      // Line 9a, column (iv) — Recharacterization of separate limitation income: Section 951A inco
      "form-1118-schedule-j.0.part1.9a_col_iv": 204951,
      // Line 9c, column (i) — Recharacterization of separate limitation income: Passive category i
      "form-1118-schedule-j.0.part1.9c_col_i": 21574,
      // Line 9c, column (iii) — Recharacterization of separate limitation income: Passive category
      "form-1118-schedule-j.0.part1.9c_col_iii": 21574,
      // Line 9d, column (iii) — Recharacterization of separate limitation income: General category
      "form-1118-schedule-j.0.part1.9d_col_iii": 51777,
      // Line 9d, column (iv) — Recharacterization of separate limitation income: General category
      "form-1118-schedule-j.0.part1.9d_col_iv": 86295,
      // Line 9d, column (v) — Recharacterization of separate limitation income: General category i
      "form-1118-schedule-j.0.part1.9d_col_v": 34518,
      // Line 9e, column (iii) — Recharacterization of separate limitation income: Other income (Pa
      "form-1118-schedule-j.0.part1.9e_col_iii": 5000,
      // Line 9e, column (v) — Recharacterization of separate limitation income: Other income (Othe
      "form-1118-schedule-j.0.part1.9e_col_v": 5000,
      // Line 10, column (iii) — Recapture of overall domestic losses (Passive category income)
      "form-1118-schedule-j.0.part1.10_col_iii": 299565,
      // Line 10, column (v) — Recapture of overall domestic losses (Other income)
      "form-1118-schedule-j.0.part1.10_col_v": 230435,
      // Line 10, column (vi) — Recapture of overall domestic losses (U.S. income)
      "form-1118-schedule-j.0.part1.10_col_vi": 530000,
      // Line 11, column (i) — Numerator of Limitation Fraction — Combine lines 8 through 10 (Secti
      "form-1118-schedule-j.0.part1.11_col_i": 21574,
      // Line 11, column (iii) — Numerator of Limitation Fraction — Combine lines 8 through 10 (Pas
      "form-1118-schedule-j.0.part1.11_col_iii": 356342,
      // Line 11, column (iv) — Numerator of Limitation Fraction — Combine lines 8 through 10 (Gene
      "form-1118-schedule-j.0.part1.11_col_iv": 204951,
      // Line 11, column (v) — Numerator of Limitation Fraction — Combine lines 8 through 10 (Other
      "form-1118-schedule-j.0.part1.11_col_v": 417133,
      // Row a, column (iv) — Year-end balance to recharacterize: Section 951A income (General cate
      "form-1118-schedule-j.1.part2.a_col_iv": 5049,
      // Row b, column (i) — Year-end balance to recharacterize: Foreign branch income (Section 951
      "form-1118-schedule-j.1.part2.b_col_i": 18000,
      // Row b, column (iii) — Year-end balance to recharacterize: Foreign branch income (Passive c
      "form-1118-schedule-j.1.part2.b_col_iii": 6000,
      // Row b, column (iv) — Year-end balance to recharacterize: Foreign branch income (General ca
      "form-1118-schedule-j.1.part2.b_col_iv": 14000,
      // Row b, column (v) — Year-end balance to recharacterize: Foreign branch income (Other incom
      "form-1118-schedule-j.1.part2.b_col_v": 12000,
      // Row c, column (i) — Year-end balance to recharacterize: Passive category income (Section 9
      "form-1118-schedule-j.1.part2.c_col_i": 8426,
      // Row d, column (iii) — Year-end balance to recharacterize: General category income (Passive
      "form-1118-schedule-j.1.part2.d_col_iii": 8223,
      // Row d, column (v) — Year-end balance to recharacterize: General category income (Other inc
      "form-1118-schedule-j.1.part2.d_col_v": 5482,
      // Line 1, column (i) — Overall foreign loss account: Beginning balance (Section 951A income)
      "form-1118-schedule-j.1.part3.1_col_i": 100000,
      // Line 1, column (ii) — Overall foreign loss account: Beginning balance (Foreign branch inco
      "form-1118-schedule-j.1.part3.1_col_ii": 25000,
      // Line 1, column (iii) — Overall foreign loss account: Beginning balance (Passive category i
      "form-1118-schedule-j.1.part3.1_col_iii": 200000,
      // Line 1, column (iv) — Overall foreign loss account: Beginning balance (General category in
      "form-1118-schedule-j.1.part3.1_col_iv": 500000,
      // Line 1, column (v) — Overall foreign loss account: Beginning balance (Other income)
      "form-1118-schedule-j.1.part3.1_col_v": 40000,
      // Line 2, column (i) — Overall foreign loss account: Current year additions (Section 951A in
      "form-1118-schedule-j.1.part3.2_col_i": 7000,
      // Line 3, column (iv) — Overall foreign loss account: Current year reductions (other than re
      "form-1118-schedule-j.1.part3.3_col_iv": 2000,
      // Line 4, column (i) — Overall foreign loss account: Current year recapture (from Part I, li
      "form-1118-schedule-j.1.part3.4_col_i": 77049,
      // Line 4, column (iii) — Overall foreign loss account: Current year recapture (from Part I,
      "form-1118-schedule-j.1.part3.4_col_iii": 72426,
      // Line 4, column (iv) — Overall foreign loss account: Current year recapture (from Part I, l
      "form-1118-schedule-j.1.part3.4_col_iv": 289705,
      // Line 4, column (v) — Overall foreign loss account: Current year recapture (from Part I, li
      "form-1118-schedule-j.1.part3.4_col_v": 30820,
      // Line 5, column (i) — Overall foreign loss account: Ending balance — Combine lines 1 throug
      "form-1118-schedule-j.1.part3.5_col_i": 29951,
      // Line 5, column (ii) — Overall foreign loss account: Ending balance — Combine lines 1 throu
      "form-1118-schedule-j.1.part3.5_col_ii": 25000,
      // Line 5, column (iii) — Overall foreign loss account: Ending balance — Combine lines 1 thro
      "form-1118-schedule-j.1.part3.5_col_iii": 127574,
      // Line 5, column (iv) — Overall foreign loss account: Ending balance — Combine lines 1 throu
      "form-1118-schedule-j.1.part3.5_col_iv": 208295,
      // Line 5, column (v) — Overall foreign loss account: Ending balance — Combine lines 1 throug
      "form-1118-schedule-j.1.part3.5_col_v": 9180,
      // Line 1, column (iii) — Overall domestic loss account: Beginning balance (Passive category
      "form-1118-schedule-j.1.part4.1_col_iii": 400000,
      // Line 1, column (v) — Overall domestic loss account: Beginning balance (Other income)
      "form-1118-schedule-j.1.part4.1_col_v": 300000,
      // Line 2, column (iv) — Overall domestic loss account: Current year additions (General categ
      "form-1118-schedule-j.1.part4.2_col_iv": 12000,
      // Line 3, column (iii) — Overall domestic loss account: Current year reductions (other than
      "form-1118-schedule-j.1.part4.3_col_iii": 10000,
      // Line 4, column (iii) — Overall domestic loss account: Subtotal — Combine lines 1 through 3
      "form-1118-schedule-j.1.part4.4_col_iii": 390000,
      // Line 4, column (iv) — Overall domestic loss account: Subtotal — Combine lines 1 through 3
      "form-1118-schedule-j.1.part4.4_col_iv": 12000,
      // Line 4, column (v) — Overall domestic loss account: Subtotal — Combine lines 1 through 3 (
      "form-1118-schedule-j.1.part4.4_col_v": 300000,
      // Line 5, column (iii) — Overall domestic loss account: Current year recapture (from Part I,
      "form-1118-schedule-j.1.part4.5_col_iii": 299565,
      // Line 5, column (v) — Overall domestic loss account: Current year recapture (from Part I, l
      "form-1118-schedule-j.1.part4.5_col_v": 230435,
      // Line 6, column (iii) — Overall domestic loss account: Ending balance — Subtract line 5 fro
      "form-1118-schedule-j.1.part4.6_col_iii": 90435,
      // Line 6, column (iv) — Overall domestic loss account: Ending balance — Subtract line 5 from
      "form-1118-schedule-j.1.part4.6_col_iv": 12000,
      // Line 6, column (v) — Overall domestic loss account: Ending balance — Subtract line 5 from
      "form-1118-schedule-j.1.part4.6_col_v": 69565,
      /* Verified zeros (README.md): the foreign branch column after its loss is allocated, and the general category's domestic loss account, empty at the start of the year. */
      "form-1118-schedule-j.0.part1.3_col_ii": 0,
      "form-1118-schedule-j.0.part1.6_col_ii": 0,
      "form-1118-schedule-j.0.part1.8_col_ii": 0,
      "form-1118-schedule-j.0.part1.11_col_ii": 0,
      "form-1118-schedule-j.1.part4.1_col_iv": 0,
    },
    // The header and the labels of column (v) and its rows (hand-checked: README.md).
    renderedText: {
      "form-1118-schedule-j.0.header.calendar_year": "25",
      "form-1118-schedule-j.0.header.name_of_corporation": "Corvane Basin Fabrication Inc",
      "form-1118-schedule-j.0.header.employer_identification_number": "00-0002118",
      "form-1118-schedule-j.0.part1.col_v_identify_1": "RBT -",
      "form-1118-schedule-j.0.part1.col_v_identify_2": "Italy, General",
      "form-1118-schedule-j.0.part1.9e_identify_1": "RBT -",
      "form-1118-schedule-j.0.part1.9e_identify_2": "Italy, General",
      "form-1118-schedule-j.1.part2.col_v_identify_1": "RBT -",
      "form-1118-schedule-j.1.part2.col_v_identify_2": "Italy, General",
    },
    // Row 2e and Part II row e have no amount, so they carry no label.
    renderedBlank: [
      "form-1118-schedule-j.0.part1.2e_identify_1",
      "form-1118-schedule-j.1.part2.e_identify_1",
    ],
  },
  /* The summary copy (section 951A): line 7 is Schedule J line 11, column (i); 21,574 / 2,000,000 = 0.0107870 of 420,000. */
  "form-1118": {
    engineFields: {
      "form-1118.0.sched_a.a_col_3a": 350000,
      "form-1118.0.sched_a.total_col_3a": 350000,
      "form-1118.0.sched_a.a_col_12": 350000,
      "form-1118.0.sched_a.total_col_12": 350000,
      "form-1118.0.sched_a.a_col_13c": 50000,
      "form-1118.0.sched_a.total_col_13c": 50000,
      "form-1118.0.sched_a.a_col_13k": 50000,
      "form-1118.0.sched_a.a_col_16": 50000,
      "form-1118.0.sched_a.a_col_17": 300000,
      "form-1118.0.sched_a.total_col_13k": 50000,
      "form-1118.0.sched_a.total_col_16": 50000,
      "form-1118.0.sched_a.total_col_17": 300000,
      "form-1118.1.sched_b_part2.7_schedule_j_or_a_income": 21574,
      "form-1118.1.sched_b_part2.8a_total_taxable_income": 2000000,
      "form-1118.1.sched_b_part2.8c_line_8a_minus_8b": 2000000,
      "form-1118.1.sched_b_part2.10_total_us_tax_liability": 420000,
      "form-1118.1.sched_b_part2.11_line_9_times_10": 4531,
      "form-1118.1.sched_b_part2.13_credit_limitation": 4531,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 142000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 142000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 142000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 142000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 142000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 126250,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 21500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 21500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 21500,
      // Line 16 — Tax (the tax on line 15, plus the section 962 tax: box 3, "962")
      "form-1040.line.16": 23147,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 23147,
      // Line 22 — Subtract line 21 from line 18
      "form-1040.line.22": 23147,
      // Line 24 — Add lines 22 and 23. This is your total tax
      "form-1040.line.24": 23147,
      // Line 37 — Subtract line 33 from line 24. Amount you owe
      "form-1040.line.37": 1647,
    },
    // A section 962 election (Form 1118 files): line 16 adds its tax with box 3 and "962" (federal/section962Tax.ts).
    renderedText: { "form-1040.line.16_other_form_number": "962 0" },
    renderedChecked: ["form-1040.line.16_from_other_form"],
    renderedBlank: ["form-1040.line.34", "form-1040.line.35a"],
  },
};

export function mandelainExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
