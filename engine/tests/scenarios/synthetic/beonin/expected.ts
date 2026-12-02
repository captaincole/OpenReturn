/*
 * beonin — LOCKED expected values, drafted from the engine's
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
  "form-8283": {
    engineFields: {
      // Line 1, Row A — (g) Donor's cost or adjusted basis
      "form-8283.0.line.1_row_a_col_g_cost_basis": 27900,
      // Line 1, Row A — (h) Fair market value
      "form-8283.0.line.1_row_a_col_h_fair_market_value": 3100,
      // Line 1, Row B — (g) Donor's cost or adjusted basis
      "form-8283.0.line.1_row_b_col_g_cost_basis": 3200,
      // Line 1, Row B — (h) Fair market value
      "form-8283.0.line.1_row_b_col_h_fair_market_value": 900,
      // Line 1, Row C — (h) Fair market value
      "form-8283.0.line.1_row_c_col_h_fair_market_value": 12400,
      // Line 1, Row D — (g) Donor's cost or adjusted basis
      "form-8283.0.line.1_row_d_col_g_cost_basis": 3500,
      // Line 1, Row D — (h) Fair market value
      "form-8283.0.line.1_row_d_col_h_fair_market_value": 1800,
      // Line 3, Row A — (c) Appraised fair market value
      "form-8283.0.line.3_row_a_col_c_appraised_value": 22000,
      // Line 3, Row B — (c) Appraised fair market value
      "form-8283.0.line.3_row_b_col_c_appraised_value": 9500,
      // Line 3, Row C — (c) Appraised fair market value
      "form-8283.0.line.3_row_c_col_c_appraised_value": 400,
      // Line 3, Row A — (f) Donor's cost or adjusted basis
      "form-8283.0.line.3_row_a_col_f_cost_basis": 36000,
      // Line 3, Row B — (f) Donor's cost or adjusted basis
      "form-8283.0.line.3_row_b_col_f_cost_basis": 11000,
      // Line 3, Row B — (g) For bargain sales, enter amount received
      "form-8283.0.line.3_row_b_col_g_bargain_sale_amount": 1500,
      // Line 3, Row C — (f) Donor's cost or adjusted basis
      "form-8283.0.line.3_row_c_col_f_cost_basis": 150,
      // Line 4b(1) — Total amount claimed as a deduction for the property listed in Section B, Par
      "form-8283.1.line.4b_1_deduction_this_tax_year": 22000,
      // Line 4b(2) — Total amount claimed as a deduction for the property listed in Section B, Par
      "form-8283.1.line.4b_2_deduction_prior_tax_years": 22000,
    },
    renderedText: {
      // Section A: the car with Form 1098-C attached prints no VIN; the stock prints (e) only.
      "form-8283.0.line.1_row_a_col_e_date_acquired": "09/2014",
      "form-8283.0.line.1_row_b_col_e_date_acquired": "Various",
      "form-8283.0.line.1_row_c_col_e_date_acquired": "02/2019",
      // Section B line 3: the condition from the appraisal and the dates acquired.
      "form-8283.0.line.3_row_a_col_b_physical_condition":
        "Very good; minor craquelure, original frame",
      "form-8283.0.line.3_row_a_col_d_date_acquired": "05/2009",
      "form-8283.0.line.3_row_c_col_e_how_acquired": "Gift",
      // Part II: the fractional interest is row A; Beonin keeps it three months a year.
      "form-8283.1.line.4a_partial_interest_property_letter": "A",
      "form-8283.1.line.4d_tangible_property_location":
        "1902 Barton Hills Drive, Austin, TX 78704, three months of each year",
      "form-8283.1.line.4e_person_with_possession": "Beonin Talvaren (donor),",
      "form-8283.1.line.4e_person_with_possession_continued": "three months of each year",
      // Part III: the lithograph, appraised at $400.
      "form-8283.1.part3.items_appraised_500_or_less": "Property C",
      // Part IV and Part V, from the appraisal and the museum's signed acknowledgment.
      "form-8283.1.part4.appraiser_name": "Ilyena Marwood",
      "form-8283.1.part4.appraiser_identifying_number": "00-0006283",
      "form-8283.1.part5.date_property_received": "10/14/2025",
      "form-8283.1.part5.donee_name": "Varrow Museum of Art",
      "form-8283.1.part5.donee_ein": "00-0001283",
      "form-8283.1.part5.donee_authorized_signer_title": "Registrar",
    },
    renderedBlank: [
      "form-8283.0.line.1_row_a_col_b_vehicle_identification_number",
      "form-8283.0.line.1_row_c_col_g_cost_basis",
      "form-8283.0.header.original_entity_name",
      "form-8283.0.line.3_row_a_col_i_deduction_claimed",
      "form-8283.1.line.4c_prior_year_donee_name",
    ],
    renderedChecked: [
      "form-8283.0.line.1_row_a_col_b_vehicle",
      "form-8283.0.line.2a_art_20000_or_more",
      "form-8283.1.line.5a_restriction_on_donee_use_yes",
      "form-8283.1.line.5b_rights_given_to_others_no",
      "form-8283.1.line.5c_restriction_particular_use_no",
      "form-8283.1.part5.unrelated_use_no",
    ],
  },
  "schedule-a": {
    engineFields: {
      // Line 2 — Enter amount from Form 1040 or 1040-SR, line 11b
      "schedule-a.0.line.2_agi_from_1040": 186000,
      // Line 3 — Multiply line 2 by 7.5% (0.075)
      "schedule-a.0.line.3_agi_multiplied": 13950,
      // Line 5b — State and local real estate taxes (see instructions)
      "schedule-a.0.line.5b_real_estate_taxes": 9200,
      // Line 5d — Add lines 5a through 5c
      "schedule-a.0.line.5d_total_state_local_taxes": 9200,
      // Line 5e — Enter the smaller of line 5d or $40,000 ($20,000 if married filing separately)
      "schedule-a.0.line.5e_salt_cap": 9200,
      // Line 7 — Add lines 5e and 6
      "schedule-a.0.line.7_total_taxes": 9200,
      // Line 11 — Gifts by cash or check
      "schedule-a.0.line.11_gifts_cash_check": 2500,
      // Line 12 — Other than by cash or check
      "schedule-a.0.line.12_gifts_other_than_cash": 48600,
      // Line 14 — Add lines 11 through 13
      "schedule-a.0.line.14_total_gifts": 51100,
      // Line 17 — Total Itemized Deductions. Add the amounts in the far right column for lines 4 t
      "schedule-a.0.line.17_total_itemized_deductions": 60300,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 186000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 186000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 186000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 186000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 186000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 60300,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 60300,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 125700,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 23015,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 23015,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 23015,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 23015,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 31500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 31500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 31500,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 8485,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 8485,
    },
  },
};

export function beoninExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
