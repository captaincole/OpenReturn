/*
 * kerene — LOCKED expected values, drafted from the engine's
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
  "form-8853": {
    engineFields: {
      // Line 6a — Total distributions you and your spouse received in 2025 from all Archer MSAs
      "form-8853.0.line.6a_total_archer_msa_distributions": 2500,
      // Line 6c — Subtract line 6b from line 6a
      "form-8853.0.line.6c_net_distributions": 2500,
      // Line 7 — Unreimbursed qualified medical expenses
      "form-8853.0.line.7_archer_qualified_medical_expenses": 900,
      // Line 8 — Taxable Archer MSA distributions. Subtract line 7 from line 6c. If zero or less,
      "form-8853.0.line.8_taxable_archer_msa_distributions": 1600,
      // Line 9b — Additional 20% tax. Enter 20% (0.20) of the distributions included on line 8 tha
      "form-8853.0.line.9b_additional_20_tax": 320,
    },
  },
  "form-5329": {
    engineFields: {
      // Line 1 — Early distributions includible in income
      "form-5329.0.line.1_early_distributions_in_income": 13000,
      // Line 2 — Early distributions included on line 1 that are not subject to the additional tax
      "form-5329.0.line.2_early_distributions_not_subject": 1800,
      // Line 3 — Amount subject to additional tax. Subtract line 2 from line 1
      "form-5329.0.line.3_amount_subject_to_tax": 11200,
      // Line 4 — Additional tax. Enter 10% (0.10) of line 3
      "form-5329.0.line.4_additional_tax_early_distributions": 1570,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 8e — Income from Form 8853
      "schedule-1.0.line.8e": 1600,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 1600,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 1600,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 8 — Additional tax on IRAs or other tax-favored accounts. Attach Form 5329 if require
      "schedule-2.0.line.8_additional_tax_iras_tax_favored_accounts": 1570,
      // Line 17e — Additional tax on Archer MSA distributions. Attach Form 8853
      "schedule-2.1.line.17e_additional_tax_archer_msa_distributions": 320,
      // Line 18 — Total additional taxes. Add lines 17a through 17z
      "schedule-2.1.line.18_total_additional_taxes": 320,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 1890,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 84000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 84000,
      // Line 4a — IRA distributions
      "form-1040.line.4a": 3000,
      // Line 4b — Taxable amount
      "form-1040.line.4b": 3000,
      // Line 5a — Pensions and annuities
      "form-1040.line.5a": 10000,
      // Line 5b — Taxable amount
      "form-1040.line.5b": 10000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 1600,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 98600,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 98600,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 98600,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 82850,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 13147,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 13147,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 13147,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 1890,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 15037,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 9800,
      // Line 25b — Federal income tax withheld from Form(s) 1099
      "form-1040.line.25b": 2300,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 12100,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 12100,
      // Line 37 — Amount you owe
      "form-1040.line.37": 2937,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 84000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 84000,
      // Line 4. I R A distributions. See instructions. Line 4 a.
      "schedule-ca.0.line.4a_federal": 3000,
      // Line 4. I R A distributions. Line 4b. Column A. Federal Amounts.
      "schedule-ca.0.line.4b_federal": 3000,
      // Line 5. Pensions and annuities. See instructions. Line 5 a.
      "schedule-ca.0.line.5a_federal": 10000,
      // Line 5. Pensions and annuities. Line 5b. Column A. Federal Amounts.
      "schedule-ca.0.line.5b_federal": 10000,
      // Line 8e. Income from federal Form 8853. Column A. Federal Amounts.
      "schedule-ca.1.line.b8e_federal": 1600,
      // Line 9 a. Total other income. Add line 8a through line 8z. Column A. Federal Amounts.
      "schedule-ca.2.line.b9a_federal": 1600,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 98600,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 98600,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 5706,
    },
  },
  "form-3805p": {
    engineFields: {
      // Part 1 Additional Tax on Early Distributions. Line 1 . Early distributions included in inc
      "form-3805p.0.part1.line_1_early_distributions_in_income": 13000,
      // Line 2 . Enter dollar amount.
      "form-3805p.0.part1.line_2_distributions_not_subject_to_tax": 1800,
      // Line 3 . Amount subject to additional tax. Subtract line 2 from line 1* If any part of the
      "form-3805p.0.part1.line_3_amount_subject_to_additional_tax": 11200,
      // Line 4 . Tax due. Multiply line 3 by 2½% (.025). Enter the amount here and include this am
      "form-3805p.0.part1.line_4_early_distribution_tax_due": 385,
      // Part 3 . Additional Tax on Distributions from Archer and Medicare Advantage Medical Saving
      "form-3805p.0.part3.line_9_taxable_archer_msa_distribution": 1600,
      // Line 10 b. Otherwise, multiply line 9 by 12.5% (.125). Enter the amount here and include t
      "form-3805p.0.part3.line_10b_archer_msa_tax_due": 200,
    },
    // Line 2's exception number prints as two digits.
    renderedText: { "form-3805p.0.part1.line_2_exception_number": "05" },
    /*
     * Part II: no Coverdell ESA, QTP or ABLE amount (her stated no). Line 11: no
     * Medicare Advantage MSA. The signature area: the form goes with Form 540.
     */
    renderedBlank: [
      "form-3805p.0.part2.line_5_education_able_distributions_in_income",
      "form-3805p.0.part2.line_6_distributions_not_subject_to_tax",
      "form-3805p.0.part2.line_7_amount_subject_to_additional_tax",
      "form-3805p.0.part2.line_8_education_able_tax_due",
      "form-3805p.0.part3.line_11_medicare_advantage_msa_tax_due",
      "form-3805p.0.signing.date_signed",
      "form-3805p.0.signing.preparer_ptin",
      "form-3805p.0.signing.preparer_firm_name_and_address",
      "form-3805p.0.signing.preparer_firm_ein",
    ],
  },
  "form-540": {
    engineFields: {
      // Exemptions. For line 7, line 8, line 9, and line 10: Multiply the number you enter in the
      "form-540.line.7_personal_exemption_count": 1,
      // Multiply the number you put in the line 7 box by $153. Enter this number into this field.
      "form-540.line.7_personal_exemption_amount": 153,
      // Line 11. Exemption amount: Add line 7 through line 10. Transfer this amount to line 32. Wh
      "form-540.line.11_total_exemption_amount": 153,
      // Taxable Income. Line 12. State wages from your federal Form or Forms W-2, box 16 .
      "form-540.line.12_state_wages": 84000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 98600,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 98600,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 98600,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 92894,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 5078,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 153,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 4925,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 4925,
      // Line 48. Subtract line 47 from line 35. If less than zero, enter 0.
      "form-540.line.48_tax_after_credits": 4925,
      // Line 63. Other taxes and credit recapture. See instructions.
      "form-540.line.63_other_taxes_credit_recapture": 585,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 5510,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 4400,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 4400,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 4400,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 4400,
      // Line 100. Tax due. If line 95 is less than line 64, subtract line 95 from line 64.
      "form-540.line.100_tax_due": 1110,
      // Amount You Owe. Line 111. Amount You Owe. If you do not have an amount on line 99, add lin
      "form-540.line.111_amount_you_owe": 1110,
      // Line 114. Total amount due. See instructions. Enclose, but do not staple, any payment.
      "form-540.line.114_total_amount_due": 1110,
    },
  },
};

export function kereneExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
