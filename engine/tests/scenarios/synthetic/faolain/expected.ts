/*
 * faolain — LOCKED expected values, drafted from the engine's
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
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 7400,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 7400,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 7400,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 7400,
      // Line 8 — Advertising
      "schedule-c.0.line.8": 500,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 1900,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 2400,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 5000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 5000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 5000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 5000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 4618,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 4618,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 4618,
      // Line 8a — Total social security wages and tips (total of boxes 3 and 7 on Form(s) W-2) and
      "schedule-se.0.line.8a": 11000,
      // Line 8d — Add lines 8a, 8b, and 8c
      "schedule-se.0.line.8d": 11000,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 165100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 573,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 134,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 707,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 354,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 5000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 5000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 354,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 354,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 707,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 707,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 4646,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 4646,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 4646,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 929,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 929,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": -7979,
    },
  },
  "schedule-eic": {
    engineFields: {
      // Line 6 — Number of months child lived with you in the United States during 2025, Child 1
      "schedule-eic.0.line.6_months_lived_in_us_child_1": 12,
    },
  },
  "schedule-8812": {
    engineFields: {
      // Line 1 — Enter the amount from line 11a of your Form 1040, 1040-SR, or 1040-NR
      "schedule-8812.0.line.1_form_1040_line_11a": 15646,
      // Line 3 — Add lines 1 and 2d
      "schedule-8812.0.line.3_modified_agi": 15646,
      // Line 4 — Number of qualifying children under age 17 with the required social security numb
      "schedule-8812.0.line.4_qualifying_children_under_17": 1,
      // Line 5 — Multiply line 4 by $2,200
      "schedule-8812.0.line.5_qualifying_children_times_2200": 2200,
      // Line 8 — Add lines 5 and 7
      "schedule-8812.0.line.8_total_credit_before_limit": 2200,
      // Line 9 — Enter the amount shown below for your filing status. Married filing jointly—$400,
      "schedule-8812.0.line.9_filing_status_threshold": 200000,
      // Line 12 — Is the amount on line 8 more than the amount on line 11? Yes. Subtract line 11 f
      "schedule-8812.0.line.12_credit_after_phaseout": 2200,
      // Line 16a — Subtract line 14 from line 12. If zero, stop here; you cannot take the addition
      "schedule-8812.1.line.16a_line12_minus_line14": 2200,
      // Line 16b — Number of qualifying children under age 17 with the required social security nu
      "schedule-8812.1.line.16b_qualifying_children_count": 1,
      // Line 16b — Number of qualifying children under age 17 with the required social security nu
      "schedule-8812.1.line.16b_qualifying_children_times_1700": 1700,
      // Line 17 — Enter the smaller of line 16a or line 16b
      "schedule-8812.1.line.17_smaller_of_16a_16b": 1700,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 11000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 11000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 5000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 16000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 354,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 15646,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 15646,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 23625,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 23625,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 707,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 707,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 300,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 300,
      // Line 27a — Earned income credit (EIC)
      "form-1040.line.27a": 4328,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 11000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 11000,
      // Line 3 . Business income or (loss). See instructions. Column A. Federal Amounts.
      "schedule-ca.0.line.b3_federal": 5000,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 16000,
      // Line 15. Deductible part of self-employment tax. See instructions. Column A. Federal Amoun
      "schedule-ca.2.line.c15_federal": 354,
      // Line 26. Add line 11 through line 23 and line 25 in columns A, B, and C. See instructions.
      "schedule-ca.3.line.c26_federal": 354,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 15646,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 11412,
    },
  },
  "form-3514": {
    engineFields: {
      // Line 2 . Federal Adjusted Gross Income (A G I) (federal Form 1040 or 1040-SR, line 11b).
      "form-3514.0.line.2_federal_agi": 15646,
      // Line 3 . Federal Earned Income Credit (federal Form 1040 or 1040-SR, line 27a).
      "form-3514.0.line.3_federal_eic": 4328,
      // Line 11 . Child 1 . Number of days child lived with you in California during 2025 . Do not
      "form-3514.0.line.11_days_lived_in_ca_child_1": 365,
      // Part 4 . California Earned Income Line 13 . Wages, salaries, tips, and other employee comp
      "form-3514.1.line.13_ca_wages": 11000,
      // Line 16 . Subtract line 14 and line 15 from line 13 .
      "form-3514.1.line.16_wages_less_lines_14_15": 11000,
      // Line 18 . Business income or (loss). Enter amount from Worksheet 3, line 5 . See instructi
      "form-3514.1.line.18_business_income": 4646,
      // Line 19 . California earned income. Add line 16, line 17, and line 18 .
      "form-3514.1.line.19_ca_earned_income": 15646,
      // Part 5 . California Earned Income Tax Credit Line 20 . California Earned Income Tax Credit
      "form-3514.1.line.20_ca_eitc": 520,
    },
  },
  "form-3532": {
    engineFields: {
      // Line 5 . Number of days your qualifying person lived with you during 2025 . See instructio
      "form-3532.0.line.5_days_lived_with_you": 365,
    },
  },
  "form-540": {
    engineFields: {
      // Exemptions. For line 7, line 8, line 9, and line 10: Multiply the number you enter in the
      "form-540.line.7_personal_exemption_count": 1,
      // Multiply the number you put in the line 7 box by $153. Enter this number into this field.
      "form-540.line.7_personal_exemption_amount": 153,
      // Line 10. Total dependent exemptions
      "form-540.line.10_dependent_exemption_count": 1,
      // Multiply the number of total dependent exemptions you put in the line 10 box by $475. Ente
      "form-540.line.10_dependent_exemption_amount": 475,
      // Line 11. Exemption amount: Add line 7 through line 10. Transfer this amount to line 32. Wh
      "form-540.line.11_total_exemption_amount": 628,
      // Taxable Income. Line 12. State wages from your federal Form or Forms W-2, box 16 .
      "form-540.line.12_state_wages": 11000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 15646,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 15646,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 15646,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 11412,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 4234,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 42,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 628,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 40,
      // Line 75. Earned Income Tax Credit (E I T C). See instructions.
      "form-540.line.75_eitc": 520,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 560,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 560,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 560,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 560,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 560,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 560,
    },
  },
  // FTB 3596 holds no amounts: the preparer's stated answers and the return's settled lines.
  "form-3596": {
    engineFields: {},
    renderedText: {
      "form-3596.0.header.taxpayer_name": "Faolain Dorvane",
      "form-3596.0.header.taxpayer_ssn": "400000596",
      "form-3596.0.line.1a_preparer_name": "Maren Ostrow",
      "form-3596.0.line.1b_preparer_ptin": "P00059612",
      "form-3596.0.line.1c_preparer_license_type_other": "Supervised preparer",
      "form-3596.0.line.1c_preparer_license_state": "CA",
      "form-3596.0.line.1d_preparer_license_number": "SP-20441",
      "form-3596.0.line.6_documents_relied_on_1": "School records for Liane Dorvane",
      "form-3596.0.line.6_documents_relied_on_2": "Landlord statement for 418 Corrigan Way",
      "form-3596.0.line.6_documents_relied_on_3": "Records of gross receipts for Dorvane Braids",
      "form-3596.0.line.6_documents_relied_on_4": "Bank statements for Dorvane Braids",
    },
    renderedChecked: [
      "form-3596.0.line.1c_preparer_license_type",
      "form-3596.0.line.2_completed_ftb_3514",
      "form-3596.0.line.3_completed_eitc_worksheet",
      "form-3596.0.line.4_satisfied_knowledge_requirement",
      "form-3596.0.line.5_information_appeared_incorrect",
      "form-3596.0.line.5a_made_reasonable_inquiries",
      "form-3596.0.line.5b_documented_inquiries",
      "form-3596.0.line.6_satisfied_record_retention",
      "form-3596.0.line.7_asked_for_substantiation",
      "form-3596.0.line.8_asked_self_employment_questions",
      "form-3596.1.line.9a_eligible_for_children_claimed",
      "form-3596.1.line.9b_asked_child_residency",
      "form-3596.1.line.9c_explained_tiebreaker_rules",
      "form-3596.1.line.10_certify_answers_true",
    ],
  },
};

export function faolainExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
