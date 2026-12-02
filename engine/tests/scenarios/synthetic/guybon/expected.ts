/*
 * guybon — LOCKED expected values, drafted from the engine's
 * output on 2026-12-02 (scripts/draftExpected.ts).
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
  "form-8959": {
    engineFields: {
      // Line 1 — Medicare wages and tips from Form W-2, box 5
      "form-8959.0.line.1_medicare_wages_tips": 280000,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 280000,
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 250000,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-8959.0.line.6_excess_medicare_wages": 30000,
      // Line 7 — Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9% (0.009)
      "form-8959.0.line.7_additional_medicare_tax_wages": 270,
      // Line 14 — Railroad retirement (RRTA) compensation and tips from Form(s) W-2, box 14
      "form-8959.0.line.14_rrta_compensation_tips": 260000,
      // Line 15 — Enter the following amount for your filing status
      "form-8959.0.line.15_filing_status_threshold_rrta": 250000,
      // Line 16 — Subtract line 15 from line 14. If zero or less, enter -0-
      "form-8959.0.line.16_excess_rrta_compensation": 10000,
      // Line 17 — Additional Medicare Tax on railroad retirement (RRTA) compensation. Multiply lin
      "form-8959.0.line.17_additional_medicare_tax_rrta": 90,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 360,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 4780,
      // Line 20 — Enter the amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 280000,
      // Line 21 — Multiply line 20 by 1.45% (0.0145). Regular Medicare tax withholding on Medicare
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 4060,
      // Line 22 — Subtract line 21 from line 19. If zero or less, enter -0-. Additional Medicare T
      "form-8959.0.line.22_additional_medicare_tax_withholding_wages": 720,
      // Line 23 — Additional Medicare Tax withholding on railroad retirement (RRTA) compensation f
      "form-8959.0.line.23_additional_medicare_tax_withholding_rrta": 540,
      // Line 24 — Total Additional Medicare Tax withholding. Add lines 22 and 23
      "form-8959.0.line.24_total_additional_medicare_tax_withholding": 1260,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 360,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 360,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 522000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 522000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 522000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 522000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 522000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 490500,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 111086,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 111086,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 111086,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 360,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 111446,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 115000,
      // Line 25c — Federal income tax withheld from other forms (see instructions)
      "form-1040.line.25c": 1260,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 116260,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 116260,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 4814,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 4814,
    },
  },
};

export function guybonExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
