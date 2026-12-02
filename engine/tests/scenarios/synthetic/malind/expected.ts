/*
 * malind — LOCKED expected values, drafted from the engine's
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
  "schedule-1": {
    engineFields: {
      // Line 8i — Prizes and awards
      "schedule-1.0.line.8i": 1500,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 1500,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 1500,
    },
  },
  "schedule-1-a": {
    engineFields: {
      // Line 1 — Enter the amount from Form 1040, 1040-SR, or 1040-NR, line 11b
      "schedule-1-a.0.line.1_agi_form_1040": 45500,
      // Line 3 — Add lines 1 and 2e
      "schedule-1-a.0.line.3_modified_agi": 45500,
      // Line 31 — Enter the amount from line 3
      "schedule-1-a.1.line.31_magi_from_line_3": 45500,
      // Line 32 — Enter $75,000 ($150,000 if married filing jointly)
      "schedule-1-a.1.line.32_senior_threshold": 75000,
      // Line 33 — Subtract line 32 from line 31. If zero or less, enter $6,000 on line 35
      "schedule-1-a.1.line.33_magi_over_threshold": -29500,
      // Line 35 — Subtract line 34 from $6,000. If zero or less, enter -0-
      "schedule-1-a.1.line.35_senior_amount_per_person": 6000,
      // Line 36a — If you have a valid social security number and were born before January 2, 1961
      "schedule-1-a.1.line.36a_senior_deduction_you": 6000,
      // Line 37 — Enhanced deduction for seniors. Add lines 36a and 36b
      "schedule-1-a.1.line.37_enhanced_senior_deduction": 6000,
      // Line 38 — Add lines 13, 21, 30, and 37
      "schedule-1-a.1.line.38_total_additional_deductions": 6000,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 44000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 44000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 1500,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 45500,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 45500,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 45500,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 17750,
      // Line 13b — Additional deductions from Schedule 1-A, line 38
      "form-1040.line.13b": 6000,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 23750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 21750,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 2375,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 2375,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 2375,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 2375,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 3000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 3000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 3000,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 625,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 625,
    },
  },
  "schedule-ca-540nr": {
    engineFields: {
      // Line 6 . The number of days I spent in California for any purpose was. Yourself: Enter the
      "schedule-ca-540nr.0.part1.6_days_in_ca_yourself": 246,
      // Part Two. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca-540nr.0.line.1a_federal": 44000,
      // Line 1a. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.0.line.1a_total_ca_law": 44000,
      // Line 1a. Column E. California Amounts (income earned or received as a California resident
      "schedule-ca-540nr.0.line.1a_ca_amounts": 30000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca-540nr.0.line.1z_federal": 44000,
      // Line 1z. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.0.line.1z_total_ca_law": 44000,
      // Line 1z. Column E. California Amounts.
      "schedule-ca-540nr.0.line.1z_ca_amounts": 30000,
      // Line 8i. Prizes and awards. Column A. Federal Amounts.
      "schedule-ca-540nr.1.line.b8i_federal": 1500,
      // Line 8i. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.1.line.b8i_total_ca_law": 1500,
      // Line 8i. Column E. California Amounts.
      "schedule-ca-540nr.1.line.b8i_ca_amounts": 1500,
      // Line 9a. Total other income. Add line 8a through line 8z. Column A. Federal Amounts.
      "schedule-ca-540nr.1.line.b9a_federal": 1500,
      // Line 9a. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.1.line.b9a_total_ca_law": 1500,
      // Line 9a. Column E. California Amounts.
      "schedule-ca-540nr.1.line.b9a_ca_amounts": 1500,
      // Line 10 . Total. Add Section A, line 1z through line 7a, and Section B, line 1 through lin
      "schedule-ca-540nr.2.line.b10_federal": 45500,
      // Line 10 . Column D. Total Amounts Using California Law As If You Were a California Residen
      "schedule-ca-540nr.2.line.b10_total_ca_law": 45500,
      // Line 10 . Column E. California Amounts.
      "schedule-ca-540nr.2.line.b10_ca_amounts": 31500,
      // Line 27. Total. Subtract line 26 from line 10 in each column, A through E. See instruction
      "schedule-ca-540nr.3.line.c27_federal": 45500,
      // Line 27. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.3.line.c27_total_ca_law": 45500,
      // Line 27. Column E. California Amounts.
      "schedule-ca-540nr.3.line.c27_ca_amounts": 31500,
      // Line 30 . Enter the larger of the amount on line 29 or your standard deduction shown below
      "schedule-ca-540nr.4.part3.30_itemized_or_standard_deduction": 5706,
      // Part Four. California Taxable Income. Line 1 . California Adjusted Gross Income (A G I). E
      "schedule-ca-540nr.4.part4.1_california_agi": 31500,
      // Line 2 . Enter your deductions from line 30 .
      "schedule-ca-540nr.4.part4.2_deductions_from_line_30": 5706,
      // Line 4 . California Itemized/Standard Deductions. Multiply line 2 by the percentage on lin
      "schedule-ca-540nr.4.part4.4_california_deductions_prorated": 3950,
      // Line 5 . California Taxable Income. Subtract line 4 from line 1 . Transfer this amount to
      "schedule-ca-540nr.4.part4.5_california_taxable_income": 27550,
    },
  },
  "form-540nr": {
    renderedText: {
      "form-540nr.0.header.private_mailbox": "118",
      "form-540nr.0.header.prior_name": "Dasket",
      // Line 36: line 31 / line 19 = 956 / 39,794 = .0240
      "form-540nr.1.line.36_ca_tax_rate_whole_digit": "0",
      "form-540nr.1.line.36_ca_tax_rate_decimal_digits": "0240",
      // Line 38: line 35 / line 19 = 27,550 / 39,794 = .6923
      "form-540nr.1.line.38_exemption_credit_percentage_whole_digit": "0",
      "form-540nr.1.line.38_exemption_credit_percentage_decimal_digits": "6923",
      // Line 54: line 38's percentage, the household credits' Part I.
      "form-540nr.1.line.54_credit_percentage_whole_digit": "0",
      "form-540nr.1.line.54_credit_percentage_decimal_digits": "6923",
      "form-540nr.4.line.126_routing_number": "123006800",
      "form-540nr.4.line.126_account_number": "4410-2287",
      "form-540nr.4.line.127_secondary_routing_number": "123006800",
      "form-540nr.4.line.127_secondary_account_number": "4410-9913",
      "form-540nr.5.signing.taxpayer_email": "malind.orvessa@example.com",
      "form-540nr.5.signing.preparer_name": "Teodor Vashkell",
      "form-540nr.5.signing.preparer_firm_name": "Siskiyou Ledger Services",
      "form-540nr.5.signing.preparer_ptin": "P00564001",
      "form-540nr.5.signing.preparer_firm_address": "77 Bear Creek Road, Medford, OR 97504",
      "form-540nr.5.signing.preparer_firm_ein": "000005642",
      "form-540nr.5.signing.third_party_designee_name": "Teodor Vashkell",
      "form-540nr.5.signing.third_party_designee_phone": "5415550187",
    },
    renderedBlank: [
      "form-540nr.0.header.is_amended_return",
      "form-540nr.0.header.fiscal_year_end_month",
      "form-540nr.0.header.suffix",
      "form-540nr.0.header.ca_filing_status_differs_from_federal",
      "form-540nr.0.line.6_claimed_as_dependent",
      "form-540nr.1.line.52_dependent_parent_credit",
      "form-540nr.2.line.84_motion_picture_production_credit",
      "form-540nr.4.line.121_amount_you_owe",
      "form-540nr.4.line.122_interest_and_late_penalties",
      "form-540nr.4.signing.voter_registration_info_request",
      "form-540nr.5.signing.date_signed",
    ],
    renderedChecked: [
      "form-540nr.0.header.filing_status",
      "form-540nr.4.line.126_account_type_checking",
      "form-540nr.4.line.127_secondary_account_type_savings",
      "form-540nr.4.signing.wants_health_care_coverage_info",
      "form-540nr.5.signing.third_party_designee_authorized",
    ],
    engineFields: {
      // Exemptions. Line 7. Personal: If you checked box 1, 3, or 4 above, enter 1 in the box. If
      "form-540nr.0.line.7_personal_exemption_count": 1,
      // Multiply the number you put in the line 7 box by $153. Enter this number into this field.
      "form-540nr.0.line.7_personal_exemption_amount": 153,
      // Line 9. Senior: If you (or your spouse or R D P) are 65 or older, enter 1; if both are 65
      "form-540nr.0.line.9_senior_exemption_count": 1,
      // Multiply the number you put in the line 9 box by $153. Enter this number into this field.
      "form-540nr.0.line.9_senior_exemption_amount": 153,
      // Line 11. Exemption amount: Add line 7 through line 10.
      "form-540nr.1.line.11_total_exemption_amount": 306,
      // Total Taxable Income. Line 12. Total California wages from your federal Form or Forms W-2,
      "form-540nr.1.line.12_state_wages": 30000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040, 1040-S R, or
      "form-540nr.1.line.13_federal_agi": 45500,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540nr.1.line.15_agi_before_additions": 45500,
      // Line 17. Adjusted gross income from all sources. Combine line 15 and line 16.
      "form-540nr.1.line.17_agi_all_sources": 45500,
      // Line 18. Enter the larger of: Your California itemized deductions from Schedule CA (540 N
      "form-540nr.1.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your total taxable income. If less than ze
      "form-540nr.1.line.19_total_taxable_income": 39794,
      // Line 31. Tax amount.
      "form-540nr.1.line.31_tax_amount": 956,
      // Line 32. California adjusted gross income from Schedule CA (540 N R), Part 4, line 1.
      "form-540nr.1.line.32_ca_agi": 31500,
      // Line 35. California Taxable Income from Schedule CA (540 N R), Part 4, line 5.
      "form-540nr.1.line.35_ca_taxable_income": 27550,
      // Line 37. California Tax Before Exemption Credits. Multiply line 35 by line 36.
      "form-540nr.1.line.37_ca_tax_before_exemption_credits": 661,
      // Line 39. California Prorated Exemption Credits. Multiply line 11 by line 38. If the amount
      "form-540nr.1.line.39_ca_prorated_exemption_credits": 212,
      // Line 40. California Regular Tax Before Credits. Subtract line 39 from line 37. If less tha
      "form-540nr.1.line.40_ca_regular_tax_before_credits": 449,
      // Line 42. Add line 40 and line 41.
      "form-540nr.1.line.42_tax_before_special_credits": 449,
      // Line 51. Credit for joint custody head of household. See instructions.
      "form-540nr.1.line.51_joint_custody_hoh_credit": 195,
      // Line 53. Credit for senior head of household. See instructions.
      "form-540nr.1.line.53_senior_hoh_credit": 796,
      // Line 55. Credit amount. See instructions.
      "form-540nr.1.line.55_credit_amount": 686,
      // Line 61. Nonrefundable Renter’s Credit. See instructions.
      "form-540nr.2.line.61_renters_credit": 40,
      // Line 62. Add line 50 and line 55 through line 61. These are your total credits.
      "form-540nr.2.line.62_total_credits": 726,
      // Line 63: 449 less 726 is less than zero (checked by hand).
      "form-540nr.2.line.63_tax_after_credits": 0,
      // Line 74: lines 63, 71, 72 and 73 add to 0 (checked by hand).
      "form-540nr.2.line.74_total_tax": 0,
      // Payments. Line 81. California income tax withheld. See instructions.
      "form-540nr.2.line.81_ca_income_tax_withheld": 600,
      // Line 83. Withholding (Form 592-B and/or Form 593). See instructions.
      "form-540nr.2.line.83_withholding_592b_593": 105,
      // Line 88. Add line 81 through line 87. These are your total payments. See instructions.
      "form-540nr.2.line.88_total_payments": 705,
      // Overpaid Tax or Tax Due. Line 92. Payments after Individual Shared Responsibility Penalty.
      "form-540nr.2.line.92_payments_after_isr_penalty": 705,
      // Line 101. Overpaid tax. If line 92 is more than line 74, subtract line 74 from line 92.
      "form-540nr.2.line.101_overpaid_tax": 705,
      // Line 102. Amount of line 101 you want applied to your 2026 estimated tax.
      "form-540nr.2.line.102_applied_to_2026_estimated_tax": 100,
      // Line 103. Overpaid tax available this year. Subtract line 102 from line 101.
      "form-540nr.2.line.103_overpaid_tax_available": 605,
      // Contributions. Code 400. California Seniors Special Fund. See instructions.
      "form-540nr.3.line.contrib_400_ca_seniors_special_fund": 106,
      // Code 401. Alzheimer's Disease and Related Dementia Voluntary Tax Contribution Fund.
      "form-540nr.3.line.contrib_401_alzheimers_fund": 25,
      // Line 120. Add amounts in code 400 through code 449. This is your total.contribution.
      "form-540nr.3.line.120_total_contributions": 131,
      // Refund and Direct Deposit. Line 125. Refund or no amount due. Subtract line 120 from line
      "form-540nr.4.line.125_refund_or_no_amount_due": 474,
      // Line 126. Direct deposit amount.
      "form-540nr.4.line.126_direct_deposit_amount": 300,
      // Line 127. Secondary Direct deposit amount.
      "form-540nr.4.line.127_secondary_direct_deposit_amount": 174,
    },
  },
};

export function malindExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
