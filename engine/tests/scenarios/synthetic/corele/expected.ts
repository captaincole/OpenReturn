/*
 * corele — LOCKED expected values, drafted from the engine's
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
  "schedule-e": {
    engineFields: {
      // Line 38 — (c) Excess inclusion from Schedules Q, line 2c (see instructions)
      "schedule-e.1.line.38_col_c_excess_inclusion": 8813,
      // Line 38 — (d) Taxable income (net loss) from Schedules Q, line 1b
      "schedule-e.1.line.38_col_d_taxable_income": 9040,
      // Line 38 — (e) Income from Schedules Q, line 3b
      "schedule-e.1.line.38_col_e_schedules_q_income": 297,
      // Line 39 — Combine columns (d) and (e) only
      "schedule-e.1.line.39_remic_income_combined": 9337,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 9337,
    },
    renderedText: {
      // Line 38 — (a) Name
      "schedule-e.1.line.38_col_a_name": "Heartland Residential REMIC Trust 2019-R",
      // Line 38 — (b) Employer identification number
      "schedule-e.1.line.38_col_b_ein": "00-0003816",
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 9337,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 9337,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 13000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 13000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 9337,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 22337,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 22337,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 22337,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 8813,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 883,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 883,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 883,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 883,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 1100,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 1100,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 1100,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 217,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 217,
    },
  },
};

export function coreleExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
