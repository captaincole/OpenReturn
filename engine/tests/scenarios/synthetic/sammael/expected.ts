/*
 * sammael — LOCKED expected values, drafted from the engine's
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
  "form-5471-schedule-g-1": {
    engineFields: {
      // Line 5b — Present value of the platform contributions in U.S. dollars
      "form-5471-schedule-g-1.0.line.5b_platform_contributions_present_value": 1100000,
      // Line 6b — Total deductions for the tax year for stock-based compensation granted during th
      "form-5471-schedule-g-1.0.line.6b_stock_comp_deductions_csa": 186400,
      // Line 7a — Total amount of intangible development costs for the CSA for the tax year
      "form-5471-schedule-g-1.0.line.7a_intangible_development_costs": 2625501,
      // Line 7b — Amount of intangible development costs allocable to the foreign corporation base
      "form-5471-schedule-g-1.0.line.7b_costs_allocable_foreign_corp": 988200,
      // MANUAL EDIT: line 6a, a verified zero: an individual filer claims no stock-based compensation deduction.
      "form-5471-schedule-g-1.0.line.6a_stock_comp_deductions_filer": 0,
    },
    renderedText: {
      // The header comes from the Form 5471 fact; line 4 is the share of the last period (40%).
      "form-5471-schedule-g-1.0.header.filer_name": "Sammael Corveth",
      "form-5471-schedule-g-1.0.header.foreign_corporation_name": "Brennock Vision Labs Limited",
      "form-5471-schedule-g-1.0.header.reference_id_number": "BRENNOCK2017",
      "form-5471-schedule-g-1.0.line.4_share_anticipated_benefits": "40",
    },
    renderedChecked: [
      // The first arrangement: lines 2 and 3 No, 5a Yes with two methods, 6c No.
      "form-5471-schedule-g-1.0.line.2_became_participant_no",
      "form-5471-schedule-g-1.0.line.3_csa_before_2009_no",
      "form-5471-schedule-g-1.0.line.5a_platform_contributions_yes",
      "form-5471-schedule-g-1.0.line.5c_income_method",
      "form-5471-schedule-g-1.0.line.5c_unspecified_method",
      "form-5471-schedule-g-1.0.line.6c_unidentified_stock_comp_no",
    ],
  },
  "form-5471": {
    engineFields: {
      // Schedule B, Part II, shareholder 1, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_c": 400000,
      // Schedule B, Part II, shareholder 1, stock class 1 — (d) Number of shares held at end of an
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_d": 400000,
      // Schedule B, Part II, shareholder 2, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part2.row2_shareholder_class1_col_c": 300000,
      // Schedule B, Part II, shareholder 2, stock class 1 — (d) Number of shares held at end of an
      "form-5471.1.sch_b_part2.row2_shareholder_class1_col_d": 300000,
      // Schedule B, Part II, shareholder 3, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part2.row3_shareholder_class1_col_c": 300000,
      // Schedule B, Part II, shareholder 3, stock class 1 — (d) Number of shares held at end of an
      "form-5471.1.sch_b_part2.row3_shareholder_class1_col_d": 300000,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 195000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 195000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 195000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 195000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 195000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 179250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 35867,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 35867,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 35867,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 35867,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 37000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 37000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 37000,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 1133,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 1133,
    },
  },
};

export function sammaelExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
