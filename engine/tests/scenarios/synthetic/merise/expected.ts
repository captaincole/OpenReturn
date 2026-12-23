/*
 * merise — expected values worked out by hand from the forms and their
 * instructions on 2026-12-22, before the engine ran (README.md, "Hand check").
 *
 * UNVERIFIED: no CPA return or filed-return check stands behind these values.
 *
 * Edit by hand. Change a value only after you verify it against the form
 * instructions or a filed return (scripts/compareFiled).
 */

import type { ExpectedResults } from "../../../types.js";

const EXPECTED: Record<string, Partial<ExpectedResults>> = {
  "form-8949": {
    engineFields: {
      // Row 1 — 100 shares, (d) proceeds, (e) the basis box 1e prints, (g), (h)
      "form-8949.0.part1.row1_proceeds": 8700,
      "form-8949.0.part1.row1_cost_basis": 0,
      "form-8949.0.part1.row1_adjustment_amount": -8000,
      "form-8949.0.part1.row1_gain_loss": 700,
      // Row 2 — 120 shares
      "form-8949.0.part1.row2_proceeds": 12300,
      "form-8949.0.part1.row2_cost_basis": 0,
      "form-8949.0.part1.row2_adjustment_amount": -12000,
      "form-8949.0.part1.row2_gain_loss": 300,
      // Line 2 — Totals of columns (d), (e), (g) and (h)
      "form-8949.0.part1.totals_proceeds": 21000,
      "form-8949.0.part1.totals_cost_basis": 0,
      "form-8949.0.part1.totals_adjustment_amount": -20000,
      "form-8949.0.part1.totals_gain_loss": 1000,
    },
    renderedText: {
      "form-8949.0.part1.row1_adjustment_code": "B",
      "form-8949.0.part1.row2_adjustment_code": "B",
    },
  },
  "schedule-d": {
    engineFields: {
      // Line 1b — Totals for Form(s) 8949 with box A checked, columns (d), (e), (g), (h)
      "schedule-d.0.line.1b_proceeds": 21000,
      "schedule-d.0.line.1b_cost": 0,
      "schedule-d.0.line.1b_adjustments": -20000,
      "schedule-d.0.line.1b_gain_loss": 1000,
      // Line 7 — Net short-term capital gain or (loss)
      "schedule-d.0.line.7_net_short_term_gain_loss": 1000,
      // Line 16 — Combine lines 7 and 15
      "schedule-d.1.line.16_combined_gain_loss": 1000,
    },
  },
  "form-8959": {
    engineFields: {
      // Line 1 — Medicare wages and tips from Form W-2, box 5
      "form-8959.0.line.1_medicare_wages_tips": 262000,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 262000,
      // Line 5 — Threshold for the filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 6 — Subtract line 5 from line 4
      "form-8959.0.line.6_excess_medicare_wages": 62000,
      // Line 7 — Line 6 times 0.9%
      "form-8959.0.line.7_additional_medicare_tax_wages": 558,
      // Line 18 — Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 558,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 4357,
      // Line 20 — Amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 262000,
      // Line 21 — Line 20 times 1.45%
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 3799,
      // Line 22 — Subtract line 21 from line 19
      "form-8959.0.line.22_additional_medicare_tax_withholding_wages": 558,
      // Line 24 — Total Additional Medicare Tax withholding
      "form-8959.0.line.24_total_additional_medicare_tax_withholding": 558,
    },
  },
  "form-8960": {
    engineFields: {
      // Line 5a — Net gain or loss from disposition of property
      "form-8960.0.line.5a": 1000,
      // Line 5d — Combine lines 5a through 5c
      "form-8960.0.line.5d": 1000,
      // Line 8 — Total investment income
      "form-8960.0.line.8": 1000,
      // Line 12 — Net investment income
      "form-8960.0.line.12": 1000,
      // Line 13 — Modified adjusted gross income
      "form-8960.0.line.13": 263000,
      // Line 14 — Threshold for the filing status
      "form-8960.0.line.14": 200000,
      // Line 15 — Subtract line 14 from line 13
      "form-8960.0.line.15": 63000,
      // Line 16 — Smaller of line 12 or line 15
      "form-8960.0.line.16": 1000,
      // Line 17 — Line 16 times 3.8%
      "form-8960.0.line.17": 38,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 558,
      // Line 12 — Net investment income tax. Attach Form 8960
      "schedule-2.0.line.12_net_investment_income_tax": 38,
      // Line 21 — Total other taxes
      "schedule-2.1.line.21_total_other_taxes": 596,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1; the RSU income is in it
      "form-1040.line.1a": 262000,
      "form-1040.line.1z": 262000,
      // Line 7a — Capital gain or (loss)
      "form-1040.line.7a": 1000,
      // Line 9 — Total income
      "form-1040.line.9": 263000,
      // Line 11a — Adjusted gross income
      "form-1040.line.11a": 263000,
      "form-1040.line.11b": 263000,
      // Line 12e — Standard deduction, single
      "form-1040.line.12e": 15750,
      "form-1040.line.14": 15750,
      // Line 15 — Taxable income
      "form-1040.line.15": 247250,
      // Line 16 — Tax Computation Worksheet, Section A: 247,250 x 32% - 22,937
      "form-1040.line.16": 56183,
      "form-1040.line.18": 56183,
      "form-1040.line.22": 56183,
      // Line 23 — Other taxes from Schedule 2, line 21
      "form-1040.line.23": 596,
      // Line 24 — Total tax
      "form-1040.line.24": 56779,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 55000,
      // Line 25c — Other forms: Form 8959 line 24
      "form-1040.line.25c": 558,
      "form-1040.line.25d": 55558,
      // Line 33 — Total payments
      "form-1040.line.33": 55558,
      // Line 37 — Amount you owe
      "form-1040.line.37": 1221,
    },
  },
};

export function meriseExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
