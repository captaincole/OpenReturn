/*
 * estanda — LOCKED expected values, worked by hand on 2026-12-22 from the
 * 2025 Form 1040 and Form 8606 instructions before the engine ran (README.md,
 * "Hand check").
 *
 * UNVERIFIED: no CPA return or filed-return check stands behind these values.
 *
 * Edit by hand. Change a value only after you verify it against the form
 * instructions or a filed return (scripts/compareFiled).
 */

import type { ExpectedResults } from "../../../types.js";

const EXPECTED: Record<string, Partial<ExpectedResults>> = {
  "schedule-1": {
    engineFields: {
      // Line 20 — IRA deduction
      "schedule-1.1.line.20": 4960,
      // Line 26 — Add lines 11 through 23 and 25. These are your adjustments to income
      "schedule-1.1.line.26": 4960,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 133000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 133000,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 615,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 133615,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 4960,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 128655,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 128655,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 97155,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 11207,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 11207,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 12100,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 12100,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 893,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 893,
    },
  },
  "form-8606": {
    engineFields: {
      // Line 1 — Nondeductible contributions to traditional IRAs for 2025
      "form-8606.0.line.1_nondeductible_traditional_contributions": 3040,
      // Line 3 — Add lines 1 and 2
      "form-8606.0.line.3_total_contributions_and_basis": 3040,
      // Line 14 — Total basis in traditional IRAs for 2025 and earlier years
      "form-8606.0.line.14_total_traditional_basis_end": 3040,
    },
  },
};

export function estandaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
