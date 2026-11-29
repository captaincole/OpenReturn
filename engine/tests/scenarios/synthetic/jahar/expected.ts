/*
 * jahar — LOCKED expected values, drafted from the engine's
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
  "form-8883": {
    engineFields: {
      // Line 5a — Stock price
      "form-8883.0.line.5a_stock_price": 6800000,
      // Line 5b — Acquisition costs/Selling costs
      "form-8883.0.line.5b_acquisition_selling_costs": 120000,
      // Line 5c — Target liabilities
      "form-8883.0.line.5c_target_liabilities": 1450000,
      // Line 5d — AGUB/ADSP
      "form-8883.0.line.5d_agub_adsp": 9330000,
      // Line 9 — Class I assets, aggregate fair market value (actual amount)
      "form-8883.1.line.9_class_i_col_a": 410000,
      // Line 9 — Class I assets, allocation of AGUB or ADSP
      "form-8883.1.line.9_class_i_col_b": 410000,
      // Line 9 — Class II assets, aggregate fair market value
      "form-8883.1.line.9_class_ii_col_a": 260000,
      // Line 9 — Class II assets, allocation of AGUB or ADSP
      "form-8883.1.line.9_class_ii_col_b": 260000,
      // Line 9 — Class III assets, aggregate fair market value
      "form-8883.1.line.9_class_iii_col_a": 1140000,
      // Line 9 — Class III assets, allocation of AGUB or ADSP
      "form-8883.1.line.9_class_iii_col_b": 1140000,
      // Line 9 — Class IV assets, aggregate fair market value
      "form-8883.1.line.9_class_iv_col_a": 1720000,
      // Line 9 — Class IV assets, allocation of AGUB or ADSP
      "form-8883.1.line.9_class_iv_col_b": 1720000,
      // Line 9 — Class V assets, aggregate fair market value
      "form-8883.1.line.9_class_v_col_a": 3950000,
      // Line 9 — Class V assets, allocation of AGUB or ADSP
      "form-8883.1.line.9_class_v_col_b": 3950000,
      // Line 9 — Class VI and VII assets, aggregate fair market value
      "form-8883.1.line.9_class_vi_vii_col_a": 1850000,
      // Line 9 — Class VI and VII assets, allocation of AGUB or ADSP
      "form-8883.1.line.9_class_vi_vii_col_b": 1850000,
      // Line 9 — Total, aggregate fair market value
      "form-8883.1.line.9_total_col_a": 9330000,
      // Line 9 — Total, allocation of AGUB or ADSP
      "form-8883.1.line.9_total_col_b": 9330000,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 190000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 190000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 190000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 190000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 190000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 174250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 34667,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 34667,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 34667,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 34667,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 36000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 36000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 36000,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 1333,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 1333,
    },
  },
};

export function jaharExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
