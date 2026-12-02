/*
 * rafela — LOCKED expected values, drafted from the engine's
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
  "schedule-d": {
    engineFields: {
      // Line 12 — Net long-term gain or (loss) from partnerships, S corporations, estates, and tru
      "schedule-d.0.line.12_net_long_term_passthrough": 8400,
      // Line 15 — Net long-term capital gain or (loss). Combine lines 8a through 14 in column (h)
      "schedule-d.0.line.15_net_long_term_gain_loss": 8400,
      // Line 16 — Combine lines 7 and 15 and enter the result
      "schedule-d.1.line.16_combined_gain_loss": 8400,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 10 — Amount paid with request for extension to file
      "schedule-3.0.line.10": 1200,
      // Line 13a — Form 2439
      "schedule-3.0.line.13a": 1764,
      // Line 13b — Section 1341 credit for repayment of amounts included in income from earlier ye
      "schedule-3.0.line.13b": 1430,
      // Line 14 — Total other payments or refundable credits. Add lines 13a through 13z
      "schedule-3.0.line.14": 3194,
      // Line 15 — Add lines 9 through 12 and 14. Enter here and on Form 1040, line 31
      "schedule-3.0.line.15": 4394,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 96000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 96000,
      // Line 7a — Capital gain or (loss). Attach Schedule D if required
      "form-1040.line.7a": 8400,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 104400,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 104400,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 104400,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 88650,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 13835,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 13835,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 13835,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 13835,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 11800,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 11800,
      // Line 31 — Amount from Schedule 3, line 15
      "form-1040.line.31": 4394,
      // Line 32 — Add lines 27a, 28, 29, 30, and 31. Total other payments and refundable credits
      "form-1040.line.32": 4394,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 16194,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 2359,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 2359,
    },
  },
};

export function rafelaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
