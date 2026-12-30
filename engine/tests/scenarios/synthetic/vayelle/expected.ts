/*
 * vayelle — LOCKED expected values, worked out by hand from the forms and
 * their 2025 instructions on 2026-12-23 (README.md, "Hand check"), before the
 * engine ran, then matched with its output.
 *
 * UNVERIFIED: no CPA return or filed-return check stands behind these values.
 *
 * Edit by hand. Change a value only after you verify it against the form
 * instructions or a filed return (scripts/compareFiled).
 */

import type { ExpectedResults } from "../../../types.js";

const EXPECTED: Record<string, Partial<ExpectedResults>> = {
  "form-8962": {
    engineFields: {
      // Line 1 — Tax family size
      "form-8962.0.line.1_tax_family_size": 4,
      // Line 2a — Modified AGI
      "form-8962.0.line.2a_modified_agi": 68000,
      // Line 2b — Enter the total of your dependents' modified AGI
      "form-8962.0.line.2b_dependents_modified_agi": 17240,
      // Line 3 — Household income. Add the amounts on lines 2a and 2b
      "form-8962.0.line.3_household_income": 85240,
      // Line 4 — Federal poverty line
      "form-8962.0.line.4_federal_poverty_line": 31200,
      // Line 5 — Household income as a percentage of federal poverty line (%)
      "form-8962.0.line.5_household_income_percent_fpl": 273,
      // Line 8a — Annual contribution amount. Multiply line 3 by line 7
      "form-8962.0.line.8a_annual_contribution_amount": 4194,
      // Line 8b — Monthly contribution amount. Divide line 8a by 12
      "form-8962.0.line.8b_monthly_contribution_amount": 350,
      // Line 11 — Annual totals: (a) enrollment premiums, (b) SLCSP premium, (c) contribution
      "form-8962.0.line.11_col_a": 13740,
      "form-8962.0.line.11_col_b": 15480,
      "form-8962.0.line.11_col_c": 4194,
      // (d) maximum premium assistance, (e) PTC allowed, (f) advance payment of PTC
      "form-8962.0.line.11_col_d": 11286,
      "form-8962.0.line.11_col_e": 11286,
      "form-8962.0.line.11_col_f": 13656,
      // Line 24 — Total premium tax credit
      "form-8962.0.line.24_total_ptc": 11286,
      // Line 25 — Advance payment of PTC
      "form-8962.0.line.25_advance_payment_ptc": 13656,
      // Line 27 — Excess advance payment of PTC
      "form-8962.0.line.27_excess_advance_ptc": 2370,
      // Line 28 — Repayment limitation
      "form-8962.0.line.28_repayment_limitation": 1950,
      // Line 29 — Excess advance PTC repayment
      "form-8962.0.line.29_excess_advance_ptc_repayment": 1950,
    },
    renderedText: {
      "form-8962.0.header.taxpayer_name": "Vayelle Ostermeck",
      "form-8962.0.line.7_applicable_figure": "0.0492",
    },
    renderedBlank: ["form-8962.0.line.26_net_ptc", "form-8962.0.line.12_col_a"],
    renderedChecked: [
      "form-8962.0.line.4_other_48_states_dc",
      "form-8962.0.line.9_allocate_or_alt_calc_no",
      "form-8962.0.line.10_use_annual_calc_yes",
    ],
  },
  "schedule-2": {
    engineFields: {
      // Line 1a — Excess advance premium tax credit repayment
      "schedule-2.0.line.1a_excess_aptc_repayment": 1950,
      // Line 1z — Add lines 1a through 1y
      "schedule-2.0.line.1z_total_lines_1a_through_1y": 1950,
      // Line 3 — Add lines 1z and 2
      "schedule-2.0.line.3_total_lines_1z_and_2": 1950,
    },
  },
  "schedule-8812": {
    engineFields: {
      // Line 1 — Amount from line 11a of Form 1040
      "schedule-8812.0.line.1_form_1040_line_11a": 68000,
      // Line 3 — Add lines 1 and 2d
      "schedule-8812.0.line.3_modified_agi": 68000,
      // Line 4 — Number of qualifying children under age 17
      "schedule-8812.0.line.4_qualifying_children_under_17": 1,
      // Line 5 — Multiply line 4 by $2,200
      "schedule-8812.0.line.5_qualifying_children_times_2200": 2200,
      // Line 6 — Number of other dependents
      "schedule-8812.0.line.6_other_dependents": 1,
      // Line 7 — Multiply line 6 by $500
      "schedule-8812.0.line.7_other_dependents_times_500": 500,
      // Line 8 — Add lines 5 and 7
      "schedule-8812.0.line.8_total_credit_before_limit": 2700,
      // Line 9 — Married filing jointly, $400,000
      "schedule-8812.0.line.9_filing_status_threshold": 400000,
      // Line 12 — Subtract line 11 from line 8
      "schedule-8812.0.line.12_credit_after_phaseout": 2700,
      // Line 13 — Credit Limit Worksheet A
      "schedule-8812.0.line.13_credit_limit_worksheet_a": 5856,
      // Line 14 — The smaller of line 12 or line 13
      "schedule-8812.0.line.14_child_tax_credit_and_other_dependents": 2700,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 68000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 68000,
      // Line 9 — Total income
      "form-1040.line.9": 68000,
      // Line 11a — Adjusted gross income
      "form-1040.line.11a": 68000,
      // Line 11b — Amount from line 11a
      "form-1040.line.11b": 68000,
      // Line 12e — Standard deduction
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Taxable income
      "form-1040.line.15": 36500,
      // Line 16 — Tax
      "form-1040.line.16": 3906,
      // Line 17 — Amount from Schedule 2, line 3
      "form-1040.line.17": 1950,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 5856,
      // Line 19 — Child tax credit or credit for other dependents from Schedule 8812
      "form-1040.line.19": 2700,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 2700,
      // Line 22 — Subtract line 21 from line 18
      "form-1040.line.22": 3156,
      // Line 24 — Total tax
      "form-1040.line.24": 3156,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 3200,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 3200,
      // Line 33 — Total payments
      "form-1040.line.33": 3200,
      // Line 34 — The amount you overpaid
      "form-1040.line.34": 44,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 44,
    },
  },
};

export function vayelleExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
