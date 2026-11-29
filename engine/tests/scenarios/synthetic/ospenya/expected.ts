/*
 * ospenya — LOCKED expected values, drafted from the engine's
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

const P1 = (line: number, column: string) => `form-8275.0.part1.${line}_${column}`;
const P2 = (line: number, row: number) =>
  `form-8275.0.part2.${line}_detailed_explanation_row${row}`;
const P4 = (row: number) => `form-8275.1.part4.explanations_row${row}`;

/* Rows 9 to 27 of Part IV: the overflow and line 7 fill eight rows. */
const EMPTY_PART_IV_ROWS = Array.from({ length: 19 }, (_, index) => P4(index + 9));

/* The first copy (her own items) has no foreign entity and no Part III. */
const NO_ENTITY = [
  "form-8275.0.header.foreign_entity_name",
  "form-8275.0.header.foreign_entity_ein",
  "form-8275.0.header.foreign_entity_reference_id",
  "form-8275.0.part3.1_pass_through_entity_name_address",
  "form-8275.0.part3.2_pass_through_entity_id",
  "form-8275.0.part3.3_tax_year_begin_month",
  "form-8275.0.part3.3_tax_year_end_year",
  "form-8275.0.part3.4_pass_through_irs_center",
];

/* Column (a) is blank where the item names no rule; a short explanation leaves rows blank. */
const BLANK_CELLS = [
  P1(1, "rev_rul_rev_proc_col_a"),
  P1(3, "rev_rul_rev_proc_col_a"),
  P1(4, "rev_rul_rev_proc_col_a"),
  P1(6, "rev_rul_rev_proc_col_a"),
  P2(1, 3),
  P2(3, 2),
  P2(6, 2),
];

const EXPECTED: Record<string, Partial<ExpectedResults>> = {
  /*
   * Form 8275 has no tax: the first copy prints her seven items (facts.ts,
   * items.ts), laid out by federal/8275/lines.ts. Columns (f) of lines 1 and 2
   * read Schedule 1 line 8z and Form 1040 line 2b. Checked by hand against the
   * rendered PDF (README.md). The golden PDF holds this first copy only; the
   * second copy, the fund's statement, is checked in
   * tests/unit/federal/8275/form.test.ts.
   */
  "form-8275": {
    renderedText: {
      "form-8275.0.header.taxpayer_name": "Ospenya Brightwater",
      "form-8275.0.header.identifying_number": "400-00-8275",
      [P1(1, "item_or_group_col_b")]: "Settlement",
      [P1(1, "detailed_description_col_c")]:
        "Lump-sum payment from a former employer to\nsettle an employment claim, paid in June 2025",
      [P1(1, "form_or_schedule_col_d")]: "Schedule 1",
      [P1(1, "line_no_col_e")]: "8z",
      [P1(2, "rev_rul_rev_proc_col_a")]: "Section 61(a)(4)",
      [P1(2, "item_or_group_col_b")]: "Interest income",
      [P1(2, "line_no_col_e")]: "2b",
      [P1(3, "item_or_group_col_b")]: "See Part IV",
      [P1(5, "rev_rul_rev_proc_col_a")]: "See Part IV",
      [P1(5, "item_or_group_col_b")]: "Stock award",
      [P1(6, "detailed_description_col_c")]: "Holiday gift cards from my employer",
      [P2(2, 3)]:
        "$820 paid in 2025. The business did not pay any interest in 2023 or 2024, and I did not report any for those years. I",
      [P4(1)]: "Part I, line 1, column (c), continued: with no withholding and no Form W-2",
      [P4(2)]: "Part I, line 3, column (b): Employee relocation reimbursement",
      [P4(3)]: "Part I, line 5, column (a): Sections 83(a) and 451(a) of the Code",
      [P4(4)]:
        "Part I, line 7: (b) Phone stipend; (c) Monthly cell phone allowance from my employer; (d) Form 1040; (e) 1a; (f) 1,200",
      [P4(5)]:
        "Part II, line 2, continued: disclose the item because the note does not say whether the unpaid interest was added to the",
      [P4(6)]: "principal.",
      [P4(7)]:
        "Part II, line 7: My employer pays $100 a month toward my phone and includes it in box 1. I use the phone mostly for",
      [P4(8)]: "work.",
    },
    renderedBlank: [...NO_ENTITY, ...BLANK_CELLS, ...EMPTY_PART_IV_ROWS],
    engineFields: {
      // Line 1 — (f) Amount
      "form-8275.0.part1.1_amount_col_f": 6500,
      // Line 2 — (f) Amount
      "form-8275.0.part1.2_amount_col_f": 820,
      // Line 3 — (f) Amount
      "form-8275.0.part1.3_amount_col_f": 4800,
      // Line 4 — (f) Amount
      "form-8275.0.part1.4_amount_col_f": 7500,
      // Line 5 — (f) Amount
      "form-8275.0.part1.5_amount_col_f": 12000,
      // Line 6 — (f) Amount
      "form-8275.0.part1.6_amount_col_f": 300,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 8z — Other income amount
      "schedule-1.0.line.8z": 6500,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 6500,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 6500,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 96000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 96000,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 820,
      // Line 3b — Ordinary dividends
      "form-1040.line.3b": 1350,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 6500,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 104670,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 104670,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 104670,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 88920,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 14478,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 14478,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 14478,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 14478,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 14900,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 14900,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 14900,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 422,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 422,
    },
  },
};

export function ospenyaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
