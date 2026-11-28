/*
 * colavaere — LOCKED expected values, drafted from the engine's
 * output on 2026-11-28 (scripts/draftExpected.ts).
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
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 72000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 72000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 72000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 72000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 72000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 56250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 7295,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 7295,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 7295,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 7295,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 7400,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 7400,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 7400,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 105,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 105,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 72000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 72000,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 72000,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 72000,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 5706,
    },
  },
  "form-540": {
    engineFields: {
      // Exemptions. For line 7, line 8, line 9, and line 10: Multiply the number you enter in the
      "form-540.line.7_personal_exemption_count": 1,
      // Multiply the number you put in the line 7 box by $153. Enter this number into this field.
      "form-540.line.7_personal_exemption_amount": 153,
      // Line 10. Total dependent exemptions
      "form-540.line.10_dependent_exemption_count": 2,
      // Multiply the number of total dependent exemptions you put in the line 10 box by $475. Ente
      "form-540.line.10_dependent_exemption_amount": 950,
      // Line 11. Exemption amount: Add line 7 through line 10. Transfer this amount to line 32. Wh
      "form-540.line.11_total_exemption_amount": 1103,
      // Taxable Income. Line 12. State wages from your federal Form or Forms W-2, box 16 .
      "form-540.line.12_state_wages": 72000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 72000,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 72000,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 72000,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 66294,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 2688,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 1103,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 1585,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 1585,
      // Line 48. Subtract line 47 from line 35. If less than zero, enter 0.
      "form-540.line.48_tax_after_credits": 1585,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 1585,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 2650,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 2650,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 2650,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 2650,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 1065,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 1065,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 1065,
    },
    // MANUAL EDIT: line 10's SSN cell for each dependent FTB 3568 identifies.
    renderedText: {
      "form-540.dependents.dep1_first_name": "Joaquin",
      "form-540.dependents.dep1_ssn": "no id",
      "form-540.dependents.dep2_first_name": "Rosa",
      "form-540.dependents.dep2_ssn": "no id",
    },
  },
  // MANUAL EDIT: FTB 3568 has no amounts; its first copy (Joaquin) is checked by its text.
  "form-3568": {
    renderedText: {
      "form-3568.0.header.taxable_year": "2025",
      "form-3568.0.header.taxpayer_name": "Colavaere Ibarra",
      "form-3568.0.line.1_dependent_relationship": "Brother",
      "form-3568.0.line.3_dependent_first_name": "Joaquin",
      "form-3568.0.line.3_dependent_middle_name": "Andres",
      "form-3568.0.line.3_dependent_last_name": "Ibarra Quintero",
      "form-3568.0.line.3_dependent_suffix": "JR",
      "form-3568.0.line.3_dependent_date_of_birth": "04/22/1999",
      "form-3568.0.line.3_dependent_country_of_birth": "Mexico",
      "form-3568.0.line.3_dependent_birth_city": "Tijuana",
      "form-3568.0.line.3_dependent_birth_province": "Baja California",
      "form-3568.0.line.5_us_mailing_street": "4370 Camino de la Plaza",
      "form-3568.0.line.5_us_mailing_apartment": "Ste 108",
      "form-3568.0.line.5_us_mailing_private_mailbox": "PMB 2214",
      "form-3568.0.line.5_us_mailing_city": "San Ysidro",
      "form-3568.0.line.5_us_mailing_state": "CA",
      "form-3568.0.line.5_us_mailing_zip": "921733041",
      "form-3568.0.line.6_foreign_street": "Calle Ignacio Comonfort 2318",
      "form-3568.0.line.6_foreign_apartment": "Int. 4",
      "form-3568.0.line.6_foreign_city": "Tijuana",
      "form-3568.0.line.6_foreign_country_name": "Mexico",
      "form-3568.0.line.6_foreign_province_state_county": "Baja California",
      "form-3568.0.line.6_foreign_postal_code": "22105",
      "form-3568.0.line.7_countries_of_citizenship": "Mexico",
      "form-3568.0.line.7_foreign_tax_id_number": "IAQJ990422KT7",
      "form-3568.0.line.7_id_document_issued_by": "Mexico",
      "form-3568.0.line.7_id_document_number": "G48213976",
      "form-3568.0.line.7_id_document_expiration_date": "03/18/2030",
      "form-3568.0.line.7_school_or_company_name": "Harbor Craft Imports",
      "form-3568.0.line.7_school_or_company_city": "San Diego",
      "form-3568.0.line.7_school_or_company_state": "CA",
    },
    renderedBlank: [
      "form-3568.0.line.4_birth_last_name",
      "form-3568.0.line.7_id_document_birth_certificate",
      "form-3568.0.line.7_id_document_uscis",
    ],
    renderedChecked: [
      "form-3568.0.line.2a_resident_mexico_or_canada",
      "form-3568.0.line.2b_eligible_for_itin_or_ssn",
      "form-3568.0.line.3_dependent_sex",
      "form-3568.0.line.7_id_document_passport",
      "form-3568.0.line.7_id_document_drivers_license",
      "form-3568.0.line.7_id_document_other",
    ],
  },
};

export function colavaereExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
