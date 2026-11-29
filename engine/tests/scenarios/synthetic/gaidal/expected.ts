/*
 * gaidal — LOCKED expected values, drafted from the engine's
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
  "form-8825": {
    engineFields: {
      // Line 1, property A — Fair rental days
      "form-8825.0.line.1_property_a_fair_rental_days_col_d": 365,
      // Line 1, property B — Fair rental days
      "form-8825.0.line.1_property_b_fair_rental_days_col_d": 365,
      // Line 1, property C — Fair rental days
      "form-8825.0.line.1_property_c_fair_rental_days_col_d": 182,
      // Line 1, property C — Personal-use days
      "form-8825.0.line.1_property_c_personal_use_days_col_e": 12,
      // Line 1, property D — Fair rental days
      "form-8825.0.line.1_property_d_fair_rental_days_col_d": 365,
      // Line 2a — Gross rents (property A)
      "form-8825.0.line.2a_gross_rents_col_a": 24000,
      // Line 2a — Gross rents (property B)
      "form-8825.0.line.2a_gross_rents_col_b": 61200,
      // Line 2a — Gross rents (property C)
      "form-8825.0.line.2a_gross_rents_col_c": 31850,
      // Line 2a — Gross rents (property D)
      "form-8825.0.line.2a_gross_rents_col_d": 78000,
      // Line 2b — Other income related to rental real estate activity (property A)
      "form-8825.0.line.2b_other_income_col_a": 150,
      // Line 2b — Other income related to rental real estate activity (property B)
      "form-8825.0.line.2b_other_income_col_b": 1840,
      // Line 2b — Other income related to rental real estate activity (property C)
      "form-8825.0.line.2b_other_income_col_c": 600,
      // Line 2b — Other income related to rental real estate activity (property D)
      "form-8825.0.line.2b_other_income_col_d": 6200,
      // Line 2c — Total rental real estate income for each property. Add lines 2a and 2b (property
      "form-8825.0.line.2c_total_rental_income_col_a": 24150,
      // Line 2c — Total rental real estate income for each property. Add lines 2a and 2b (property
      "form-8825.0.line.2c_total_rental_income_col_b": 63040,
      // Line 2c — Total rental real estate income for each property. Add lines 2a and 2b (property
      "form-8825.0.line.2c_total_rental_income_col_c": 32450,
      // Line 2c — Total rental real estate income for each property. Add lines 2a and 2b (property
      "form-8825.0.line.2c_total_rental_income_col_d": 84200,
      // Line 3 — Advertising (property A)
      "form-8825.0.line.3_advertising_col_a": 120,
      // Line 3 — Advertising (property B)
      "form-8825.0.line.3_advertising_col_b": 450,
      // Line 3 — Advertising (property C)
      "form-8825.0.line.3_advertising_col_c": 1325,
      // Line 3 — Advertising (property D)
      "form-8825.0.line.3_advertising_col_d": 300,
      // Line 4 — Auto and travel (property A)
      "form-8825.0.line.4_auto_and_travel_col_a": 310,
      // Line 4 — Auto and travel (property B)
      "form-8825.0.line.4_auto_and_travel_col_b": 720,
      // Line 4 — Auto and travel (property C)
      "form-8825.0.line.4_auto_and_travel_col_c": 410,
      // Line 4 — Auto and travel (property D)
      "form-8825.0.line.4_auto_and_travel_col_d": 560,
      // Line 5 — Cleaning and maintenance (property A)
      "form-8825.0.line.5_cleaning_maintenance_col_a": 640,
      // Line 5 — Cleaning and maintenance (property B)
      "form-8825.0.line.5_cleaning_maintenance_col_b": 3100,
      // Line 5 — Cleaning and maintenance (property C)
      "form-8825.0.line.5_cleaning_maintenance_col_c": 4380,
      // Line 5 — Cleaning and maintenance (property D)
      "form-8825.0.line.5_cleaning_maintenance_col_d": 5200,
      // Line 6 — Commissions (property A)
      "form-8825.0.line.6_commissions_col_a": 960,
      // Line 6 — Commissions (property B)
      "form-8825.0.line.6_commissions_col_b": 2400,
      // Line 6 — Commissions (property C)
      "form-8825.0.line.6_commissions_col_c": 3185,
      // Line 6 — Commissions (property D)
      "form-8825.0.line.6_commissions_col_d": 3900,
      // Line 7 — Insurance (property A)
      "form-8825.0.line.7_insurance_col_a": 1180,
      // Line 7 — Insurance (property B)
      "form-8825.0.line.7_insurance_col_b": 3650,
      // Line 7 — Insurance (property C)
      "form-8825.0.line.7_insurance_col_c": 2210,
      // Line 7 — Insurance (property D)
      "form-8825.0.line.7_insurance_col_d": 6100,
      // Line 8 — Interest (property A)
      "form-8825.0.line.8_interest_col_a": 6421,
      // Line 8 — Interest (property B)
      "form-8825.0.line.8_interest_col_b": 14980,
      // Line 8 — Interest (property C)
      "form-8825.0.line.8_interest_col_c": 8120,
      // Line 8 — Interest (property D)
      "form-8825.0.line.8_interest_col_d": 21450,
      // Line 9 — Legal and other professional fees (property A)
      "form-8825.0.line.9_legal_professional_fees_col_a": 350,
      // Line 9 — Legal and other professional fees (property B)
      "form-8825.0.line.9_legal_professional_fees_col_b": 900,
      // Line 9 — Legal and other professional fees (property C)
      "form-8825.0.line.9_legal_professional_fees_col_c": 275,
      // Line 9 — Legal and other professional fees (property D)
      "form-8825.0.line.9_legal_professional_fees_col_d": 2750,
      // Line 10 — Real estate taxes (property A)
      "form-8825.0.line.10_real_estate_taxes_col_a": 4870,
      // Line 10 — Real estate taxes (property B)
      "form-8825.0.line.10_real_estate_taxes_col_b": 11320,
      // Line 10 — Real estate taxes (property C)
      "form-8825.0.line.10_real_estate_taxes_col_c": 5340,
      // Line 10 — Real estate taxes (property D)
      "form-8825.0.line.10_real_estate_taxes_col_d": 18900,
      // Line 11 — Repairs (property A)
      "form-8825.0.line.11_repairs_col_a": 1215,
      // Line 11 — Repairs (property B)
      "form-8825.0.line.11_repairs_col_b": 4876,
      // Line 11 — Repairs (property C)
      "form-8825.0.line.11_repairs_col_c": 1960,
      // Line 11 — Repairs (property D)
      "form-8825.0.line.11_repairs_col_d": 3480,
      // Line 12 — Utilities (property A)
      "form-8825.0.line.12_utilities_col_a": 480,
      // Line 12 — Utilities (property B)
      "form-8825.0.line.12_utilities_col_b": 5260,
      // Line 12 — Utilities (property C)
      "form-8825.0.line.12_utilities_col_c": 3415,
      // Line 12 — Utilities (property D)
      "form-8825.0.line.12_utilities_col_d": 2900,
      // Line 13 — Wages and salaries (property B)
      "form-8825.0.line.13_wages_and_salaries_col_b": 7800,
      // Line 13 — Wages and salaries (property C)
      "form-8825.0.line.13_wages_and_salaries_col_c": 2600,
      // Line 13 — Wages and salaries (property D)
      "form-8825.0.line.13_wages_and_salaries_col_d": 4200,
      // Line 14 — Depreciation (property A)
      "form-8825.0.line.14_depreciation_col_a": 7273,
      // Line 14 — Depreciation (property B)
      "form-8825.0.line.14_depreciation_col_b": 15490,
      // Line 14 — Depreciation (property C)
      "form-8825.0.line.14_depreciation_col_c": 9850,
      // Line 14 — Depreciation (property D)
      "form-8825.0.line.14_depreciation_col_d": 19230,
      // Line 17 — Other deductions (attach Schedule A (Form 8825)) (property A)
      "form-8825.0.line.17_other_deductions_col_a": 210,
      // Line 17 — Other deductions (attach Schedule A (Form 8825)) (property B)
      "form-8825.0.line.17_other_deductions_col_b": 615,
      // Line 17 — Other deductions (attach Schedule A (Form 8825)) (property C)
      "form-8825.0.line.17_other_deductions_col_c": 1120,
      // Line 17 — Other deductions (attach Schedule A (Form 8825)) (property D)
      "form-8825.0.line.17_other_deductions_col_d": 860,
      // Line 18 — Total rental real estate expenses for each property. Add lines 3 through 17 (pro
      "form-8825.0.line.18_total_rental_expenses_col_a": 24029,
      // Line 18 — Total rental real estate expenses for each property. Add lines 3 through 17 (pro
      "form-8825.0.line.18_total_rental_expenses_col_b": 71561,
      // Line 18 — Total rental real estate expenses for each property. Add lines 3 through 17 (pro
      "form-8825.0.line.18_total_rental_expenses_col_c": 44190,
      // Line 18 — Total rental real estate expenses for each property. Add lines 3 through 17 (pro
      "form-8825.0.line.18_total_rental_expenses_col_d": 89830,
      // Line 19 — Income or (loss) from each rental real estate property. Subtract line 18 from li
      "form-8825.0.line.19_income_loss_col_a": 121,
      // Line 19 — Income or (loss) from each rental real estate property. Subtract line 18 from li
      "form-8825.0.line.19_income_loss_col_b": -8521,
      // Line 19 — Income or (loss) from each rental real estate property. Subtract line 18 from li
      "form-8825.0.line.19_income_loss_col_c": -11740,
      // Line 19 — Income or (loss) from each rental real estate property. Subtract line 18 from li
      "form-8825.0.line.19_income_loss_col_d": -5630,
      // Line 20a — Total rental real estate income. Add total rental real estate income from line
      "form-8825.0.line.20a_total_rental_income": 278085,
      // Line 20b — Total rental real estate expenses. Add total rental real estate expenses from l
      "form-8825.0.line.20b_total_rental_expenses": 324101,
      // Line 21 — Net gain (loss) from Form 4797, Part II, line 17, from the disposition of proper
      "form-8825.0.line.21_net_gain_loss_form_4797": 12450,
      // Line 22a — Net income (loss) from rental real estate activities from partnerships, estates
      "form-8825.0.line.22a_net_income_from_partnerships_estates_trusts": 4980,
      // Line 23 — Net rental real estate income (loss). Combine lines 20a through 22a
      "form-8825.0.line.23_net_rental_income_loss": -28586,
      // Line 1, property A — Fair rental days
      "form-8825.1.line.1_property_a_fair_rental_days_col_d": 365,
      // Line 1, property B — Fair rental days
      "form-8825.1.line.1_property_b_fair_rental_days_col_d": 365,
      // Line 1, property C — Fair rental days
      "form-8825.1.line.1_property_c_fair_rental_days_col_d": 365,
      // Line 1, property D — Fair rental days
      "form-8825.1.line.1_property_d_fair_rental_days_col_d": 151,
      // Line 2a — Gross rents (column A)
      "form-8825.1.line.2a_gross_rents_col_a": 4800,
      // Line 2a — Gross rents (column B)
      "form-8825.1.line.2a_gross_rents_col_b": 36000,
      // Line 2a — Gross rents (column C)
      "form-8825.1.line.2a_gross_rents_col_c": 22800,
      // Line 2a — Gross rents (column D)
      "form-8825.1.line.2a_gross_rents_col_d": 9450,
      // Line 2b — Other income related to rental real estate activity (column C)
      "form-8825.1.line.2b_other_income_col_c": 975,
      // Line 2b — Other income related to rental real estate activity (column D)
      "form-8825.1.line.2b_other_income_col_d": 220,
      // Line 2c — Total rental real estate income for each property. Add lines 2a and 2b (column A
      "form-8825.1.line.2c_total_rental_income_col_a": 4800,
      // Line 2c — Total rental real estate income for each property. Add lines 2a and 2b (column B
      "form-8825.1.line.2c_total_rental_income_col_b": 36000,
      // Line 2c — Total rental real estate income for each property. Add lines 2a and 2b (column C
      "form-8825.1.line.2c_total_rental_income_col_c": 23775,
      // Line 2c — Total rental real estate income for each property. Add lines 2a and 2b (column D
      "form-8825.1.line.2c_total_rental_income_col_d": 9670,
      // Line 3 — Advertising (column A)
      "form-8825.1.line.3_advertising_col_a": 60,
      // Line 3 — Advertising (column C)
      "form-8825.1.line.3_advertising_col_c": 240,
      // Line 3 — Advertising (column D)
      "form-8825.1.line.3_advertising_col_d": 85,
      // Line 4 — Auto and travel (column C)
      "form-8825.1.line.4_auto_travel_col_c": 180,
      // Line 4 — Auto and travel (column D)
      "form-8825.1.line.4_auto_travel_col_d": 140,
      // Line 5 — Cleaning and maintenance (column B)
      "form-8825.1.line.5_cleaning_maintenance_col_b": 1800,
      // Line 5 — Cleaning and maintenance (column C)
      "form-8825.1.line.5_cleaning_maintenance_col_c": 2650,
      // Line 5 — Cleaning and maintenance (column D)
      "form-8825.1.line.5_cleaning_maintenance_col_d": 760,
      // Line 6 — Commissions (column C)
      "form-8825.1.line.6_commissions_col_c": 1140,
      // Line 6 — Commissions (column D)
      "form-8825.1.line.6_commissions_col_d": 9150,
      // Line 7 — Insurance (column A)
      "form-8825.1.line.7_insurance_col_a": 240,
      // Line 7 — Insurance (column B)
      "form-8825.1.line.7_insurance_col_b": 2350,
      // Line 7 — Insurance (column C)
      "form-8825.1.line.7_insurance_col_c": 1900,
      // Line 7 — Insurance (column D)
      "form-8825.1.line.7_insurance_col_d": 690,
      // Line 8 — Interest (column B)
      "form-8825.1.line.8_interest_col_b": 9760,
      // Line 8 — Interest (column C)
      "form-8825.1.line.8_interest_col_c": 4380,
      // Line 8 — Interest (column D)
      "form-8825.1.line.8_interest_col_d": 2310,
      // Line 9 — Legal and other professional fees (column A)
      "form-8825.1.line.9_legal_professional_fees_col_a": 180,
      // Line 9 — Legal and other professional fees (column B)
      "form-8825.1.line.9_legal_professional_fees_col_b": 400,
      // Line 9 — Legal and other professional fees (column C)
      "form-8825.1.line.9_legal_professional_fees_col_c": 325,
      // Line 9 — Legal and other professional fees (column D)
      "form-8825.1.line.9_legal_professional_fees_col_d": 1450,
      // Line 10 — Real estate taxes (column A)
      "form-8825.1.line.10_real_estate_taxes_col_a": 1960,
      // Line 10 — Real estate taxes (column B)
      "form-8825.1.line.10_real_estate_taxes_col_b": 7120,
      // Line 10 — Real estate taxes (column C)
      "form-8825.1.line.10_real_estate_taxes_col_c": 3960,
      // Line 10 — Real estate taxes (column D)
      "form-8825.1.line.10_real_estate_taxes_col_d": 2140,
      // Line 11 — Repairs (column A)
      "form-8825.1.line.11_repairs_col_a": 425,
      // Line 11 — Repairs (column B)
      "form-8825.1.line.11_repairs_col_b": 2211,
      // Line 11 — Repairs (column C)
      "form-8825.1.line.11_repairs_col_c": 3125,
      // Line 11 — Repairs (column D)
      "form-8825.1.line.11_repairs_col_d": 980,
      // Line 12 — Utilities (column B)
      "form-8825.1.line.12_utilities_col_b": 1340,
      // Line 12 — Utilities (column C)
      "form-8825.1.line.12_utilities_col_c": 2780,
      // Line 12 — Utilities (column D)
      "form-8825.1.line.12_utilities_col_d": 610,
      // Line 13 — Wages and salaries (column C)
      "form-8825.1.line.13_wages_salaries_col_c": 9600,
      // Line 14 — Depreciation (column B)
      "form-8825.1.line.14_depreciation_col_b": 8410,
      // Line 14 — Depreciation (column C)
      "form-8825.1.line.14_depreciation_col_c": 6240,
      // Line 14 — Depreciation (column D)
      "form-8825.1.line.14_depreciation_col_d": 2730,
      // Line 17 — Other deductions (attach Schedule A (Form 8825)) (column B)
      "form-8825.1.line.17_other_deductions_col_b": 95,
      // Line 17 — Other deductions (attach Schedule A (Form 8825)) (column C)
      "form-8825.1.line.17_other_deductions_col_c": 430,
      // Line 17 — Other deductions (attach Schedule A (Form 8825)) (column D)
      "form-8825.1.line.17_other_deductions_col_d": 145,
      // Line 18 — Total rental real estate expenses for each property. Add lines 3 through 17 (col
      "form-8825.1.line.18_total_expenses_col_a": 2865,
      // Line 18 — Total rental real estate expenses for each property. Add lines 3 through 17 (col
      "form-8825.1.line.18_total_expenses_col_b": 33486,
      // Line 18 — Total rental real estate expenses for each property. Add lines 3 through 17 (col
      "form-8825.1.line.18_total_expenses_col_c": 36950,
      // Line 18 — Total rental real estate expenses for each property. Add lines 3 through 17 (col
      "form-8825.1.line.18_total_expenses_col_d": 21190,
      // Line 19 — Income or (loss) from each rental real estate property. Subtract line 18 from li
      "form-8825.1.line.19_income_loss_col_a": 1935,
      // Line 19 — Income or (loss) from each rental real estate property. Subtract line 18 from li
      "form-8825.1.line.19_income_loss_col_b": 2514,
      // Line 19 — Income or (loss) from each rental real estate property. Subtract line 18 from li
      "form-8825.1.line.19_income_loss_col_c": -13175,
      // Line 19 — Income or (loss) from each rental real estate property. Subtract line 18 from li
      "form-8825.1.line.19_income_loss_col_d": -11520,
    },
    renderedText: {
      // The header: the partnership, not the taxpayer.
      "form-8825.0.header.name": "Larkspur Bend Rentals LP",
      "form-8825.0.header.employer_identification_number": "00-0008825",
      // Line 1 columns (b) and (c), property A: type code 1, other-information code C.
      "form-8825.0.line.1_property_a_type_code_col_b": "1",
      "form-8825.0.line.1_property_a_other_info_code_col_c": "C",
      // Page 2 rows and columns carry the letters E to H.
      "form-8825.1.line.1_property_a_letter": "E",
      "form-8825.1.line.1_property_d_letter": "H",
      "form-8825.1.line.properties_header_col_a": "E",
      "form-8825.1.line.properties_header_col_d": "H",
      // Property G: code 8 with its description, code D with its description (DECISIONS.md 8825-1).
      "form-8825.1.line.1_property_c_type_code_col_b": "8 Parking garage",
      "form-8825.1.line.1_property_c_other_info_code_col_c": "D New lighting and gates",
      // Line 22b: the three K-1 sources.
      "form-8825.0.line.22b_entity_1_name": "Tallowmere Housing Partners",
      "form-8825.0.line.22b_entity_2_ein": "00-0028825",
      "form-8825.0.line.22b_entity_3_name": "Venncastle Family Trust",
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 84000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 84000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 84000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 84000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 84000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 68250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 9935,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 9935,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 9935,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 9935,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 9500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 9500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 9500,
      // Line 37 — Amount you owe
      "form-1040.line.37": 435,
    },
  },
};

export function gaidalExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
