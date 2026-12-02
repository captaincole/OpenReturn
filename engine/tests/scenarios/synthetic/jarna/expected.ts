/*
 * jarna — LOCKED expected values, drafted from the engine's
 * output on 2026-12-02 (scripts/draftExpected.ts).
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
  "schedule-b": {
    engineFields: {
      // Line 1 — Amount (row 1)
      "schedule-b.0.line.1_amount_1": 1800,
      // Line 2 — Add the amounts on line 1
      "schedule-b.0.line.2_total_interest": 1800,
      // Line 4 — Subtract line 3 from line 2. Enter the result here and on Form 1040 or 1040-SR, l
      "schedule-b.0.line.4_taxable_interest": 1800,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 90000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 90000,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 1800,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 91800,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 91800,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 91800,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 60300,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 6762,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 6762,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 6762,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 6762,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 6200,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 6200,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 6200,
      // Line 37 — Amount you owe
      "form-1040.line.37": 562,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 90000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 90000,
      // Line 2. Taxable interest. Line 2b. Column A. Federal Amounts.
      "schedule-ca.0.line.2b_federal": 1800,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 91800,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 91800,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 11412,
    },
  },
  "form-540": {
    engineFields: {
      // Exemptions. For line 7, line 8, line 9, and line 10: Multiply the number you enter in the
      "form-540.line.7_personal_exemption_count": 2,
      // Multiply the number you put in the line 7 box by $153. Enter this number into this field.
      "form-540.line.7_personal_exemption_amount": 306,
      // Line 11. Exemption amount: Add line 7 through line 10. Transfer this amount to line 32. Wh
      "form-540.line.11_total_exemption_amount": 306,
      // Taxable Income. Line 12. State wages from your federal Form or Forms W-2, box 16 .
      "form-540.line.12_state_wages": 90000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 91800,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 91800,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 91800,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 11412,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 80388,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 1944,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 306,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 1638,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 1638,
      // Line 46. Nonrefundable Renter’s Credit. See instructions.
      "form-540.line.46_renters_credit": 120,
      // Line 47. Add line 40 through line 46. These are your total credits.
      "form-540.line.47_total_credits": 120,
      // Line 48. Subtract line 47 from line 35. If less than zero, enter 0.
      "form-540.line.48_tax_after_credits": 1518,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 1518,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 3400,
      // Line 73. Withholding (Form 592-B and/or Form 593). See instructions
      "form-540.line.73_withholding_592b_593": 126,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 3526,
      // Use Tax. Line 91. Use Tax. Do not leave blank. See instructions.
      "form-540.line.91_use_tax": 9,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 3517,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 3517,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 1999,
      // Line 98. Amount of line 97 you want applied to your 2026 estimated tax.
      "form-540.line.98_applied_to_2026_estimated_tax": 200,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 1799,
      // Code 405. California Breast Cancer Research Voluntary Tax Contribution Fund
      "form-540.line.contrib_405_breast_cancer_research_fund": 25,
      // Code 423. State Parks Protection Fund and Parks Pass Purchase
      "form-540.line.contrib_423_state_parks_protection_fund": 195,
      // Code 439. Native California Wildlife Rehabilitation Voluntary Tax Contribution Fund
      "form-540.line.contrib_439_native_ca_wildlife_rehabilitation_fund": 10,
      // Line 110. Add amounts in code 400 through code 449. This is your total contribution
      "form-540.line.110_total_contributions": 230,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 1569,
      // Fill in the information to authorize direct deposit of your refund into one or two account
      "form-540.line.116_direct_deposit_amount": 500,
      // The remaining amount of my refund (line 115) is authorized for direct deposit into the acc
      "form-540.line.117_secondary_direct_deposit_amount": 1069,
    },
    // The header answers, the accounts, the preparer and the designee (README.md).
    renderedText: {
      "form-540.header.spouse_suffix": "JR",
      "form-540.header.additional_information": "C/O MISSION MAIL CENTER",
      "form-540.header.private_mailbox": "212",
      "form-540.header.prior_name": "Malari",
      "form-540.header.residence_street_address": "88 Lark Ln",
      "form-540.header.residence_apartment": "5",
      "form-540.header.residence_zip": "94110",
      "form-540.line.116_routing_number": "111222333",
      "form-540.line.116_account_number": "5521-0098",
      "form-540.line.117_secondary_routing_number": "222333444",
      "form-540.line.117_secondary_account_number": "7730-4412",
      "form-540.signing.preparer_name": "Lorin Haddix",
      "form-540.signing.preparer_ptin": "P01234521",
      "form-540.signing.preparer_firm_name": "Haddix Tax Studio",
      "form-540.signing.third_party_designee_name": "Lorin Haddix",
    },
    renderedBlank: [
      "form-540.header.suffix",
      "form-540.header.is_amended_return",
      "form-540.header.fiscal_year_end_month",
      "form-540.header.claimed_as_dependent",
      "form-540.line.94_use_tax_balance",
      "form-540.line.111_amount_you_owe",
      "form-540.line.112_interest_and_late_penalties",
      "form-540.line.114_total_amount_due",
      "form-540.signing.date_signed",
    ],
    renderedChecked: [
      "form-540.header.filing_status",
      "form-540.line.92_full_year_health_coverage",
      "form-540.line.116_account_type_checking",
      "form-540.line.117_secondary_account_type_savings",
      "form-540.signing.voter_registration_info_request",
      "form-540.signing.wants_health_care_coverage_info",
      "form-540.signing.organ_donor_primary_taxpayer",
      "form-540.signing.organ_donor_spouse_rdp",
      "form-540.signing.third_party_designee_authorized",
    ],
  },
};

export function jarnaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
