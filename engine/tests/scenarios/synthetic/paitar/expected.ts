/*
 * paitar — LOCKED expected values, drafted from the engine's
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
   * Form 926 reports the same section 351 stock transfer covered by Form 8838
   * (26 CFR 1.6038B-1(b)(2)(iv)); the GRA defers the $460,000 gain.
   */
  "form-926": {
    engineFields: {
      "form-926.1.part3_section_b.row_1_col_c": 500000,
      "form-926.1.part3_section_b.row_1_col_d": 40000,
      "form-926.1.part3_section_b.row_1_col_e": 0,
      "form-926.1.part3_section_b.total_col_c": 500000,
      "form-926.1.part3_section_b.total_col_d": 40000,
      "form-926.1.part3_section_b.total_col_e": 0,
    },
    renderedText: {
      "form-926.0.header.name_of_transferor": "Paitar Corrimond",
      "form-926.0.header.identifying_number": "400-00-8838",
      "form-926.0.part2.4_transferee_name":
        "Harrowmere Sensing plc, a company organized in England and Wales",
      "form-926.0.part2.5a_identifying_number": "98-0008838",
      "form-926.0.part2.7_country_code": "UK",
      "form-926.1.part3_section_b.row_1_col_a": "03/14/2025",
      "form-926.1.part3_section_b.row_1_col_b":
        "4,000 sh common stock, Cascadia Lidar Systems, Inc.",
      "form-926.2.part4.16a_interest_before": "0",
      "form-926.2.part4.16b_interest_after": "18",
      "form-926.2.part4.17_nonrecognition_type": "Section 351",
    },
    renderedChecked: [
      "form-926.0.part1.1_specified_10pct_not_cfc_no",
      "form-926.0.part1.9_transferee_is_cfc_no",
      "form-926.1.part3_section_a.10_cash_only_property_no",
      "form-926.1.part3_section_b.11_gain_recognition_agreement_yes",
      "form-926.1.part3_section_b.12a_foreign_branch_assets_no",
      "form-926.1.part3_section_b.13_property_367d4_no",
      "form-926.2.part4.18a_gain_904f3_no",
      "form-926.2.part4.18b_gain_904f5f_no",
      "form-926.2.part4.18c_recapture_1503d_no",
      "form-926.2.part4.18d_exchange_gain_987_no",
      "form-926.2.part4.19_entity_classification_change_no",
      "form-926.2.part4.20a_367e2_distribution_no",
      "form-926.2.part4.21_355_distribution_cfc_no",
    ],
  },
  /*
   * Form 8838 has no amounts: the header comes from the return, line 1 from
   * the date of the transfer (federal/8838/lines.ts), item 5 from the stated
   * agreement (facts.ts). Checked by hand against the rendered PDF (README.md).
   */
  "form-8838": {
    renderedText: {
      "form-8838.0.header.consenting_taxpayer_names": "Paitar Corrimond & Liranne Corrimond",
      "form-8838.0.header.identifying_number": "400-00-8838",
      "form-8838.0.header.spouse_ssn": "400-00-8839",
      "form-8838.0.header.street_address": "2716 Alderwood Terrace Unit 4B",
      "form-8838.0.header.city_state_zip": "Seattle, WA 98115",
      "form-8838.0.line.1_tax_year_ended_month": "December",
      "form-8838.0.line.1_tax_year_ended_day": "31",
      "form-8838.0.line.1_tax_year_ended_year": "2025",
      "form-8838.0.line.1_assess_by_month": "December",
      "form-8838.0.line.1_assess_by_day": "31",
      "form-8838.0.line.1_assess_by_year": "2033",
      "form-8838.0.line.5a_date_of_transfer": "03/14/2025",
      "form-8838.0.line.5b_property_description_1":
        "4,000 shares of common stock of Cascadia Lidar Systems, Inc., a Delaware",
      "form-8838.0.line.5b_property_description_2":
        "corporation (EIN 00-0008841), all of the shares he owned, exchanged for 2,250,000 ordinary shares of the transferee",
      "form-8838.0.line.5b_property_description_3": "in an exchange under section 351.",
      "form-8838.0.line.5c_transferee_name_id_1":
        "Harrowmere Sensing plc, a company organized in England and Wales,",
      "form-8838.0.line.5c_transferee_name_id_2": "EIN 98-0008838",
    },
    renderedBlank: [
      "form-8838.0.line.5b_property_description_4",
      "form-8838.0.line.5b_property_description_5",
      "form-8838.0.line.5c_transferee_name_id_3",
    ],
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 164000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 164000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 164000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 164000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 164000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 132500,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 18978,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 18978,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 18978,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 18978,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 21300,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 21300,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 21300,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 2322,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 2322,
    },
  },
};

export function paitarExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
