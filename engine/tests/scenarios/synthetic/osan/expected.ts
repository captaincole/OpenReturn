/*
 * osan — LOCKED expected values, drafted from the engine's
 * output on 2026-11-30 (scripts/draftExpected.ts).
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
      "schedule-c.0.line.1": 148000,
      // Line 2 — Returns and allowances
      "schedule-c.0.line.2": 2400,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 145600,
      // Line 4 — Cost of goods sold (from line 42)
      "schedule-c.0.line.4": 59650,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 85950,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 85950,
      // Line 8 — Advertising
      "schedule-c.0.line.8": 2100,
      // Line 18 — Office expense
      "schedule-c.0.line.18": 640,
      // Line 9 — Car and truck expenses
      "schedule-c.0.line.9": 2300,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 14400,
      // Line 21 — Repairs and maintenance
      "schedule-c.0.line.21": 900,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 1100,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 480,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 1850,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 2700,
      // Line 17 — Legal and professional services
      "schedule-c.0.line.17": 1200,
      // Line 27b — Other expenses (from line 48)
      "schedule-c.0.line.27b": 2160,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 29830,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 56120,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 56120,
      // Line 35 — Inventory at beginning of year
      "schedule-c.1.line.35": 18400,
      // Line 36 — Purchases less cost of items withdrawn for personal use
      "schedule-c.1.line.36": 30600,
      // Line 37 — Cost of labor
      "schedule-c.1.line.37": 22000,
      // Line 38 — Materials and supplies
      "schedule-c.1.line.38": 6800,
      // Line 39 — Other costs
      "schedule-c.1.line.39": 3150,
      // Line 40 — Add lines 35 through 39
      "schedule-c.1.line.40": 80950,
      // Line 41 — Inventory at end of year
      "schedule-c.1.line.41": 21300,
      // Line 42 — Cost of goods sold. Subtract line 41 from line 40
      "schedule-c.1.line.42": 59650,
      // Line 44a — Of the total number of miles you drove your vehicle during 2025, miles used for
      "schedule-c.1.line.44a_business_miles": 3200,
      // Line 44c — Of the total number of miles you drove your vehicle during 2025, miles used for
      "schedule-c.1.line.44c_other_miles": 8400,
      // Part V — Other expenses: amount (row 1)
      "schedule-c.1.line.48_amount_1": 1800,
      // Part V — Other expenses: amount (row 2)
      "schedule-c.1.line.48_amount_2": 360,
      // Line 48 — Total other expenses
      "schedule-c.1.line.48": 2160,
    },
    renderedText: {
      // Line F (3), the other method's name (added by hand)
      "schedule-c.0.line.f_other_specify": "Hybrid",
    },
    renderedChecked: [
      // Lines F (3), I Yes, J Yes, 33a and 34 No (added by hand)
      "schedule-c.0.line.f_other",
      "schedule-c.0.line.i_yes",
      "schedule-c.0.line.j_yes",
      "schedule-c.1.line.33a_cost",
      "schedule-c.1.line.34_inventory_change_no",
    ],
    renderedBlank: [
      // Line 1's statutory-employee box, line 30 (no home office) and box 33c (added by hand)
      "schedule-c.0.line.1_statutory_employee",
      "schedule-c.0.line.30",
      "schedule-c.1.line.33c_other",
    ],
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 56120,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 56120,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 51827,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 51827,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 51827,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 6427,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 1503,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 7930,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 3965,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 56120,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 56120,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 3965,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 3965,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 7930,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 7930,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 52155,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 52155,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 52155,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 10431,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 10431,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 36405,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 36405,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 7281,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 7281,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 56120,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 56120,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 3965,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 52155,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 52155,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 7281,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 23031,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 29124,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 3257,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 3257,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 3257,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 7930,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 11187,
      // Line 37 — Amount you owe
      "form-1040.line.37": 11187,
    },
  },
};

export function osanExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
