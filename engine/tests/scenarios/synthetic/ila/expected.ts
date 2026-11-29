/*
 * ila — LOCKED expected values, drafted from the engine's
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
  /*
   * Form 8840 has one amount line, the days of line 5; every other line is a
   * stated answer of Ila's claim (facts.ts). Checked by hand against the
   * rendered PDF (README.md).
   */
  "form-8840": {
    engineFields: {
      // Line 5 — Number of days you were present in the United States during 2025
      "form-8840.0.line.5_days_present_2025": 150,
      // Line 5 — Number of days you were present in the United States during 2024
      "form-8840.0.line.5_days_present_2024": 120,
      // Line 5 — Number of days you were present in the United States during 2023
      "form-8840.0.line.5_days_present_2023": 90,
    },
    renderedText: {
      "form-8840.0.header.first_name": "Ila R",
      "form-8840.0.header.last_name": "Brannagh",
      "form-8840.0.header.taxpayer_id_number": "900-78-8840",
      // Sent by itself: both addresses print (face-header::b01).
      "form-8840.0.header.address_country_of_residence":
        "Calle Hidalgo 412, Colonia Centro\nSan Miguel de Allende, Guanajuato 37700\nMexico",
      "form-8840.0.header.address_united_states":
        "2207 Gulf Heron Lane, Unit 4\nSarasota, FL 34231",
      "form-8840.0.line.1_visa_type_and_entry_date": "B-2, 10/27/2025",
      "form-8840.0.line.2_citizenship_countries": "Canada",
      "form-8840.0.line.3_passport_countries": "Canada",
      "form-8840.0.line.4_passport_numbers": "AX401882",
      "form-8840.0.line.9_tax_home_jan_1": "Kingston, Ontario, Canada",
      "form-8840.0.line.10_tax_home_remainder_of_year":
        "San Miguel de Allende, Guanajuato, Mexico, from June 1, 2025",
      // Line 13 is No: the explanation prints.
      "form-8840.0.line.13_explanation":
        "Canada: 2025 return will be filed by April 30, 2026. Mexico: return not yet due; it will be filed by April 30, 2026.",
      "form-8840.1.line.14_permanent_home_location": "Kingston, Canada to May 31; then Mexico",
      "form-8840.1.line.15_other_permanent_homes":
        "Sarasota, Florida condominium, owned; used only for winter stays",
      "form-8840.1.line.16_family_location": "Kingston, Ontario, Canada",
      "form-8840.1.line.17_automobile_location":
        "San Miguel de Allende, Mexico; a second car in Sarasota, Florida",
      "form-8840.1.line.18_automobile_registration": "Ontario, Canada; Florida",
      "form-8840.1.line.19_personal_belongings_location": "San Miguel de Allende, Mexico",
      // Two columns: a and b on the left, c and d on the right.
      "form-8840.1.line.20a_bank_location": "Kingston, Ontario, Canada",
      "form-8840.1.line.20b_bank_location": "Toronto, Ontario, Canada",
      "form-8840.1.line.20c_bank_location": "San Miguel de Allende, Mexico",
      "form-8840.1.line.20d_bank_location": "Sarasota, Florida",
      "form-8840.1.line.21_business_location": "Ottawa, Ontario, Canada (board meetings)",
      "form-8840.1.line.22a_drivers_license_issued": "Ontario, Canada",
      "form-8840.1.line.22b_second_license_issued": "Guanajuato, Mexico",
      "form-8840.1.line.23_voter_registration": "Kingston and the Islands, Ontario, Canada",
      "form-8840.1.line.24_country_of_residence_listed": "Mexico",
      "form-8840.1.line.25c_other_us_forms_listed": "Form 8840 for 2024",
      "form-8840.1.line.26_documents_kept_countries": "Canada and Mexico",
      "form-8840.1.line.27_income_source_countries": "Canada",
      "form-8840.1.line.28_us_income_type": "Dividends from U.S. stocks",
      "form-8840.1.line.29_investment_countries": "Canada and the United States",
      "form-8840.1.line.30_health_plan_country": "Canada (Ontario Health Insurance Plan)",
    },
    renderedChecked: [
      "form-8840.0.line.6_applied_for_green_card_no",
      "form-8840.0.line.11_closer_connection_each_country_yes",
      "form-8840.0.line.12_subject_to_resident_tax_yes",
      "form-8840.0.line.13_filed_tax_returns_no",
      "form-8840.1.line.21_business_elsewhere_yes",
      "form-8840.1.line.25a_form_w8_completed_yes",
      "form-8840.1.line.25b_form_w9_completed_no",
      "form-8840.1.line.25c_other_us_forms_yes",
      "form-8840.1.line.28_us_source_income_yes",
      "form-8840.1.line.30_foreign_health_plan_yes",
    ],
    // A calendar year; Part III, not Part II; the other box of each pair; line 30's No explanation.
    renderedBlank: [
      "form-8840.0.header.tax_year_beginning",
      "form-8840.0.header.tax_year_ending",
      "form-8840.0.header.tax_year_ending_year",
      "form-8840.0.line.6_applied_for_green_card_yes",
      "form-8840.0.line.7_tax_home_2025",
      "form-8840.0.line.8_closer_connection_country",
      "form-8840.0.line.11_closer_connection_each_country_no",
      "form-8840.0.line.12_subject_to_resident_tax_no",
      "form-8840.0.line.13_filed_tax_returns_yes",
      "form-8840.1.line.21_business_elsewhere_no",
      "form-8840.1.line.25a_form_w8_completed_no",
      "form-8840.1.line.25b_form_w9_completed_yes",
      "form-8840.1.line.25c_other_us_forms_no",
      "form-8840.1.line.28_us_source_income_no",
      "form-8840.1.line.30_foreign_health_plan_no",
      "form-8840.1.line.30_no_health_plan_explanation",
    ],
  },
};

export function ilaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
