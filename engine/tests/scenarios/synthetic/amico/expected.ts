/*
 * amico — LOCKED expected values, drafted from the engine's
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
  "form-8865-schedule-p": {
    engineFields: {
      // Part I Row 1, column (c) — FMV of interest acquired
      "form-8865-schedule-p.0.part1.row_1_col_c": 98995,
      // Part I Row 1, column (d) — Basis in interest acquired
      "form-8865-schedule-p.0.part1.row_1_col_d": 98995,
      // Part I Row 2, column (c) — FMV of interest acquired
      "form-8865-schedule-p.0.part1.row_2_col_c": 150000,
      // Part I Row 2, column (d) — Basis in interest acquired
      "form-8865-schedule-p.0.part1.row_2_col_d": 150000,
      // Part I Row 3, column (c) — FMV of interest acquired
      "form-8865-schedule-p.0.part1.row_3_col_c": 131500,
      // Part I Row 3, column (d) — Basis in interest acquired
      "form-8865-schedule-p.0.part1.row_3_col_d": 131500,
      // Part II Row 1, column (c) — FMV of interest disposed
      "form-8865-schedule-p.0.part2.row_1_col_c": 162932,
      // Part II Row 1, column (d) — Basis in interest disposed
      "form-8865-schedule-p.0.part2.row_1_col_d": 117400,
      // Part II Row 2, column (c) — FMV of interest disposed
      "form-8865-schedule-p.0.part2.row_2_col_c": 104000,
      // Part II Row 2, column (d) — Basis in interest disposed
      "form-8865-schedule-p.0.part2.row_2_col_d": 117300,
      // Part II Row 3, column (c) — FMV of interest disposed
      "form-8865-schedule-p.0.part2.row_3_col_c": 142500,
      // Part II Row 3, column (d) — Basis in interest disposed
      "form-8865-schedule-p.0.part2.row_3_col_d": 159900,
      // Part III Row 1, column (c) — FMV of interest
      "form-8865-schedule-p.0.part3.row_1_col_c": 118000,
      // Part III Row 1, column (d) — Basis in interest
      "form-8865-schedule-p.0.part3.row_1_col_d": 101200,
      // Part III Row 2, column (c) — FMV of interest
      "form-8865-schedule-p.0.part3.row_2_col_c": 296000,
      // Part III Row 2, column (d) — Basis in interest
      "form-8865-schedule-p.0.part3.row_2_col_d": 254100,
      // Part III Row 3, column (c) — FMV of interest
      "form-8865-schedule-p.0.part3.row_3_col_c": 402000,
      // Part III Row 3, column (d) — Basis in interest
      "form-8865-schedule-p.0.part3.row_3_col_d": 389300,
    },
    renderedText: {
      // The header comes from the partnership's Form 8865 fact.
      "form-8865-schedule-p.0.header.1_filer_name": "Amico Ferrandell",
      "form-8865-schedule-p.0.header.3_foreign_partnership_name": "Corticeira Vale Alto Lda",
      "form-8865-schedule-p.0.header.5_reference_id_number": "CORTICEIRAVALEALTO2021",
      "form-8865-schedule-p.0.part1.row_1_col_b": "02/10/2025",
      "form-8865-schedule-p.0.part1.row_1_col_e": "0%",
      "form-8865-schedule-p.0.part1.row_1_col_f": "12%",
      // The percentages differ among capital, profits, losses and deductions.
      "form-8865-schedule-p.0.part1.row_3_col_f": "See Below",
      "form-8865-schedule-p.0.part3.row_3_col_e": "See Below",
      "form-8865-schedule-p.0.part3.row_2_col_a":
        "Admission of a new partner for a cash contribution",
      "form-8865-schedule-p.0.part4.row_1":
        "Part I, row 1, column (c): converted from EUR at 1.0312 (Federal Reserve H.10, 2025-02-10)",
      "form-8865-schedule-p.0.part4.row_2":
        "Part I, row 3, column (f): capital 34%, profits 34%, losses 40%, deductions 40%",
      "form-8865-schedule-p.0.part4.row_4":
        "Part II, row 1, column (c): converted from EUR at 1.1638 (Federal Reserve H.10, 2025-10-15)",
      "form-8865-schedule-p.0.part4.row_6":
        "Part II, row 2: a statement under Regulations section 1.751-1(a)(3) is required",
      // No gain or loss was recognized, so Part IV states none (part-ii-5::b02); his own notes say why.
      "form-8865-schedule-p.0.part4.row_8":
        "Part II, row 1, column (c): a gift; no gain or loss recognized",
    },
    renderedBlank: [
      // A withdrawal names no person who acquired the interest (part-ii-5::b01).
      "form-8865-schedule-p.0.part2.row_2_col_a",
      // 12 Part IV lines exceed the 10 lines on the face, so row 10 is an overflow gap.
      "form-8865-schedule-p.0.part4.row_10",
    ],
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 195000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 195000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 195000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 195000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 195000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 179250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 35867,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 35867,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 35867,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 35867,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 35600,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 35600,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 35600,
      // Line 37 — Amount you owe
      "form-1040.line.37": 267,
    },
  },
};

export function amicoExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
