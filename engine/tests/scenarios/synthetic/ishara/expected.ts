/*
 * ishara — LOCKED expected values, drafted from the engine's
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
  "form-8854": {
    engineFields: {
      // Line 1, row 1, column (b) — Amount of mark-to-market gain or (loss) reported on prior-year
      "form-8854.3.part3.1_row1_col_b_prior_mtm_gain_loss": 420000,
      // Line 1, row 1, column (c) — Amount of tax deferred on prior-year Form 8854
      "form-8854.3.part3.1_row1_col_c_prior_tax_deferred": 84300,
      // Line 1, row 2, column (b) — Amount of mark-to-market gain or (loss) reported on prior-year
      "form-8854.3.part3.1_row2_col_b_prior_mtm_gain_loss": 260000,
      // Line 1, row 2, column (c) — Amount of tax deferred on prior-year Form 8854
      "form-8854.3.part3.1_row2_col_c_prior_tax_deferred": 52180,
      // Line 2, row 1 — Amount of distribution (eligible deferred compensation)
      "form-8854.4.part3.2_row1_distribution": 36000,
      // Line 2, row 1 — Amount withheld at source, if any (eligible deferred compensation)
      "form-8854.4.part3.2_row1_withheld": 7200,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 145000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 145000,
      // Line 5a — Pensions and annuities
      "form-1040.line.5a": 36000,
      // Line 5b — Taxable amount
      "form-1040.line.5b": 36000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 181000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 181000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 181000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 165250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 32507,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 32507,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 32507,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 32507,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 26000,
      // Line 25b — Federal income tax withheld from Form(s) 1099
      "form-1040.line.25b": 7200,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 33200,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 33200,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 693,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 693,
    },
  },
};

export function isharaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
