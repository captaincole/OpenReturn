/*
 * adelorna — LOCKED expected values, drafted from the engine's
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
  "schedule-1-a": {
    engineFields: {
      // Line 1 — Enter the amount from Form 1040, 1040-SR, or 1040-NR, line 11b
      "schedule-1-a.0.line.1_agi_form_1040": 85956,
      // Line 3 — Add lines 1 and 2e
      "schedule-1-a.0.line.3_modified_agi": 85956,
      // Line 31 — Enter the amount from line 3
      "schedule-1-a.1.line.31_magi_from_line_3": 85956,
      // Line 32 — Enter $75,000 ($150,000 if married filing jointly)
      "schedule-1-a.1.line.32_senior_threshold": 150000,
      // Line 33 — Subtract line 32 from line 31. If zero or less, enter $6,000 on line 35
      "schedule-1-a.1.line.33_magi_over_threshold": -64044,
      // Line 35 — Subtract line 34 from $6,000. If zero or less, enter -0-
      "schedule-1-a.1.line.35_senior_amount_per_person": 6000,
      // Line 36b — If you are married filing jointly, your spouse has a valid social security numb
      "schedule-1-a.1.line.36b_senior_deduction_spouse": 6000,
      // Line 37 — Enhanced deduction for seniors. Add lines 36a and 36b
      "schedule-1-a.1.line.37_enhanced_senior_deduction": 6000,
      // Line 38 — Add lines 13, 21, 30, and 37
      "schedule-1-a.1.line.38_total_additional_deductions": 6000,
    },
  },
  "schedule-8812": {
    engineFields: {
      // Line 1 — Enter the amount from line 11a of your Form 1040, 1040-SR, or 1040-NR
      "schedule-8812.0.line.1_form_1040_line_11a": 85956,
      // Line 3 — Add lines 1 and 2d
      "schedule-8812.0.line.3_modified_agi": 85956,
      // Line 4 — Number of qualifying children under age 17 with the required social security numb
      "schedule-8812.0.line.4_qualifying_children_under_17": 2,
      // Line 5 — Multiply line 4 by $2,200
      "schedule-8812.0.line.5_qualifying_children_times_2200": 4400,
      // Line 8 — Add lines 5 and 7
      "schedule-8812.0.line.8_total_credit_before_limit": 4400,
      // Line 9 — Enter the amount shown below for your filing status. Married filing jointly—$400,
      "schedule-8812.0.line.9_filing_status_threshold": 400000,
      // Line 12 — Is the amount on line 8 more than the amount on line 11? Yes. Subtract line 11 f
      "schedule-8812.0.line.12_credit_after_phaseout": 4400,
      // Line 13 — Enter the amount from Credit Limit Worksheet A
      "schedule-8812.0.line.13_credit_limit_worksheet_a": 5046,
      // Line 14 — Enter the smaller of line 12 or line 13. This is your child tax credit and credi
      "schedule-8812.0.line.14_child_tax_credit_and_other_dependents": 4400,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 70400,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 70400,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 506,
      // Line 3a — Qualified dividends
      "form-1040.line.3a": 400,
      // Line 3b — Ordinary dividends
      "form-1040.line.3b": 640,
      // Line 5a — Pensions and annuities
      "form-1040.line.5a": 14000,
      // Line 5b — Taxable amount
      "form-1040.line.5b": 14000,
      // Line 7a — Capital gain or (loss). Attach Schedule D if required
      "form-1040.line.7a": 410,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 85956,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 85956,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 85956,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 33100,
      // Line 13b — Additional deductions from Schedule 1-A, line 38
      "form-1040.line.13b": 6000,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 39100,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 46856,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 5046,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 5046,
      // Line 19 — Child tax credit or credit for other dependents from Schedule 8812
      "form-1040.line.19": 4400,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 4400,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 646,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 646,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 5100,
      // Line 25b — Federal income tax withheld from Form(s) 1099
      "form-1040.line.25b": 1400,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 6500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 6500,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 5854,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 5854,
    },
  },
  "form-540-2ez": {
    engineFields: {
      // Exemptions. Line 7 . Senior: If you (or your spouse or Registered Domestic Partner) are 65
      "form-540-2ez.1.line.7_senior_exemption_count": 1,
      // Line 8 . Dependents: (Do not include yourself or your spouse or Registered Domestic Partne
      "form-540-2ez.1.line.8_dependent_exemption_count": 2,
      // Taxable Income and Credits. Line 9 . Total wages (federal Form W-2, box 16) . See instruct
      "form-540-2ez.1.line.9_total_wages": 70400,
      // Line 10 . Total interest income (federal Form 1099-INT, box 1) . See instructions.
      "form-540-2ez.1.line.10_total_interest_income": 386,
      // Line 11 . Total dividend income (federal Form 1099-DIV, box 1a). See instructions.
      "form-540-2ez.1.line.11_total_dividend_income": 640,
      // Line 12 . Total pension income.
      "form-540-2ez.1.line.12_total_pension_income": 14000,
      // Line 12 . See instructions. Taxable amount.
      "form-540-2ez.1.line.12_taxable_pension_amount": 14000,
      // Line 13 . Total capital gains distributions from mutual funds (federal Form 1099-DIV, box
      "form-540-2ez.1.line.13_capital_gains_distributions": 410,
      // Line 16 . Add line 9, line 10, line 11, line 12, and line 13.
      "form-540-2ez.1.line.16_total_income": 85836,
      // Line 17 . Using the 2EZ Table for your filing status, enter the tax for the amount on line
      "form-540-2ez.1.line.17_tax_from_2ez_table": 448,
      // Line 18 . Senior exemption. See instructions. If you are 65 or older and entered 1 in the
      "form-540-2ez.1.line.18_senior_exemption_amount": 153,
      // Line 19 . Nonrefundable renter’s credit. See instructions.
      "form-540-2ez.1.line.19_renters_credit": 120,
      // Line 20 . Credits. Add line 18 and line 19.
      "form-540-2ez.1.line.20_total_credits": 273,
      // Line 21 . Tax. Subtract line 20 from line 17 . If zero or less, enter 0.
      "form-540-2ez.1.line.21_tax_after_credits": 175,
      // Line 22 . Total tax withheld (federal Form W-2, box 17 or federal Form 1099-R, box 14).
      "form-540-2ez.1.line.22_total_tax_withheld": 1750,
      // Line 25 . Total payments. Add line 22, line 23a, line 23b, and line 23c.
      "form-540-2ez.1.line.25_total_payments": 1750,
      // Use Tax Line 26 . Use tax. Do not leave blank. See instructions. Whole dollars only.
      "form-540-2ez.1.line.26_use_tax": 14,
      // Overpaid Tax or Tax Due. Line 28 . Payments balance. If line 25 is more than line 26, subt
      "form-540-2ez.2.line.28_payments_balance": 1736,
      // Line 30 . Payments after Individual Shared Responsibility Penalty. If line 28 is more than
      "form-540-2ez.2.line.30_payments_after_isr_penalty": 1736,
      // Line 32 . Overpaid tax. If line 30 is more than line 21, subtract line 21 from line 30.
      "form-540-2ez.2.line.32_overpaid_tax": 1561,
      // Code 405 . California Breast Cancer Research Voluntary Tax Contribution Fund.
      "form-540-2ez.2.line.contrib_405_breast_cancer_research_fund": 20,
      // Code 423 . State Parks Protection Fund/Parks Pass Purchase.
      "form-540-2ez.2.line.contrib_423_state_parks_protection_fund": 195,
      // Line 34 . Add amounts in code 400 through code 449 . This is your total contribution.
      "form-540-2ez.3.line.34_total_contributions": 215,
      // Direct Deposit (Refund Only). Line 36 . REFUND OR NO AMOUNT DUE. Subtract line 34 from lin
      "form-540-2ez.3.line.36_refund_or_no_amount_due": 1346,
      // Line 37. First Account Direct deposit amount.
      "form-540-2ez.3.line.37_direct_deposit_amount": 500,
      // Line 38. Second Account. Direct deposit amount.
      "form-540-2ez.3.line.38_secondary_direct_deposit_amount": 846,
    },
  },
};

export function adelornaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
