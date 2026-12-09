/*
 * temaile — LOCKED expected values, drafted from the engine's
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
  "form-8865-schedule-o": {
    engineFields: {
      // Row 1 (Cash), column (c) — Fair market value on date of transfer
      "form-8865-schedule-o.0.part1.row_1_col_c": 75000,
      // Row 2 (Stock, notes receivable and payable, and other securities), column (c) — Fair marke
      "form-8865-schedule-o.0.part1.row_2_col_c": 140000,
      // Row 2 (Stock, notes receivable and payable, and other securities), column (d) — Cost or ot
      "form-8865-schedule-o.0.part1.row_2_col_d": 62000,
      // Row 3 (Stock, notes receivable and payable, and other securities), column (c) — Fair marke
      "form-8865-schedule-o.0.part1.row_3_col_c": 30000,
      // Row 3 (Stock, notes receivable and payable, and other securities), column (d) — Cost or ot
      "form-8865-schedule-o.0.part1.row_3_col_d": 30000,
      // Row 6 (Inventory), column (c) — Fair market value on date of transfer
      "form-8865-schedule-o.0.part1.row_6_col_c": 57500,
      // Row 6 (Inventory), column (d) — Cost or other basis
      "form-8865-schedule-o.0.part1.row_6_col_d": 61500,
      // Row 10 (Tangible property used in trade or business), column (c) — Fair market value on da
      "form-8865-schedule-o.0.part1.row_10_col_c": 180000,
      // Row 10 (Tangible property used in trade or business), column (d) — Cost or other basis
      "form-8865-schedule-o.0.part1.row_10_col_d": 95000,
      // Row 10 (Tangible property used in trade or business), column (g) — Gain recognized on tran
      "form-8865-schedule-o.0.part1.row_10_col_g": 40000,
      // Row 11 (Tangible property used in trade or business), column (c) — Fair market value on da
      "form-8865-schedule-o.0.part1.row_11_col_c": 12000,
      // Row 11 (Tangible property used in trade or business), column (d) — Cost or other basis
      "form-8865-schedule-o.0.part1.row_11_col_d": 15000,
      // Row 14 (Intangible property described in section 197(f)(9)), column (c) — Fair market valu
      "form-8865-schedule-o.0.part1.row_14_col_c": 60000,
      // Row 18 (Intangible property, other than intangible property described in section 197(f)(9)
      "form-8865-schedule-o.0.part1.row_18_col_c": 45000,
      // Row 18 (Intangible property, other than intangible property described in section 197(f)(9)
      "form-8865-schedule-o.0.part1.row_18_col_d": 8000,
      // Row 22 (Other property), column (c) — Fair market value on date of transfer
      "form-8865-schedule-o.0.part1.row_22_col_c": 12500,
      // Row 22 (Other property), column (d) — Cost or other basis
      "form-8865-schedule-o.0.part1.row_22_col_d": 12500,
      // Totals, column (c) — Fair market value on date of transfer
      "form-8865-schedule-o.0.part1.total_col_c": 612000,
      // Totals, column (d) — Cost or other basis
      "form-8865-schedule-o.0.part1.total_col_d": 284000,
      // Totals, column (g) — Gain recognized on transfer
      "form-8865-schedule-o.0.part1.total_col_g": 40000,
      // Row 1, column (e) — Gain recognized by partnership
      "form-8865-schedule-o.0.part2.row_1_col_e": 30000,
      // Row 1, column (f) — Depreciation recapture recognized by partnership
      "form-8865-schedule-o.0.part2.row_1_col_f": 20000,
      // Row 1, column (g) — Gain allocated to partner
      "form-8865-schedule-o.0.part2.row_1_col_g": 30000,
      // Row 1, column (h) — Depreciation recapture allocated to partner
      "form-8865-schedule-o.0.part2.row_1_col_h": 20000,
      // Row 2, column (e) — Gain recognized by partnership
      "form-8865-schedule-o.0.part2.row_2_col_e": 10000,
      // Row 2, column (f) — Depreciation recapture recognized by partnership
      "form-8865-schedule-o.0.part2.row_2_col_f": 5000,
      // Row 2, column (g) — Gain allocated to partner
      "form-8865-schedule-o.0.part2.row_2_col_g": 7000,
      // Row 2, column (h) — Depreciation recapture allocated to partner
      "form-8865-schedule-o.0.part2.row_2_col_h": 5000,
    },
    renderedChecked: [
      "form-8865-schedule-o.0.header.1a_section_721c_partnership_no",
      "form-8865-schedule-o.0.header.2_platform_contribution_no",
    ],
  },
  "form-8865": {
    engineFields: {
      // Line 13 — Number of foreign partners subject to section 864(c)(8)
      "form-8865.1.line.13_foreign_partners_864c8": 0,
    },
    // Item A: a Category 3 filer only (25% after a contribution of $612,000).
    renderedChecked: ["form-8865.0.line.a_category_3"],
  },
  "form-4797": {
    engineFields: {
      // Line 13 — Gain, if any, from line 31
      "form-4797.0.line.13_gain_from_line_31": 40000,
      // Line 17 — Combine lines 10 through 16
      "form-4797.0.line.17_ordinary_gain_loss_total": 40000,
      // Line 18b — Redetermine the gain or (loss) on line 17 excluding the loss, if any, on line 1
      "form-4797.0.line.18b_redetermined_ordinary_gain_loss": 40000,
      // Line 20 — Gross sales price — Property A (adjusted basis $95,000 + the $40,000 section 904(f)(3) gain)
      "form-4797.1.line.20_gross_sales_price_col_a": 135000,
      // Line 21 — Cost or other basis plus expense of sale — Property A
      "form-4797.1.line.21_cost_basis_plus_expense_col_a": 185000,
      // Line 22 — Depreciation (or depletion) allowed or allowable — Property A
      "form-4797.1.line.22_depreciation_allowed_col_a": 90000,
      // Line 23 — Adjusted basis. Subtract line 22 from line 21 — Property A
      "form-4797.1.line.23_adjusted_basis_col_a": 95000,
      // Line 24 — Total gain. Subtract line 23 from line 20 — Property A
      "form-4797.1.line.24_total_gain_col_a": 40000,
      // Line 25a — If section 1245 property: Depreciation allowed or allowable from line 22 — Prop
      "form-4797.1.line.25a_sec_1245_depreciation_col_a": 90000,
      // Line 25b — If section 1245 property: Enter the smaller of line 24 or 25a — Property A
      "form-4797.1.line.25b_sec_1245_smaller_amount_col_a": 40000,
      // Line 30 — Total gains for all properties. Add property columns A through D, line 24
      "form-4797.1.line.30_total_gains_all_properties": 40000,
      // Line 31 — Add property columns A through D, lines 25b, 26g, 27c, 28b, and 29b
      "form-4797.1.line.31_total_recapture_amounts": 40000,
      // Line 32 — Subtract line 31 from line 30: all of the gain is recapture
      "form-4797.1.line.32_gain_less_recapture": 0,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 4 — Other gains or (losses)
      "schedule-1.0.line.4": 40000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 40000,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 12 — Net investment income tax. Attach Form 8960
      "schedule-2.0.line.12_net_investment_income_tax": 304,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 304,
    },
  },
  "form-8960": {
    engineFields: {
      // Line 5a — Net gain or loss from disposition of property (see instructions)
      "form-8960.0.line.5a": 40000,
      // Line 5d — Combine lines 5a through 5c
      "form-8960.0.line.5d": 40000,
      // Line 8 — Total investment income. Combine lines 1, 2, 3, 4c, 5d, 6, and 7
      "form-8960.0.line.8": 40000,
      // Line 12 — Net investment income. Subtract Part II, line 11, from Part I, line 8. If zero o
      "form-8960.0.line.12": 40000,
      // Line 13 — Modified adjusted gross income (see instructions)
      "form-8960.0.line.13": 208000,
      // Line 14 — Threshold based on filing status (see instructions)
      "form-8960.0.line.14": 200000,
      // Line 15 — Subtract line 14 from line 13. If zero or less, enter -0-
      "form-8960.0.line.15": 8000,
      // Line 16 — Enter the smaller of line 12 or line 15
      "form-8960.0.line.16": 8000,
      // Line 17 — Net investment income tax for individuals. Multiply line 16 by 3.8% (0.038)
      "form-8960.0.line.17": 304,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 168000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 168000,
      // Line 8 — Additional income from Schedule 1, line 10 (the section 904(f)(3) gain)
      "form-1040.line.8": 40000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 208000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 208000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 208000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 192250,
      // Line 16 — Tax (see instructions): 29,387 + 40,000 × 24%
      "form-1040.line.16": 38987,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 38987,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 38987,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 304,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 39291,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 27900,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 27900,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 27900,
      // Line 37 — Amount you owe
      "form-1040.line.37": 11391,
    },
  },
};

export function temaileExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
