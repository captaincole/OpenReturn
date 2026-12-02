/*
 * caraline — LOCKED expected values, drafted from the engine's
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
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 9000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 9000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 9000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 9000,
      // Line 21 — Repairs and maintenance
      "schedule-c.0.line.21": 1800,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 2350,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 950,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 1500,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 6600,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 2400,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 2400,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 3 — Combine lines 1a, 1b, and 2: line 2 is skipped for the nonfarm optional method
      "schedule-se.0.line.3": 0,
      // Line 4a — line 3 is not more than zero
      "schedule-se.0.line.4a": 0,
      // Line 4b — If you elect one or both of the optional methods, enter the total of lines 15 an
      "schedule-se.0.line.4b": 6000,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 6000,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 6000,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 744,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 174,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 918,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 459,
      // Line 16 — Subtract line 15 from line 14
      "schedule-se.1.line.16": 7240,
      // Line 17 — Enter the smaller of: two-thirds (2/3) of gross nonfarm income (not less than ze
      "schedule-se.1.line.17": 6000,
    },
    renderedBlank: [
      // Line 2 — skipped: "Skip line 2 if you use the nonfarm optional method in Part II"
      "schedule-se.0.line.2",
      // Line 15 — no farm
      "schedule-se.1.line.15",
    ],
    renderedChecked: [
      // Line A — an approved Form 4361 and $6,000 of other net earnings
      "schedule-se.0.line.a_form_4361_exempt",
    ],
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 1941,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 1941,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 1941,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 388,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 388,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 17691,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 17691,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 3538,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 388,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 2400,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 2400,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 459,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 459,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 918,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 918,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 31500,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 31500,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 2400,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 33900,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 459,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 33441,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 33441,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 388,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 16138,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 17303,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 1841,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 1841,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 1841,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 918,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 2759,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 1800,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 1800,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 1800,
      // Line 37 — Amount you owe
      "form-1040.line.37": 959,
    },
  },
};

export function caralineExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
