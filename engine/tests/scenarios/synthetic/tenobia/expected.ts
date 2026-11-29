/*
 * tenobia — LOCKED expected values, drafted from the engine's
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
  "form-8925": {
    engineFields: {
      // Line 1 — Enter the number of employees the policyholder had at the end of the tax year
      "form-8925.0.line.1_number_of_employees": 14,
      // Line 2 — Enter the number of employees included on line 1 who were insured at the end of t
      "form-8925.0.line.2_employees_insured": 4,
      // Line 3 — Enter the total amount of employer-owned life insurance in force at the end of th
      "form-8925.0.line.3_total_insurance_in_force": 2750000,
      // Line 4b — If "No," enter the number of employees included on line 2 for whom the policyhol
      "form-8925.0.line.4b_employees_without_consent": 1,
    },
    renderedText: {
      "form-8925.0.header.name_shown_on_return": "Tenobia Quillmarsh & Corvin Quillmarsh",
      "form-8925.0.header.identifying_number": "400-00-8925",
      "form-8925.0.header.type_of_business": "Civil engineering services",
    },
    // Tenobia is the policyholder named above; line 4a is "No".
    renderedBlank: [
      "form-8925.0.header.policyholder_name",
      "form-8925.0.header.policyholder_identifying_number",
      "form-8925.0.line.4a_valid_consent_yes",
    ],
    renderedChecked: ["form-8925.0.line.4a_valid_consent_no"],
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 980000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 980000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 980000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 980000,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 72000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 30000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 18000,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 12000,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 700000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 832000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 148000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 148000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 148000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 148000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 136678,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 136678,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 136678,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 16948,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 3964,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 20912,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 10456,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 148000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 148000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 10456,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 10456,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 137544,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 137544,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 137544,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 27509,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 27509,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 174044,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 174044,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 34809,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 27509,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 20912,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 20912,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 68000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 68000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 148000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 216000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 10456,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 205544,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 205544,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 27509,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 59009,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 146535,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 22066,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 22066,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 22066,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 20912,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 42978,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 5400,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 5400,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 5400,
      // Line 37 — Amount you owe
      "form-1040.line.37": 37578,
    },
  },
};

export function tenobiaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
