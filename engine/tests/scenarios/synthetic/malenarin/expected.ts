/*
 * malenarin — LOCKED expected values, drafted from the engine's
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
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 52000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 52000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 52000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 52000,
      // Line 8 — Advertising
      "schedule-c.0.line.8": 3000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 5000,
      // Line 24a — Travel and meals: Travel
      "schedule-c.0.line.24a": 4000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 12000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 40000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 40000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 40000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 40000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 36940,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 36940,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 36940,
      // Line 8a — Total social security wages and tips (total of boxes 3 and 7 on Form(s) W-2) and
      "schedule-se.0.line.8a": 24000,
      // Line 8d — Add lines 8a, 8b, and 8c
      "schedule-se.0.line.8d": 24000,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 152100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 4581,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 1071,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 5652,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 2826,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 2a — Alimony received
      "schedule-1.0.line.2a": 4800,
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 40000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 44800,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 2826,
      // Line 16 — Self-employed SEP, SIMPLE, and qualified plans
      "schedule-1.1.line.16": 5000,
      // Line 17 — Self-employed health insurance deduction
      "schedule-1.1.line.17": 4800,
      // Line 18 — Penalty on early withdrawal of savings
      "schedule-1.1.line.18": 180,
      // Line 19a — Alimony paid
      "schedule-1.1.line.19a": 12000,
      // Line 20 — IRA deduction
      "schedule-1.1.line.20": 7000,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 31806,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 5652,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 5652,
    },
  },
  "form-8880": {
    engineFields: {
      // Line 1, column (a) You — Traditional and Roth IRA contributions, and ABLE account contribu
      "form-8880.0.line.1_ira_able_contributions_col_a": 7000,
      // Line 3, column (a) You — Add lines 1 and 2
      "form-8880.0.line.3_total_contributions_col_a": 7000,
      // Line 4, column (a) You — Certain distributions received after 2022 and before the due date
      "form-8880.0.line.4_certain_distributions_col_a": 6000,
      // Line 5, column (a) You — Subtract line 4 from line 3. If zero or less, enter -0-
      "form-8880.0.line.5_contributions_less_distributions_col_a": 1000,
      // Line 6, column (a) You — In each column, enter the smaller of line 5 or $2,000
      "form-8880.0.line.6_smaller_of_line_5_or_2000_col_a": 1000,
      // Line 7 — Add the amounts on line 6
      "form-8880.0.line.7_total_line_6": 1000,
      // Line 8 — Enter the amount from Form 1040, 1040-SR, or 1040-NR, line 11a
      "form-8880.0.line.8_adjusted_gross_income": 44244,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 27374,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 27374,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 27374,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 5475,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 5475,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 28494,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 28494,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 5699,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 5475,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 24000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 24000,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 1250,
      // Line 5a — Pensions and annuities
      "form-1040.line.5a": 6000,
      // Line 5b — Taxable amount
      "form-1040.line.5b": 6000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 44800,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 76050,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 31806,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 44244,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 44244,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 5475,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 21225,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 23019,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 2525,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 2525,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 2525,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 5652,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 8177,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 1900,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 1900,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 1900,
      // Line 37 — Amount you owe
      "form-1040.line.37": 6277,
    },
  },
  "schedule-ca-540nr": {
    engineFields: {
      // Line 6 . The number of days I spent in California for any purpose was. Yourself: Enter the
      "schedule-ca-540nr.0.part1.6_days_in_ca_yourself": 92,
      // Part Two. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca-540nr.0.line.1a_federal": 24000,
      // Line 1a. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.0.line.1a_total_ca_law": 24000,
      // Line 1a. Column E. California Amounts (income earned or received as a California resident
      "schedule-ca-540nr.0.line.1a_ca_amounts": 9600,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca-540nr.0.line.1z_federal": 24000,
      // Line 1z. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.0.line.1z_total_ca_law": 24000,
      // Line 1z. Column E. California Amounts.
      "schedule-ca-540nr.0.line.1z_ca_amounts": 9600,
      // Line 2b. Column A. Federal Amounts.
      "schedule-ca-540nr.0.line.2b_federal": 1250,
      // Line 2b. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.0.line.2b_total_ca_law": 1250,
      // Line 5 . Pensions and annuities. See instructions. Line 5a. Amount.
      "schedule-ca-540nr.0.line.5a_federal": 6000,
      // Line 5b. Column A. Federal Amounts .
      "schedule-ca-540nr.0.line.5b_federal": 6000,
      // Line 5b. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.0.line.5b_total_ca_law": 6000,
      // Line 2a. Alimony received. Column A. Federal Amounts.
      "schedule-ca-540nr.0.line.b2a_federal": 4800,
      // Line 2a. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.0.line.b2a_total_ca_law": 4800,
      // Section B. Additional Income. Line 3. Business income or (loss). Column A. Federal Amounts
      "schedule-ca-540nr.1.line.b3_federal": 40000,
      // Line 3. Column D. Total Amounts Using California Law As If You Were a California Resident.
      "schedule-ca-540nr.1.line.b3_total_ca_law": 40000,
      // Line 3. Column E. California Amounts.
      "schedule-ca-540nr.1.line.b3_ca_amounts": 16000,
      // Line 10 . Total. Add Section A, line 1z through line 7a, and Section B, line 1 through lin
      "schedule-ca-540nr.2.line.b10_federal": 76050,
      // Line 10 . Column D. Total Amounts Using California Law As If You Were a California Residen
      "schedule-ca-540nr.2.line.b10_total_ca_law": 76050,
      // Line 10 . Column E. California Amounts.
      "schedule-ca-540nr.2.line.b10_ca_amounts": 25600,
      // Line 15 . Deductible part of self-employment tax. See instructions. Column A. Federal Amou
      "schedule-ca-540nr.2.line.c15_federal": 2826,
      // Line 15 . Column D. Total Amounts Using California Law As If You Were a California Residen
      "schedule-ca-540nr.2.line.c15_total_ca_law": 2826,
      // Line 15 . Column E. California Amounts.
      "schedule-ca-540nr.2.line.c15_ca_amounts": 1130,
      // Line 16 . Self-employed S E P, SIMPLE, and qualified plans. Column A. Federal Amounts.
      "schedule-ca-540nr.2.line.c16_federal": 5000,
      // Line 16 . Column D. Total Amounts Using California Law As If You Were a California Residen
      "schedule-ca-540nr.2.line.c16_total_ca_law": 5000,
      // Line 16 . Column E. California Amounts.
      "schedule-ca-540nr.2.line.c16_ca_amounts": 2000,
      // Line 17 . Self-employed health insurance deduction. See instructions. Column A. Federal Am
      "schedule-ca-540nr.2.line.c17_federal": 4800,
      // Line 17 . Column D. Total Amounts Using California Law As If You Were a California Residen
      "schedule-ca-540nr.2.line.c17_total_ca_law": 4800,
      // Line 17 . Column E. California Amounts.
      "schedule-ca-540nr.2.line.c17_ca_amounts": 1920,
      // Line 18 . Penalty on early withdrawal of savings. Column A. Federal Amounts.
      "schedule-ca-540nr.2.line.c18_federal": 180,
      // Line 18 . Column D. Total Amounts Using California Law As If You Were a California Residen
      "schedule-ca-540nr.2.line.c18_total_ca_law": 180,
      // Line 19a. Alimony paid. Column A. Federal Amounts.
      "schedule-ca-540nr.2.line.c19a_federal": 12000,
      // Line 19a. Column D. Total Amounts Using California Law As If You Were a California Residen
      "schedule-ca-540nr.2.line.c19a_total_ca_law": 12000,
      // Line 19a. Column E. California Amounts.
      "schedule-ca-540nr.2.line.c19a_ca_amounts": 2891,
      // Line 20 . I R A deduction. Column A. Federal Amounts.
      "schedule-ca-540nr.2.line.c20_federal": 7000,
      // Line 20 . Column D. Total Amounts Using California Law As If You Were a California Residen
      "schedule-ca-540nr.2.line.c20_total_ca_law": 7000,
      // Line 20 . Column E. California Amounts.
      "schedule-ca-540nr.2.line.c20_ca_amounts": 7000,
      // Line 26. Add line 11 through line 23 and line 25 in each column, A through E. Column A. Fe
      "schedule-ca-540nr.3.line.c26_federal": 31806,
      // Line 26. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.3.line.c26_total_ca_law": 31806,
      // Line 26. Column E. California Amounts.
      "schedule-ca-540nr.3.line.c26_ca_amounts": 14941,
      // Line 27. Total. Subtract line 26 from line 10 in each column, A through E. See instruction
      "schedule-ca-540nr.3.line.c27_federal": 44244,
      // Line 27. Column D. Total Amounts Using California Law As If You Were a California Resident
      "schedule-ca-540nr.3.line.c27_total_ca_law": 44244,
      // Line 27. Column E. California Amounts.
      "schedule-ca-540nr.3.line.c27_ca_amounts": 10659,
      // Line 30 . Enter the larger of the amount on line 29 or your standard deduction shown below
      "schedule-ca-540nr.4.part3.30_itemized_or_standard_deduction": 5706,
      // Part Four. California Taxable Income. Line 1 . California Adjusted Gross Income (A G I). E
      "schedule-ca-540nr.4.part4.1_california_agi": 10659,
      // Line 2 . Enter your deductions from line 30 .
      "schedule-ca-540nr.4.part4.2_deductions_from_line_30": 5706,
      // Line 4 . California Itemized/Standard Deductions. Multiply line 2 by the percentage on lin
      "schedule-ca-540nr.4.part4.4_california_deductions_prorated": 1375,
      // Line 5 . California Taxable Income. Subtract line 4 from line 1 . Transfer this amount to
      "schedule-ca-540nr.4.part4.5_california_taxable_income": 9284,
    },
  },
  "form-540nr": {
    engineFields: {
      // Exemptions. Line 7. Personal: If you checked box 1, 3, or 4 above, enter 1 in the box. If
      "form-540nr.0.line.7_personal_exemption_count": 1,
      // Multiply the number you put in the line 7 box by $153. Enter this number into this field.
      "form-540nr.0.line.7_personal_exemption_amount": 153,
      // Line 11. Exemption amount: Add line 7 through line 10.
      "form-540nr.1.line.11_total_exemption_amount": 153,
      // Total Taxable Income. Line 12. Total California wages from your federal Form or Forms W-2,
      "form-540nr.1.line.12_state_wages": 9600,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040, 1040-S R, or
      "form-540nr.1.line.13_federal_agi": 44244,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540nr.1.line.15_agi_before_additions": 44244,
      // Line 17. Adjusted gross income from all sources. Combine line 15 and line 16.
      "form-540nr.1.line.17_agi_all_sources": 44244,
      // Line 18. Enter the larger of: Your California itemized deductions from Schedule CA (540 N
      "form-540nr.1.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your total taxable income. If less than ze
      "form-540nr.1.line.19_total_taxable_income": 38538,
      // Line 31. Tax amount.
      "form-540nr.1.line.31_tax_amount": 904,
      // Line 32. California adjusted gross income from Schedule CA (540 N R), Part 4, line 1.
      "form-540nr.1.line.32_ca_agi": 10659,
      // Line 35. California Taxable Income from Schedule CA (540 N R), Part 4, line 5.
      "form-540nr.1.line.35_ca_taxable_income": 9284,
      // Line 37. California Tax Before Exemption Credits. Multiply line 35 by line 36.
      "form-540nr.1.line.37_ca_tax_before_exemption_credits": 218,
      // Line 39. California Prorated Exemption Credits. Multiply line 11 by line 38. If the amount
      "form-540nr.1.line.39_ca_prorated_exemption_credits": 37,
      // Line 40. California Regular Tax Before Credits. Subtract line 39 from line 37. If less tha
      "form-540nr.1.line.40_ca_regular_tax_before_credits": 181,
      // Line 42. Add line 40 and line 41.
      "form-540nr.1.line.42_tax_before_special_credits": 181,
      // Line 63. Subtract line 62 from line 42. If less than zero, enter 0.
      "form-540nr.2.line.63_tax_after_credits": 181,
      // Line 74. Add line 63, line 71, line 72, and line 73. This is your total tax.
      "form-540nr.2.line.74_total_tax": 181,
      // Payments. Line 81. California income tax withheld. See instructions.
      "form-540nr.2.line.81_ca_income_tax_withheld": 210,
      // Line 88. Add line 81 through line 87. These are your total payments. See instructions.
      "form-540nr.2.line.88_total_payments": 210,
      // Overpaid Tax or Tax Due. Line 92. Payments after Individual Shared Responsibility Penalty.
      "form-540nr.2.line.92_payments_after_isr_penalty": 210,
      // Line 101. Overpaid tax. If line 92 is more than line 74, subtract line 74 from line 92.
      "form-540nr.2.line.101_overpaid_tax": 29,
      // Line 103. Overpaid tax available this year. Subtract line 102 from line 101.
      "form-540nr.2.line.103_overpaid_tax_available": 29,
      // Refund and Direct Deposit. Line 125. Refund or no amount due. Subtract line 120 from line
      "form-540nr.4.line.125_refund_or_no_amount_due": 29,
    },
  },
};

export function malenarinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
