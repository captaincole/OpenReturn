/*
 * falendre — LOCKED expected values, drafted from the engine's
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
  "schedule-a": {
    engineFields: {
      // Line 2 — Enter amount from Form 1040 or 1040-SR, line 11b
      "schedule-a.0.line.2_agi_from_1040": 168000,
      // Line 3 — Multiply line 2 by 7.5% (0.075)
      "schedule-a.0.line.3_agi_multiplied": 12600,
      // Line 5a — State and local income taxes or general sales taxes
      "schedule-a.0.line.5a_state_local_income_or_sales_tax": 2650,
      // Line 5b — State and local real estate taxes (see instructions)
      "schedule-a.0.line.5b_real_estate_taxes": 7900,
      // Line 5d — Add lines 5a through 5c
      "schedule-a.0.line.5d_total_state_local_taxes": 10550,
      // Line 5e — Enter the smaller of line 5d or $40,000 ($20,000 if married filing separately)
      "schedule-a.0.line.5e_salt_cap": 10550,
      // Line 7 — Add lines 5e and 6
      "schedule-a.0.line.7_total_taxes": 10550,
      // Line 8a — Home mortgage interest and points reported to you on Form 1098
      "schedule-a.0.line.8a_mortgage_interest_form1098": 4017,
      // Line 8b — Home mortgage interest not reported to you on Form 1098
      "schedule-a.0.line.8b_mortgage_interest_not_form1098": 15107,
      // Line 8e — Add lines 8a through 8c
      "schedule-a.0.line.8e_total_mortgage_interest_points": 19124,
      // Line 10 — Add lines 8e and 9
      "schedule-a.0.line.10_total_interest": 19124,
      // Line 11 — Gifts by cash or check
      "schedule-a.0.line.11_gifts_cash_check": 2400,
      // Line 12 — Other than by cash or check
      "schedule-a.0.line.12_gifts_other_than_cash": 450,
      // Line 14 — Add lines 11 through 13
      "schedule-a.0.line.14_total_gifts": 2850,
      // Line 17 — Total Itemized Deductions. Add the amounts in the far right column for lines 4 t
      "schedule-a.0.line.17_total_itemized_deductions": 32524,
    },
    renderedText: {
      "schedule-a.0.line.8b_seller_name_address":
        "Oren Thackeray, 400-00-5512, 88 Pecan Hollow Lane, Wimberley, TX 78676",
    },
    renderedChecked: ["schedule-a.0.line.8_home_mortgage_partial_use_checkbox"],
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 168000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 168000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 168000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 168000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 168000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 32524,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 32524,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 135476,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 25361,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 25361,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 25361,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 25361,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 27500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 27500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 27500,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 2139,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 2139,
    },
  },
};

export function falendreExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
