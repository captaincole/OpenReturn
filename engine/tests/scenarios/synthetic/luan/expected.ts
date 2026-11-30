/*
 * luan — LOCKED expected values, drafted from the engine's
 * output on 2026-11-30 (scripts/draftExpected.ts).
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
  "form-4137": {
    engineFields: {
      // Line 1, row A, column (c) — Total cash and charge tips you received (including unreported
      "form-4137.0.line.1_row_a_employer_tips_col_c": 23981,
      // Line 1, row A, column (d) — Total cash and charge tips you reported to your employer
      "form-4137.0.line.1_row_a_employer_tips_col_d": 21350,
      // Line 2 — Total cash and charge tips you received in 2025. Add the amounts from line 1, col
      "form-4137.0.line.2_total_tips_received": 23981,
      // Line 3 — Total cash and charge tips you reported to your employer(s) in 2025. Add the amou
      "form-4137.0.line.3_total_tips_reported": 21350,
      // Line 4 — Subtract line 3 from line 2
      "form-4137.0.line.4_unreported_tips": 2631,
      // Line 6 — Unreported tips subject to Medicare tax. Subtract line 5 from line 4
      "form-4137.0.line.6_tips_subject_medicare_tax": 2631,
      // Line 8 — Total social security wages and social security tips (total of your Form(s) W-2,
      "form-4137.0.line.8_social_security_wages_tips": 64800,
      // Line 9 — Subtract line 8 from line 7. If line 8 is more than line 7, enter -0-
      "form-4137.0.line.9_remaining_social_security_base": 111300,
      // Line 10 — Unreported tips subject to social security tax. Enter the smaller of line 6 or l
      "form-4137.0.line.10_tips_subject_social_security_tax": 2631,
      // Line 11 — Multiply line 10 by 0.062 (social security tax rate)
      "form-4137.0.line.11_social_security_tax": 163,
      // Line 12 — Multiply line 6 by 0.0145 (Medicare tax rate)
      "form-4137.0.line.12_medicare_tax": 38,
      // Line 13 — Add lines 11 and 12
      "form-4137.0.line.13_total_tax_unreported_tips": 201,
    },
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 41600,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 41600,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 41600,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 41600,
      // Line 8 — Advertising
      "schedule-c.0.line.8": 860,
      // Line 18 — Office expense
      "schedule-c.0.line.18": 495,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 2140,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 1150,
      // Line 16b — Interest: Other
      "schedule-c.0.line.16b": 613,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 5258,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 36342,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 36342,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 36342,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 36342,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 33562,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 33562,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 33562,
      // Line 8a — Total social security wages and tips (total of boxes 3 and 7 on Form(s) W-2) and
      "schedule-se.0.line.8a": 64800,
      // Line 8b — Unreported tips subject to social security tax from Form 4137, line 10
      "schedule-se.0.line.8b": 2631,
      // Line 8d — Add lines 8a, 8b, and 8c
      "schedule-se.0.line.8d": 67431,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 108669,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 4162,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 973,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 5135,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 2568,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 36342,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 36342,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 2568,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 2568,
    },
  },
  "schedule-1-a": {
    engineFields: {
      // Line 1 — Enter the amount from Form 1040, 1040-SR, or 1040-NR, line 11b
      "schedule-1-a.0.line.1_agi_form_1040": 313605,
      // Line 3 — Add lines 1 and 2e
      "schedule-1-a.0.line.3_modified_agi": 313605,
      // Line 4a — Enter qualified tips included on Form W-2, box 7
      "schedule-1-a.0.line.4a_tips_form_w2_box_7": 21350,
      // Line 4b — Qualified tips included on Form 4137, line 1, row A, column (c). If Form 4137 is
      "schedule-1-a.0.line.4b_tips_form_4137": 23981,
      // Line 4c — If you only received qualified tips as an employee with respect to employment wi
      "schedule-1-a.0.line.4c_employee_qualified_tips": 23981,
      // Line 5 — Qualified tips received in the course of a trade or business (included in Form 10
      "schedule-1-a.0.line.5_business_qualified_tips": 2640,
      // Line 6 — Add lines 4c and 5
      "schedule-1-a.0.line.6_total_qualified_tips": 26621,
      // Line 7 — Enter the smaller of the amount on line 6 or $25,000
      "schedule-1-a.0.line.7_tips_capped_25000": 25000,
      // Line 8 — Enter the amount from line 3
      "schedule-1-a.0.line.8_modified_agi_tips": 313605,
      // Line 9 — Enter $150,000 ($300,000 if married filing jointly)
      "schedule-1-a.0.line.9_tips_magi_threshold": 300000,
      // Line 10 — Subtract line 9 from line 8. If zero or less, enter the amount from line 7 on li
      "schedule-1-a.0.line.10_tips_magi_excess": 13605,
      // Line 11 — Divide line 10 by $1,000. If the resulting number isn't a whole number, decrease
      "schedule-1-a.0.line.11_tips_excess_thousands": 13,
      // Line 12 — Multiply line 11 by $100
      "schedule-1-a.0.line.12_tips_phaseout_reduction": 1300,
      // Line 13 — Qualified tips deduction. Subtract line 12 from line 7. If zero or less, enter -
      "schedule-1-a.0.line.13_qualified_tips_deduction": 23700,
      // Line 14a — Qualified overtime compensation included in Form W-2, box 1
      "schedule-1-a.0.line.14a_overtime_form_w2_box_1": 12750,
      // Line 14c — Add lines 14a and 14b
      "schedule-1-a.0.line.14c_total_qualified_overtime": 12750,
      // Line 15 — Enter the smaller of the amount on line 14c or $12,500 ($25,000 if married filin
      "schedule-1-a.0.line.15_overtime_capped": 12750,
      // Line 16 — Enter the amount from line 3
      "schedule-1-a.0.line.16_modified_agi_overtime": 313605,
      // Line 17 — Enter $150,000 ($300,000 if married filing jointly)
      "schedule-1-a.0.line.17_overtime_magi_threshold": 300000,
      // Line 18 — Subtract line 17 from line 16. If zero or less, enter the amount from line 15 on
      "schedule-1-a.0.line.18_overtime_magi_excess": 13605,
      // Line 19 — Divide line 18 by $1,000. If the resulting number isn't a whole number, decrease
      "schedule-1-a.0.line.19_overtime_excess_thousands": 13,
      // Line 20 — Multiply line 19 by $100
      "schedule-1-a.0.line.20_overtime_phaseout_reduction": 1300,
      // Line 21 — Qualified overtime compensation deduction. Subtract line 20 from line 15. If zer
      "schedule-1-a.0.line.21_qualified_overtime_deduction": 11450,
      // Line 22a — Interest for this loan: (iii) Schedule 1-A
      "schedule-1-a.1.line.22a_interest_schedule_1a_col_iii": 3120,
      // Line 22b — Interest for this loan: (ii) Deducted on Schedule C, Schedule E, or Schedule F
      "schedule-1-a.1.line.22b_interest_deducted_elsewhere_col_ii": 613,
      // Line 22b — Interest for this loan: (iii) Schedule 1-A
      "schedule-1-a.1.line.22b_interest_schedule_1a_col_iii": 1838,
      // Line 23 — Add lines 22a and 22b, column (iii)
      "schedule-1-a.1.line.23_total_car_loan_interest": 4958,
      // Line 24 — Enter the smaller of the amount on line 23 or $10,000
      "schedule-1-a.1.line.24_car_interest_capped": 4958,
      // Line 25 — Enter the amount from line 3
      "schedule-1-a.1.line.25_magi_from_line_3": 313605,
      // Line 26 — Enter $100,000 ($200,000 if married filing jointly)
      "schedule-1-a.1.line.26_car_interest_threshold": 200000,
      // Line 27 — Subtract line 26 from line 25
      "schedule-1-a.1.line.27_magi_over_threshold": 113605,
      // Line 28 — Divide line 27 by $1,000. If the resulting number isn't a whole number, increase
      "schedule-1-a.1.line.28_thousands_over_threshold": 114,
      // Line 29 — Multiply line 28 by $200
      "schedule-1-a.1.line.29_car_interest_phaseout": 22800,
      // Line 30 — Car loan interest deduction: 4,958 − 22,800 is less than zero (verified zero)
      "schedule-1-a.1.line.30_car_loan_interest_deduction": 0,
      // Line 31 — Enter the amount from line 3
      "schedule-1-a.1.line.31_magi_from_line_3": 313605,
      // Line 32 — Enter $75,000 ($150,000 if married filing jointly)
      "schedule-1-a.1.line.32_senior_threshold": 150000,
      // Line 33 — Subtract line 32 from line 31. If zero or less, enter $6,000 on line 35
      "schedule-1-a.1.line.33_magi_over_threshold": 163605,
      // Line 34 — Multiply line 33 by 6% (0.06)
      "schedule-1-a.1.line.34_senior_phaseout": 9816,
      // Lines 35, 36b, 37 — $6,000 − 9,816 is less than zero (verified zeros)
      "schedule-1-a.1.line.35_senior_amount_per_person": 0,
      "schedule-1-a.1.line.36b_senior_deduction_spouse": 0,
      "schedule-1-a.1.line.37_enhanced_senior_deduction": 0,
      // Line 38 — Add lines 13, 21, 30, and 37
      "schedule-1-a.1.line.38_total_additional_deductions": 35150,
    },
    // Line 22, column (i): the two VINs (hand-checked: README.md).
    renderedText: {
      "schedule-1-a.1.line.22a_vehicle_vin_col_i": "7ZZLH25T8SR000417",
      "schedule-1-a.1.line.22b_vehicle_vin_col_i": "7ZZSN31K2SR000928",
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 33774,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 33774,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 33774,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 6755,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 6755,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 245355,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 245355,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 49071,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 6755,
    },
  },
  "form-8959": {
    engineFields: {
      // Line 1 — Medicare wages and tips from Form W-2, box 5
      "form-8959.0.line.1_medicare_wages_tips": 277200,
      // Line 2 — Unreported tips from Form 4137, line 6
      "form-8959.0.line.2_unreported_tips": 2631,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 279831,
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 250000,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-8959.0.line.6_excess_medicare_wages": 29831,
      // Line 7 — Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9% (0.009)
      "form-8959.0.line.7_additional_medicare_tax_wages": 268,
      // Line 8 — Self-employment income from Schedule SE (Form 1040), Part I, line 6
      "form-8959.0.line.8_self_employment_income": 33562,
      // Line 9 — Enter the following amount for your filing status
      "form-8959.0.line.9_filing_status_threshold_se": 250000,
      // Line 10 — Enter the amount from line 4
      "form-8959.0.line.10_medicare_wages_from_line4": 279831,
      // Line 12 — Subtract line 11 from line 8. If zero or less, enter -0-
      "form-8959.0.line.12_excess_se_income": 33562,
      // Line 13 — Additional Medicare Tax on self-employment income. Multiply line 12 by 0.9% (0.0
      "form-8959.0.line.13_additional_medicare_tax_se": 302,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 570,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 4019,
      // Line 20 — Enter the amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 277200,
      // Line 21 — Multiply line 20 by 1.45% (0.0145). Regular Medicare tax withholding on Medicare
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 4019,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 5135,
      // Line 5 — Social security and Medicare tax on unreported tip income. Attach Form 4137
      "schedule-2.0.line.5_ss_medicare_tax_unreported_tips": 201,
      // Line 7 — Total additional social security and Medicare tax. Add lines 5 and 6
      "schedule-2.0.line.7_total_additional_ss_medicare_tax": 201,
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 570,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 5906,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 277200,
      // Line 1c — Tip income not reported on line 1a
      "form-1040.line.1c": 2631,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 279831,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 36342,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 316173,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 2568,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 313605,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 313605,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 33100,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 6755,
      // Line 13b — Additional deductions from Schedule 1-A, line 38
      "form-1040.line.13b": 35150,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 75005,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 238600,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 42958,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 42958,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 42958,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 5906,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 48864,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 46700,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 46700,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 46700,
      // Line 37 — Amount you owe
      "form-1040.line.37": 2164,
    },
  },
};

export function luanExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
