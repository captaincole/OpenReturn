/*
 * nesune — LOCKED expected values, drafted from the engine's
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

const field = (id: string) => `form-8838-p.${id}`;

const EXPECTED: Record<string, Partial<ExpectedResults>> = {
  /*
   * The first copy: the patent, under the gain deferral method. The second
   * copy (the lab equipment, line 1b) is checked by the golden PDF and by
   * tests/unit/federal/8838-p/form.test.ts.
   */
  "form-8838-p": {
    renderedText: {
      [field("0.header.identifying_number")]: "400-00-8838",
      [field("0.header.consenting_taxpayer_names")]: "Nesune Valdane & Teodor Valdane",
      [field("0.header.spouse_ssn")]: "400008839",
      [field("0.header.street_address")]: "2210 Cedar Hollow Lane Apt 3B",
      [field("0.header.city_state_zip")]: "Bellevue, WA 98004",
      // Line 1a: the tax year that includes March 14, 2025, then 96 months after its close.
      [field("0.line.1a_deferral_tax_year_end_month")]: "12",
      [field("0.line.1a_deferral_tax_year_end_day")]: "31",
      [field("0.line.1a_deferral_tax_year_end_year")]: "2025",
      [field("0.line.1a_deferral_assess_by_month")]: "12",
      [field("0.line.1a_deferral_assess_by_day")]: "31",
      [field("0.line.1a_deferral_assess_by_year")]: "2033",
      // Line 1a: the partnership year ending June 30, 2025 ends within 2025; 72 months after its close.
      [field("0.line.1a_allocation_year_end_month")]: "12",
      [field("0.line.1a_allocation_year_end_day")]: "31",
      [field("0.line.1a_allocation_year_end_year")]: "2025",
      [field("0.line.1a_allocation_assess_by_month")]: "12",
      [field("0.line.1a_allocation_assess_by_day")]: "31",
      [field("0.line.1a_allocation_assess_by_year")]: "2031",
      [field("0.line.5a_date_of_contribution")]: "03/14/2025",
      [field("0.line.5b_property_description_line_1")]:
        "U.S. patent for a thin-film optical coating process, issued 2019",
      [field("0.line.5b_property_description_line_2")]: "(gain deferral method applied)",
      [field("0.line.5c_partnership_name_and_id")]: "Corvane Photonics Partners LP, 00-0008838",
    },
    // Line 1b: the patent recognizes no gain.
    renderedBlank: [
      field("0.line.1b_year_end_month"),
      field("0.line.1b_year_end_day"),
      field("0.line.1b_year_end_year"),
      field("0.line.1b_assess_by_month"),
      field("0.line.1b_assess_by_day"),
      field("0.line.1b_assess_by_year"),
    ],
  },
  "form-4797": {
    engineFields: {
      // Line 6 — Gain, if any, from line 32, from other than casualty or theft
      "form-4797.0.line.6_gain_from_line_32": 8000,
      // Line 7 — Combine lines 2 through 6. Enter the gain or (loss) here and on the appropriate l
      "form-4797.0.line.7_net_section_1231_gain_loss": 8000,
      // Line 13 — Gain, if any, from line 31
      "form-4797.0.line.13_gain_from_line_31": 28000,
      // Line 17 — Combine lines 10 through 16
      "form-4797.0.line.17_ordinary_gain_loss_total": 28000,
      // Line 18b — Redetermine the gain or (loss) on line 17 excluding the loss, if any, on line 1
      "form-4797.0.line.18b_redetermined_ordinary_gain_loss": 28000,
      // Line 20 — Gross sales price — Property A
      "form-4797.1.line.20_gross_sales_price_col_a": 48000,
      // Line 21 — Cost or other basis plus expense of sale — Property A
      "form-4797.1.line.21_cost_basis_plus_expense_col_a": 40000,
      // Line 22 — Depreciation (or depletion) allowed or allowable — Property A
      "form-4797.1.line.22_depreciation_allowed_col_a": 28000,
      // Line 23 — Adjusted basis. Subtract line 22 from line 21 — Property A
      "form-4797.1.line.23_adjusted_basis_col_a": 12000,
      // Line 24 — Total gain. Subtract line 23 from line 20 — Property A
      "form-4797.1.line.24_total_gain_col_a": 36000,
      // Line 25a — If section 1245 property: Depreciation allowed or allowable from line 22 — Prop
      "form-4797.1.line.25a_sec_1245_depreciation_col_a": 28000,
      // Line 25b — If section 1245 property: Enter the smaller of line 24 or 25a — Property A
      "form-4797.1.line.25b_sec_1245_smaller_amount_col_a": 28000,
      // Line 30 — Total gains for all properties. Add property columns A through D, line 24
      "form-4797.1.line.30_total_gains_all_properties": 36000,
      // Line 31 — Add property columns A through D, lines 25b, 26g, 27c, 28b, and 29b
      "form-4797.1.line.31_total_recapture_amounts": 28000,
      // Line 32 — Subtract line 31 from line 30
      "form-4797.1.line.32_gain_less_recapture": 8000,
    },
  },
  "schedule-d": {
    engineFields: {
      // Line 11 — Gain from Form 4797, Part I; long-term gain from Forms 2439 and 6252; and long-t
      "schedule-d.0.line.11_long_term_gain_other_forms": 8000,
      // Line 15 — Net long-term capital gain or (loss). Combine lines 8a through 14 in column (h)
      "schedule-d.0.line.15_net_long_term_gain_loss": 8000,
      // Line 16 — Combine lines 7 and 15 and enter the result
      "schedule-d.1.line.16_combined_gain_loss": 8000,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 4 — Other gains or (losses)
      "schedule-1.0.line.4": 28000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 28000,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 192000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 192000,
      // Line 7a — Capital gain or (loss). Attach Schedule D if required
      "form-1040.line.7a": 8000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 28000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 228000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 228000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 228000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 196500,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 32498,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 32498,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 32498,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 32498,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 25800,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 25800,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 25800,
      // Line 37 — Amount you owe
      "form-1040.line.37": 6698,
    },
  },
};

export function nesuneExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
