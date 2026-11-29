/*
 * jheran — LOCKED expected values, drafted from the engine's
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
  "form-8865-schedule-g": {
    engineFields: {
      // Line 1, column (6)(a) — Fair market value on the date of contribution
      "form-8865-schedule-g.0.part1.1_col_6a": 2400000,
      // Line 1, column (6)(c) — Built-in gain on the date of contribution
      "form-8865-schedule-g.0.part1.1_col_6c": 2400000,
      // Line 2, column (6)(a) — Fair market value on the date of contribution
      "form-8865-schedule-g.0.part1.2_col_6a": 1500000,
      // Line 2, column (6)(b) — Basis on the date of contribution
      "form-8865-schedule-g.0.part1.2_col_6b": 300000,
      // Line 2, column (6)(c) — Built-in gain on the date of contribution
      "form-8865-schedule-g.0.part1.2_col_6c": 1200000,
      // Line 3, column (6)(a) — Fair market value on the date of contribution
      "form-8865-schedule-g.0.part1.3_col_6a": 900000,
      // Line 3, column (6)(b) — Basis on the date of contribution
      "form-8865-schedule-g.0.part1.3_col_6b": 450000,
      // Line 3, column (6)(c) — Built-in gain on the date of contribution
      "form-8865-schedule-g.0.part1.3_col_6c": 450000,
      // Line 4, column (6)(a) — Fair market value on the date of contribution
      "form-8865-schedule-g.0.part1.4_col_6a": 600000,
      // Line 4, column (6)(b) — Basis on the date of contribution
      "form-8865-schedule-g.0.part1.4_col_6b": 250000,
      // Line 4, column (6)(c) — Built-in gain on the date of contribution
      "form-8865-schedule-g.0.part1.4_col_6c": 350000,
      // Part I line 1, column (a) — Remaining built-in gain at beginning of tax year
      "form-8865-schedule-g.0.part2.1_col_a": 2080000,
      // Part I line 1, column (b) — Remaining built-in gain at end of tax year
      "form-8865-schedule-g.0.part2.1_col_b": 1920000,
      // Part I line 1, column (c) — Remedial income allocated to U.S. transferor
      "form-8865-schedule-g.0.part2.1_col_c": 64000,
      // Part I line 2, column (a) — Remaining built-in gain at beginning of tax year
      "form-8865-schedule-g.0.part2.2_col_a": 1200000,
      // Part I line 2, column (b) — Remaining built-in gain at end of tax year
      "form-8865-schedule-g.0.part2.2_col_b": 990000,
      // Part I line 2, column (c) — Remedial income allocated to U.S. transferor
      "form-8865-schedule-g.0.part2.2_col_c": 18000,
      // Part I line 2, column (d) — Gain recognized due to acceleration event
      "form-8865-schedule-g.0.part2.2_col_d": 150000,
      // Part I line 3, column (a) — Remaining built-in gain at beginning of tax year
      "form-8865-schedule-g.0.part2.3_col_a": 440385,
      // Part I line 3, column (b) — Remaining built-in gain at end of tax year
      "form-8865-schedule-g.0.part2.3_col_b": 428846,
      // Part I line 3, column (c) — Remedial income allocated to U.S. transferor
      "form-8865-schedule-g.0.part2.3_col_c": 3462,
      // Part I line 4, column (a) — Remaining built-in gain at beginning of tax year
      "form-8865-schedule-g.0.part2.4_col_a": 350000,
      // Part I line 4, column (e) — Gain recognized due to section 367 transfer
      "form-8865-schedule-g.0.part2.4_col_e": 87500,
      // Total row, column (a) — Remaining built-in gain at beginning of tax year
      "form-8865-schedule-g.0.part2.total_col_a": 4070385,
      // Total row, column (b) — Remaining built-in gain at end of tax year
      "form-8865-schedule-g.0.part2.total_col_b": 3338846,
      // Total row, column (c) — Remedial income allocated to U.S. transferor
      "form-8865-schedule-g.0.part2.total_col_c": 85462,
      // Total row, column (d) — Gain recognized due to acceleration event
      "form-8865-schedule-g.0.part2.total_col_d": 150000,
      // Total row, column (e) — Gain recognized due to section 367 transfer
      "form-8865-schedule-g.0.part2.total_col_e": 87500,
      // Part I line 1, column 1(b) — Income: Tax amount
      "form-8865-schedule-g.1.part4.1_col_1b": 64000,
      // Part I line 1, column 3(a) — Deduction: Book amount
      "form-8865-schedule-g.1.part4.1_col_3a": 112000,
      // Part I line 2, column 1(b) — Income: Tax amount
      "form-8865-schedule-g.1.part4.2_col_1b": 18000,
      // Part I line 2, column 3(a) — Deduction: Book amount
      "form-8865-schedule-g.1.part4.2_col_3a": 56000,
      // Part I line 2, column 3(b) — Deduction: Tax amount
      "form-8865-schedule-g.1.part4.2_col_3b": 14000,
      // Part I line 3, column 1(a) — Income: Book amount
      "form-8865-schedule-g.1.part4.3_col_1a": 63000,
      // Part I line 3, column 1(b) — Income: Tax amount
      "form-8865-schedule-g.1.part4.3_col_1b": 66462,
      // Part I line 3, column 3(a) — Deduction: Book amount
      "form-8865-schedule-g.1.part4.3_col_3a": 16154,
      // Part I line 3, column 3(b) — Deduction: Tax amount
      "form-8865-schedule-g.1.part4.3_col_3b": 8077,
    },
    renderedText: {
      "form-8865-schedule-g.0.header.name_of_filer": "Jheran Balisande",
      "form-8865-schedule-g.0.header.partnership_name": "Tamarind Optics Partners LP",
      "form-8865-schedule-g.0.header.reference_id_number": "TAMARIND2023",
      "form-8865-schedule-g.0.header.us_transferor_name": "Jheran Balisande",
      "form-8865-schedule-g.0.part1.1_col_1": "2023",
      "form-8865-schedule-g.0.part1.1_col_2":
        "Customer relationships and goodwill of Balisande Instruments",
      "form-8865-schedule-g.0.part1.1_col_3": "15 years",
      "form-8865-schedule-g.0.part1.4_col_1": "2025",
      "form-8865-schedule-g.1.part3.1_col_1a": "70",
      "form-8865-schedule-g.1.part3.3_col_2b": "5",
      "form-8865-schedule-g.1.part3.4_col_4c": "25",
    },
    renderedBlank: [
      "form-8865-schedule-g.0.part1.4_col_3",
      "form-8865-schedule-g.0.part1.4a_col_6a",
      "form-8865-schedule-g.0.part2.1_col_d",
      "form-8865-schedule-g.0.part2.1_col_e",
      "form-8865-schedule-g.0.header.successor_partnership",
    ],
    renderedChecked: [
      "form-8865-schedule-g.0.header.filing_year_tax_year_of_contribution",
      "form-8865-schedule-g.0.header.filing_year_annual_reporting",
      "form-8865-schedule-g.0.part1.1_col_4",
      "form-8865-schedule-g.0.part1.2_col_7a",
      "form-8865-schedule-g.0.part1.3_col_5",
      "form-8865-schedule-g.0.part1.3_col_7d",
      "form-8865-schedule-g.0.part1.4_col_7e",
      "form-8865-schedule-g.0.part1.tiered_partnership_rules_no",
      "form-8865-schedule-g.1.part5.1_acceleration_event_yes",
      "form-8865-schedule-g.1.part5.2_termination_event_no",
      "form-8865-schedule-g.1.part5.3_successor_event_no",
      "form-8865-schedule-g.1.part5.4_tax_disposition_yes",
      "form-8865-schedule-g.1.part5.5_section_367_transfer_yes",
      "form-8865-schedule-g.1.part5.6a_additional_721c_property_yes",
      "form-8865-schedule-g.1.part5.6b_gain_deferral_method_yes",
      "form-8865-schedule-g.1.part5.7a_treaty_waiver_filed_yes",
      "form-8865-schedule-g.1.part5.7b_effectively_connected_income_yes",
    ],
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 192000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 192000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 192000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 192000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 192000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 176250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 35147,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 35147,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 35147,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 35147,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 36000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 36000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 36000,
      // Line 34 — Overpaid
      "form-1040.line.34": 853,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 853,
    },
  },
};

export function jheranExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
