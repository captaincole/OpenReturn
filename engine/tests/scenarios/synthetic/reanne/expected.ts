/*
 * reanne — LOCKED expected values, drafted from the engine's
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
  "schedule-a": {
    engineFields: {
      // Line 2 — Enter amount from Form 1040 or 1040-SR, line 11b
      "schedule-a.0.line.2_agi_from_1040": 118600,
      // Line 3 — Multiply line 2 by 7.5% (0.075)
      "schedule-a.0.line.3_agi_multiplied": 8895,
      // Line 5a — State and local income taxes or general sales taxes
      "schedule-a.0.line.5a_state_local_income_or_sales_tax": 5616,
      // Line 5b — State and local real estate taxes (see instructions)
      "schedule-a.0.line.5b_real_estate_taxes": 2400,
      // Line 5d — Add lines 5a through 5c
      "schedule-a.0.line.5d_total_state_local_taxes": 8016,
      // Line 5e — Enter the smaller of line 5d or $40,000 ($20,000 if married filing separately)
      "schedule-a.0.line.5e_salt_cap": 8016,
      // Line 7 — Add lines 5e and 6
      "schedule-a.0.line.7_total_taxes": 8016,
      // Line 8a — Home mortgage interest and points reported to you on Form 1098
      "schedule-a.0.line.8a_mortgage_interest_form1098": 6000,
      // Line 8e — Add lines 8a through 8c
      "schedule-a.0.line.8e_total_mortgage_interest_points": 6000,
      // Line 10 — Add lines 8e and 9
      "schedule-a.0.line.10_total_interest": 6000,
      // Line 11 — Gifts by cash or check
      "schedule-a.0.line.11_gifts_cash_check": 800,
      // Line 14 — Add lines 11 through 13
      "schedule-a.0.line.14_total_gifts": 800,
      // Line 17 — Total Itemized Deductions. Add the amounts in the far right column for lines 4 t
      "schedule-a.0.line.17_total_itemized_deductions": 14816,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 118000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 118000,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 600,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 118600,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 118600,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 118600,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 102850,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 17541,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 17541,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 17541,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 17541,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 15100,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 15100,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 15100,
      // Line 37 — Amount you owe
      "form-1040.line.37": 2441,
    },
  },
  "schedule-rdp": {
    engineFields: {
      // Part I, Section A, Line 1a. Total amount from federal Form(s) W-2, box 1, A. Taxpayer One
      "schedule-rdp.0.part1_section_a.1a_w2_box_1_wages_col_a": 118000,
      // Line 1a. Total amount from federal Form(s) W-2, box 1, B. Taxpayer Two (taxable amounts fr
      "schedule-rdp.0.part1_section_a.1a_w2_box_1_wages_col_b": 72000,
      // Line 1a. Total amount from federal Form(s) W-2, box 1, D. Adjusted Federal Amounts (using
      "schedule-rdp.0.part1_section_a.1a_w2_box_1_wages_col_d": 190000,
      // Line 1z. Add line 1a through line 1h, A. Taxpayer One (taxable amounts from your original
      "schedule-rdp.0.part1_section_a.1z_total_wages_col_a": 118000,
      // Line 1z. Add line 1a through line 1h, B. Taxpayer Two (taxable amounts from your original
      "schedule-rdp.0.part1_section_a.1z_total_wages_col_b": 72000,
      // Line 1z. Add line 1a through line 1h, D. Adjusted Federal Amounts (using the same rules ap
      "schedule-rdp.0.part1_section_a.1z_total_wages_col_d": 190000,
      // Line 2a. Taxable interest, TP2.
      "schedule-rdp.0.part1_section_a.2a_taxable_interest_tp2": 1500,
      // Line 2b. Taxable interest, A. Taxpayer One (taxable amounts from your original federal ret
      "schedule-rdp.0.part1_section_a.2b_taxable_interest_col_a": 600,
      // Line 2b. Taxable interest, B. Taxpayer Two (taxable amounts from your original federal ret
      "schedule-rdp.0.part1_section_a.2b_taxable_interest_col_b": 2400,
      // Line 2b. Taxable interest, D. Adjusted Federal Amounts (using the same rules applicable to
      "schedule-rdp.0.part1_section_a.2b_taxable_interest_col_d": 3000,
      // Line 10. Total. Combine Section A, line 1z through line 7a, and Section B, line 1 through
      "schedule-rdp.1.part1_section_b.10_total_income_col_a": 118600,
      // Line 10. Total. Combine Section A, line 1z through line 7a, and Section B, line 1 through
      "schedule-rdp.1.part1_section_b.10_total_income_col_b": 74400,
      // Line 10. Total. Combine Section A, line 1z through line 7a, and Section B, line 1 through
      "schedule-rdp.1.part1_section_b.10_total_income_col_d": 193000,
      // Line 27. Total. Subtract line 26 from line 10 in column D. Enter the amount here and on Fo
      "schedule-rdp.1.part1_section_c.27_federal_agi_col_a": 118600,
      // Line 27. Total. Subtract line 26 from line 10 in column D. Enter the amount here and on Fo
      "schedule-rdp.1.part1_section_c.27_federal_agi_col_b": 74400,
      // Line 27. Total. Subtract line 26 from line 10 in column D. Enter the amount here and on Fo
      "schedule-rdp.1.part1_section_c.27_federal_agi_col_d": 193000,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 190000,
      // Line 1a. Column C. Additions. See instructions.
      "schedule-ca.0.line.1a_additions": 3000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 190000,
      // Line 1z. Column C. Additions.
      "schedule-ca.0.line.1z_additions": 3000,
      // Line 2. Taxable interest. Line 2 a.
      "schedule-ca.0.line.2a_federal": 1500,
      // Line 2. Taxable interest. Line 2b. Column A. Federal Amounts.
      "schedule-ca.0.line.2b_federal": 3000,
      // Line 2b. Column B. Subtractions.
      "schedule-ca.0.line.2b_subtractions": 800,
      // Line 2b. Column C. Additions.
      "schedule-ca.0.line.2b_additions": 1500,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 193000,
      // Line 10. Column B. Subtractions.
      "schedule-ca.2.line.b10_subtractions": 800,
      // Line 10. Column C. Additions.
      "schedule-ca.2.line.b10_additions": 4500,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 193000,
      // Line 27. Column B. Subtractions.
      "schedule-ca.3.line.c27_subtractions": 800,
      // Line 27. Column C. Additions.
      "schedule-ca.3.line.c27_additions": 4500,
      // Line 2. Enter amount from federal Form 1040 or 1040-SR, line 11b.
      "schedule-ca.4.page2.medical_agi_line11b": 193000,
      // Line 3. Multiply line 2 by 7.5% (0.075).
      "schedule-ca.4.page2.medical_agi_threshold": 14475,
      // Taxes You Paid. Line 5a. State and local income tax or general sales taxes. Column A. Fede
      "schedule-ca.4.page2.taxes_5a_federal": 8380,
      // Line 5a. Column B. Subtractions.
      "schedule-ca.4.page2.taxes_5a_subtractions": 8380,
      // Line 5b. State and local real estate taxes. Column A. Federal Amounts.
      "schedule-ca.4.page2.taxes_5b_federal": 4800,
      // Line 5d. Add line 5a through line 5c. Column A. Federal Amounts.
      "schedule-ca.4.page2.taxes_5d_federal": 13180,
      // Line 5e. Enter the smaller of line 5d or $40,000 ($20,000 if married filing separately) in
      "schedule-ca.4.page2.taxes_5e_federal": 13180,
      // Line 5e. Column B. Subtractions.
      "schedule-ca.4.page2.taxes_5e_subtractions": 8380,
      // Line 7. Add line 5e and line 6. Column A. Federal Amounts.
      "schedule-ca.4.page2.taxes_7_federal": 13180,
      // Line 7. Column B. Subtractions.
      "schedule-ca.4.page2.taxes_7_subtractions": 8380,
      // Interest You Paid. Line 8a. Home mortgage interest and points reported to you on federal F
      "schedule-ca.4.page2.interest_8a_federal": 12000,
      // Line 8e. Add line 8a through line 8c. Column A. Federal Amounts.
      "schedule-ca.4.page2.interest_8e_federal": 12000,
      // Line 10. Add line 8 e and line 9. Column A. Federal Amounts.
      "schedule-ca.4.page2.interest_10_federal": 12000,
      // Gifts to Charity. Line 11. Gifts by cash or check. Column A. Federal Amounts.
      "schedule-ca.5.page2.charity_11_federal": 2800,
      // Line 14. Add line 11 through line 13. Column A. Federal Amounts.
      "schedule-ca.5.page2.charity_14_federal": 2800,
      // Line 17. Add lines 4, 7, 10, 14, 15, and 16 in columns A, B, and C. Column A. Federal Amou
      "schedule-ca.5.page2.total_itemized_17_federal": 27980,
      // Line 17. Column B. Subtractions.
      "schedule-ca.5.page2.total_itemized_17_subtractions": 8380,
      // Line 18. Total. Combine line 17 column A less column B plus column C.
      "schedule-ca.5.page2.total_itemized_18_combined": 19600,
      // Line 23. Enter amount from federal Form 1040 or 1040-SR, line 11b .
      "schedule-ca.5.page2.job_expenses_23_agi": 193000,
      // Line 24. Multiply line 23 by 2% (0.02). If less than zero, enter 0.
      "schedule-ca.5.page2.job_expenses_24_threshold": 3860,
      // Line 26. Total Itemized Deductions. Add line 18 and line 25.
      "schedule-ca.5.page2.total_itemized_26": 19600,
      // Line 28. Combine line 26 and line 27.
      "schedule-ca.5.page2.total_itemized_28": 19600,
      // Line 29. Is your federal adjusted gross income (Form 540, line 13) more than the amount sh
      "schedule-ca.5.page2.total_itemized_29": 19600,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 19600,
    },
    // Part II's box: itemized for California, not on Reanne's federal return.
    renderedChecked: ["schedule-ca.4.page2.itemize_ca_not_federal"],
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
      "form-540.line.12_state_wages": 193000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 193000,
      // Line 14. California adjustments – subtractions. Enter the amount from Schedule CA (540), P
      "form-540.line.14_ca_adjustments_subtractions": 800,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 192200,
      // Line 16. California adjustments – additions. Enter the amount from Schedule CA (540), Part
      "form-540.line.16_ca_adjustments_additions": 4500,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 196700,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 19600,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 177100,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 9348,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 306,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 9042,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 9042,
      // Line 48. Subtract line 47 from line 35. If less than zero, enter 0.
      "form-540.line.48_tax_after_credits": 9042,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 9042,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 6100,
      // Line 72. 2025 California estimated tax and other payments. See instructions.
      "form-540.line.72_ca_estimated_tax_payments": 1000,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 7100,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 7100,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 7100,
      // Line 100. Tax due. If line 95 is less than line 64, subtract line 95 from line 64.
      "form-540.line.100_tax_due": 1942,
      // Amount You Owe. Line 111. Amount You Owe. If you do not have an amount on line 99, add lin
      "form-540.line.111_amount_you_owe": 1942,
      // Line 114. Total amount due. See instructions. Enclose, but do not staple, any payment.
      "form-540.line.114_total_amount_due": 1942,
    },
    // The California status (married/RDP filing jointly) and its box: it differs from the federal single.
    renderedChecked: [
      "form-540.header.filing_status",
      "form-540.header.ca_filing_status_differs_from_federal",
    ],
    // The other partner is the spouse/RDP on the joint California return.
    renderedText: {
      "form-540.header.first_name": "Reanne",
      "form-540.header.spouse_first_name": "Kirstian",
      "form-540.header.spouse_last_name": "Dalewyn",
      "form-540.header.spouse_ssn": "400000842",
    },
  },
};

export function reanneExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
