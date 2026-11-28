/*
 * selande — LOCKED expected values, drafted from the engine's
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

const FORM = "form-8275-r";
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);
const PART_I_COLUMNS = [
  "detailed_description_col_c",
  "regulation_section_col_a",
  "item_or_group_col_b",
  "description_continued_col_c",
  "form_or_schedule_col_d",
  "line_no_col_e",
  "amount_col_f",
];
const PART_II_ROWS = ["detailed_explanation", "explanation_continued_2", "explanation_continued_3"];

/* Copy 1 holds two items: lines 3 to 6, Part III, the foreign entity and Part IV rows 11 to 28 stay blank. */
const BLANK = [
  `${FORM}.0.header.foreign_entity_name`,
  `${FORM}.0.header.foreign_entity_ein`,
  `${FORM}.0.header.foreign_entity_reference_id`,
  ...range(3, 6).flatMap((line) => PART_I_COLUMNS.map((name) => `${FORM}.0.part1.${line}_${name}`)),
  ...range(3, 6).flatMap((line) => PART_II_ROWS.map((name) => `${FORM}.0.part2.${line}_${name}`)),
  `${FORM}.0.part3.1_entity_name_address_zip`,
  `${FORM}.0.part3.2_entity_identifying_number`,
  ...["begin", "end"].flatMap((edge) =>
    ["month", "day", "year"].map((part) => `${FORM}.0.part3.3_entity_tax_year_${edge}_${part}`),
  ),
  `${FORM}.0.part3.4_entity_irs_service_center`,
  ...range(11, 28).map((row) => `${FORM}.1.part4.explanations_row${row}`),
];

const EXPECTED: Record<string, Partial<ExpectedResults>> = {
  /*
   * Copy 1 of Form 8275-R: her own two items (facts.ts). Line 1 column (f)
   * reads Schedule C line 16b; line 2 states its amount, part of line 27b.
   * The text is laid out by federal/8275-r/lines.ts and checked by hand
   * against the rendered PDF (README.md). Copy 2, the partnership's, is
   * checked in tests/unit/federal/8275-r/form.test.ts.
   */
  "form-8275-r": {
    engineFields: {
      // Part I line 1 — (f) Amount
      "form-8275-r.0.part1.1_amount_col_f": 2840,
      // Part I line 2 — (f) Amount
      "form-8275-r.0.part1.2_amount_col_f": 6500,
    },
    renderedText: {
      "form-8275-r.0.header.taxpayer_name": "Selande Varrowmere",
      "form-8275-r.0.header.identifying_number": "400-00-8275",
      "form-8275-r.0.part1.1_regulation_section_col_a": "See Part IV",
      "form-8275-r.0.part1.1_item_or_group_col_b": "Interest",
      "form-8275-r.0.part1.1_detailed_description_col_c":
        "Interest paid in 2025 on a 2023 income tax",
      "form-8275-r.0.part1.1_description_continued_col_c":
        "deficiency from the consulting business",
      "form-8275-r.0.part1.1_form_or_schedule_col_d": "Sch C",
      "form-8275-r.0.part1.1_line_no_col_e": "16b",
      "form-8275-r.0.part1.2_regulation_section_col_a": "1.162-5(b)(3)(i)",
      "form-8275-r.0.part1.2_item_or_group_col_b": "Education",
      "form-8275-r.0.part1.2_detailed_description_col_c":
        "Data science certificate program at Trinity",
      "form-8275-r.0.part1.2_description_continued_col_c":
        "Bluff Community College: tuition, course fees",
      "form-8275-r.0.part1.2_form_or_schedule_col_d": "Sch C",
      "form-8275-r.0.part1.2_line_no_col_e": "27b",
      "form-8275-r.1.part4.explanations_row1": "Part I, line 1, column (a): 1.163-9T(b)(2)(i)(A)",
      "form-8275-r.1.part4.explanations_row2":
        "Part I, line 2, column (c) (continued): and books (part of line 27b)",
      "form-8275-r.1.part4.explanations_row6": "the statute for this one kind of interest.",
      "form-8275-r.1.part4.explanations_row10": "because of work that I do not do.",
    },
    renderedBlank: BLANK,
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 184000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 184000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 184000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 184000,
      // Line 18 — Office expense
      "schedule-c.0.line.18": 1900,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 1150,
      // Line 16b — Interest: Other
      "schedule-c.0.line.16b": 2840,
      // Line 17 — Legal and professional services
      "schedule-c.0.line.17": 3200,
      // Line 27b — Other expenses (from line 48)
      "schedule-c.0.line.27b": 8900,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 17990,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 166010,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 166010,
      // Part V — Other expenses: amount (row 1)
      "schedule-c.1.line.48_amount_1": 6500,
      // Part V — Other expenses: amount (row 2)
      "schedule-c.1.line.48_amount_2": 2400,
      // Line 48 — Total other expenses
      "schedule-c.1.line.48": 8900,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 28 row A — (i) Nonpassive loss allowed (see Schedule K-1)
      "schedule-e.1.line.28_row_a_col_i_nonpassive_loss_allowed": 18400,
      // Line 29b — Totals, column (i) nonpassive loss allowed
      "schedule-e.1.line.29b_totals_col_i": 18400,
      // Line 31 — Add columns (g), (i), and (j) of line 29b
      "schedule-e.1.line.31_add_loss_columns": 18400,
      // Line 32 — Total partnership and S corporation income or (loss). Combine lines 30 and 31
      "schedule-e.1.line.32_total_partnership_s_corp_income": -18400,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": -18400,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31
      "schedule-se.0.line.2": 166010,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 166010,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235)
      "schedule-se.0.line.4a": 153310,
      // Line 4c — Combine lines 4a and 4b
      "schedule-se.0.line.4c": 153310,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 153310,
      // Line 9 — Subtract line 8d from line 7
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 19010,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 4446,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 23456,
      // Line 13 — Deduction for one-half of self-employment tax
      "schedule-se.0.line.13": 11728,
    },
  },
  "form-172": {
    engineFields: {
      // Line 1 — AGI less the standard deduction: above 0, so no net operating loss
      "form-172.0.part1.1_agi_less_deductions": 120132,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 154282,
      // Line 2 — Total qualified business income or (loss)
      "form-8995.0.line.2": 154282,
      // Line 4 — Total qualified business income
      "form-8995.0.line.4": 154282,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 30856,
      // Line 10 — Qualified business income deduction before the income limitation
      "form-8995.0.line.10": 30856,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 120132,
      // Line 13 — Subtract line 12 from line 11
      "form-8995.0.line.13": 120132,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 24026,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 24026,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss)
      "schedule-1.0.line.3": 166010,
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc.
      "schedule-1.0.line.5": -18400,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 147610,
      // Line 15 — Deductible part of self-employment tax
      "schedule-1.1.line.15": 11728,
      // Line 26 — Adjustments to income
      "schedule-1.1.line.26": 11728,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax
      "schedule-2.0.line.4_self_employment_tax": 23456,
      // Line 21 — Total other taxes
      "schedule-2.1.line.21_total_other_taxes": 23456,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 147610,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 147610,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 11728,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 135882,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 135882,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 24026,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 39776,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 96106,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 16062,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 16062,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 16062,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 23456,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 39518,
      // Line 37 — Amount you owe
      "form-1040.line.37": 39518,
    },
  },
};

export function selandeExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
