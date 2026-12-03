/*
 * tamra — LOCKED expected values, drafted from the engine's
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
  "form-8993": {
    engineFields: {
      // Line 21 — FDII (multiply line 8 by line 20): 0 for a 962 electing individual (8993-3)
      "form-8993.0.part3.21_fdii": 0,
      // Line 22 — GILTI inclusion
      "form-8993.0.part3.22_gilti_inclusion": 250000,
      // Line 23 — Total FDII and GILTI (add lines 21 and 22)
      "form-8993.0.part3.23_total_fdii_and_gilti": 250000,
      // Line 24 — Taxable income
      "form-8993.0.part3.24_taxable_income": 420000,
      // Line 25 — Excess FDII and GILTI over taxable income: zero or less, enter -0-
      "form-8993.0.part3.25_excess_over_taxable_income": 0,
      // Line 26 — FDII reduction
      "form-8993.0.part3.26_fdii_reduction": 0,
      // Line 27 — GILTI reduction
      "form-8993.0.part3.27_gilti_reduction": 0,
      // Line 28 — FDII deduction
      "form-8993.0.part3.28_fdii_deduction": 0,
      // Line 29 — GILTI deduction: (250,000 − 0 + 50,000 section 78) × 50%
      "form-8993.0.part3.29_gilti_deduction": 150000,
    },
    renderedText: {
      "form-8993.0.header.name_of_person_filing": "Tamra Quillfeather",
      "form-8993.0.header.identifying_number": "400-00-8993",
    },
    // Parts I and II are blank for a 962 electing individual (8993-3); line 20 has no denominator.
    renderedBlank: [
      "form-8993.0.part1.1_gross_income",
      "form-8993.0.part1.8_dii",
      "form-8993.0.part2.9a_col_a",
      "form-8993.0.part2.19_col_d",
      "form-8993.0.part3.20_foreign_derived_ratio",
    ],
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 185000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 185000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 185000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 185000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 185000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 169250,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 34000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 34000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 34000,
      // Line 16 — Tax (the tax on line 15, plus the section 962 tax: box 3, "962")
      "form-1040.line.16": 90167,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 90167,
      // Line 22 — Subtract line 21 from line 18
      "form-1040.line.22": 90167,
      // Line 24 — Add lines 22 and 23. This is your total tax
      "form-1040.line.24": 90167,
      // Line 37 — Subtract line 33 from line 24. Amount you owe
      "form-1040.line.37": 56167,
    },
    // A section 962 election (Form 8993 files): line 16 adds its tax with box 3 and "962" (federal/section962Tax.ts).
    renderedText: { "form-1040.line.16_other_form_number": "962 56,700" },
    renderedChecked: ["form-1040.line.16_from_other_form"],
    renderedBlank: ["form-1040.line.34", "form-1040.line.35a"],
  },
};

export function tamraExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
