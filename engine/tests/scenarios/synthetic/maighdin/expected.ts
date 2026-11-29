/*
 * maighdin — LOCKED expected values, drafted from the engine's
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
  "form-8978-schedule-a": {
    engineFields: {
      // Line 1a — Income adjustment, column (a)
      "form-8978-schedule-a.0.line.1a_income_col_a": 22000,
      // Line 1b — Income adjustment, column (a)
      "form-8978-schedule-a.0.line.1b_income_col_a": 1200,
      // Line 1c — Income adjustment, column (a)
      "form-8978-schedule-a.0.line.1c_income_col_a": 900,
      // Line 1e — Income adjustment, column (a)
      "form-8978-schedule-a.0.line.1e_income_col_a": -8000,
      // Line 1f — Income adjustment, column (a)
      "form-8978-schedule-a.0.line.1f_income_col_a": 5000,
      // Line 1g — Income adjustment, column (b)
      "form-8978-schedule-a.0.line.1g_income_col_b": 2400,
      // Line 2 — Total adjustments to income (add lines 1a through 1g), column (a)
      "form-8978-schedule-a.0.line.2_total_income_adjustments_col_a": 21100,
      // Line 2 — Total adjustments to income (add lines 1a through 1g), column (b)
      "form-8978-schedule-a.0.line.2_total_income_adjustments_col_b": 2400,
      // Line 3a — Deduction adjustment, column (a)
      "form-8978-schedule-a.0.line.3a_deduction_col_a": -2000,
      // Line 3b — Deduction adjustment, column (a)
      "form-8978-schedule-a.0.line.3b_deduction_col_a": -1500,
      // Line 3c — Deduction adjustment, column (b)
      "form-8978-schedule-a.0.line.3c_deduction_col_b": -1000,
      // Line 3d — Deduction adjustment, column (b)
      "form-8978-schedule-a.0.line.3d_deduction_col_b": 600,
      // Line 3d — Deduction adjustment, column (c)
      "form-8978-schedule-a.0.line.3d_deduction_col_c": 1100,
      // Line 3d — Deduction adjustment, column (d)
      "form-8978-schedule-a.0.line.3d_deduction_col_d": 300,
      // Line 3e — Deduction adjustment, column (c)
      "form-8978-schedule-a.0.line.3e_deduction_col_c": -500,
      // Line 3f — Deduction adjustment, column (c)
      "form-8978-schedule-a.0.line.3f_deduction_col_c": -800,
      // Line 3g — Deduction adjustment, column (d)
      "form-8978-schedule-a.0.line.3g_deduction_col_d": 200,
      // Line 4 — Total adjustments to deductions (add lines 3a through 3g), column (a)
      "form-8978-schedule-a.0.line.4_total_deduction_adjustments_col_a": -3500,
      // Line 4 — Total adjustments to deductions (add lines 3a through 3g), column (b)
      "form-8978-schedule-a.0.line.4_total_deduction_adjustments_col_b": -400,
      // Line 4 — Total adjustments to deductions (add lines 3a through 3g), column (c)
      "form-8978-schedule-a.0.line.4_total_deduction_adjustments_col_c": -200,
      // Line 4 — Total adjustments to deductions (add lines 3a through 3g), column (d)
      "form-8978-schedule-a.0.line.4_total_deduction_adjustments_col_d": 500,
      // Line 5a — Credit adjustment, column (a)
      "form-8978-schedule-a.0.line.5a_credit_col_a": -900,
      // Line 5b — Credit adjustment, column (a)
      "form-8978-schedule-a.0.line.5b_credit_col_a": -200,
      // Line 5c — Credit adjustment, column (a)
      "form-8978-schedule-a.0.line.5c_credit_col_a": 150,
      // Line 5d — Credit adjustment, column (b)
      "form-8978-schedule-a.0.line.5d_credit_col_b": -300,
      // Line 5e — Credit adjustment, column (b)
      "form-8978-schedule-a.0.line.5e_credit_col_b": 300,
      // Line 5e — Credit adjustment, column (c)
      "form-8978-schedule-a.0.line.5e_credit_col_c": 200,
      // Line 5e — Credit adjustment, column (d)
      "form-8978-schedule-a.0.line.5e_credit_col_d": -250,
      // Line 5f — Credit adjustment, column (c)
      "form-8978-schedule-a.0.line.5f_credit_col_c": -400,
      // Line 5g — Credit adjustment, column (c)
      "form-8978-schedule-a.0.line.5g_credit_col_c": -150,
      // Line 6 — Total adjustments to credits (add lines 5a through 5g), column (a)
      "form-8978-schedule-a.0.line.6_total_credit_adjustments_col_a": -950,
      // Line 6 — Total adjustments to credits (add lines 5a through 5g), column (c)
      "form-8978-schedule-a.0.line.6_total_credit_adjustments_col_c": -350,
      // Line 6 — Total adjustments to credits (add lines 5a through 5g), column (d)
      "form-8978-schedule-a.0.line.6_total_credit_adjustments_col_d": -250,
      // Verified zeros (README.md): line 1d is K-1 line 6b, part of line 6a; columns with no amount in a part.
      "form-8978-schedule-a.0.line.1d_income_col_a": 0,
      "form-8978-schedule-a.0.line.2_total_income_adjustments_col_c": 0,
      "form-8978-schedule-a.0.line.2_total_income_adjustments_col_d": 0,
      "form-8978-schedule-a.0.line.6_total_credit_adjustments_col_b": 0,
    },
    // The Adjustments and Tracking Number columns (irs-8978-inst-2025::sec::specific-instructions-for-schedule-a::b01, b02).
    renderedText: {
      "form-8978-schedule-a.0.line.1a_income_adjustment":
        "Schedule K-1, line 1, Ordinary business income (loss)",
      "form-8978-schedule-a.0.line.1a_income_tracking_number": "RM-2021-00311",
      "form-8978-schedule-a.0.line.1f_income_adjustment":
        "Capital loss limit, section 1211(b): $3,000 allowed in 2021",
      "form-8978-schedule-a.0.line.1g_income_tracking_number": "00-0008992",
      "form-8978-schedule-a.0.line.3d_deduction_adjustment":
        "Qualified business income deduction (Form 8995)",
      "form-8978-schedule-a.0.line.3f_deduction_tracking_number": "ACN-77-40125",
      "form-8978-schedule-a.0.line.5e_credit_adjustment":
        "General business credit carryforward (Form 3800)",
      "form-8978-schedule-a.0.header.tax_year_ended_year_col_a": "21",
      "form-8978-schedule-a.0.header.tax_year_ended_year_col_d": "24",
    },
    renderedChecked: ["form-8978-schedule-a.0.header.source_bba_audit"],
    renderedBlank: [
      "form-8978-schedule-a.0.header.source_aar_filing",
      "form-8978-schedule-a.0.line.1f_income_tracking_number",
      "form-8978-schedule-a.0.line.1a_income_col_b",
    ],
  },
  "form-8978": {
    engineFields: {
      // Line 1a, column (a) — Total income per original return or as previously adjusted
      "form-8978.0.line.1a_total_income_original_col_a": 205000,
      // Line 1a, column (b) — Total income per original return or as previously adjusted
      "form-8978.0.line.1a_total_income_original_col_b": 198000,
      // Line 1a, column (c) — Total income per original return or as previously adjusted
      "form-8978.0.line.1a_total_income_original_col_c": 215000,
      // Line 1a, column (d) — Total income per original return or as previously adjusted
      "form-8978.0.line.1a_total_income_original_col_d": 225000,
      // Line 1b, column (a) — Adjustments to income from Schedule A (Form 8978), line 2, columns (
      "form-8978.0.line.1b_adjustments_to_income_col_a": 21100,
      // Line 1b, column (c) — Adjustments to income from Schedule A (Form 8978), line 2, columns (
      "form-8978.0.line.1b_adjustments_to_income_col_c": 2500,
      // Line 1b, column (d) — Adjustments to income from Schedule A (Form 8978), line 2, columns (
      "form-8978.0.line.1b_adjustments_to_income_col_d": 1500,
      // Line 2, column (a) — Combine lines 1a and 1b and enter the corrected income
      "form-8978.0.line.2_corrected_income_col_a": 226100,
      // Line 2, column (b) — Combine lines 1a and 1b and enter the corrected income
      "form-8978.0.line.2_corrected_income_col_b": 198000,
      // Line 2, column (c) — Combine lines 1a and 1b and enter the corrected income
      "form-8978.0.line.2_corrected_income_col_c": 217500,
      // Line 2, column (d) — Combine lines 1a and 1b and enter the corrected income
      "form-8978.0.line.2_corrected_income_col_d": 226500,
      // Line 3a, column (a) — Total deductions per original return or as previously adjusted
      "form-8978.0.line.3a_total_deductions_original_col_a": 20000,
      // Line 3a, column (b) — Total deductions per original return or as previously adjusted
      "form-8978.0.line.3a_total_deductions_original_col_b": 22000,
      // Line 3a, column (c) — Total deductions per original return or as previously adjusted
      "form-8978.0.line.3a_total_deductions_original_col_c": 21000,
      // Line 3a, column (d) — Total deductions per original return or as previously adjusted
      "form-8978.0.line.3a_total_deductions_original_col_d": 22000,
      // Line 3b, column (a) — Adjustments to deductions from Schedule A (Form 8978), line 4, colum
      "form-8978.0.line.3b_adjustments_to_deductions_col_a": -3500,
      // Line 3b, column (b) — Adjustments to deductions from Schedule A (Form 8978), line 4, colum
      "form-8978.0.line.3b_adjustments_to_deductions_col_b": -400,
      // Line 3b, column (c) — Adjustments to deductions from Schedule A (Form 8978), line 4, colum
      "form-8978.0.line.3b_adjustments_to_deductions_col_c": -200,
      // Line 3b, column (d) — Adjustments to deductions from Schedule A (Form 8978), line 4, colum
      "form-8978.0.line.3b_adjustments_to_deductions_col_d": 500,
      // Line 4, column (a) — Combine lines 3a and 3b and enter the corrected deductions
      "form-8978.0.line.4_corrected_deductions_col_a": 16500,
      // Line 4, column (b) — Combine lines 3a and 3b and enter the corrected deductions
      "form-8978.0.line.4_corrected_deductions_col_b": 21600,
      // Line 4, column (c) — Combine lines 3a and 3b and enter the corrected deductions
      "form-8978.0.line.4_corrected_deductions_col_c": 20800,
      // Line 4, column (d) — Combine lines 3a and 3b and enter the corrected deductions
      "form-8978.0.line.4_corrected_deductions_col_d": 22500,
      // Line 5, column (a) — Corrected taxable income. Subtract line 4 from line 2
      "form-8978.0.line.5_corrected_taxable_income_col_a": 209600,
      // Line 5, column (b) — Corrected taxable income. Subtract line 4 from line 2
      "form-8978.0.line.5_corrected_taxable_income_col_b": 176400,
      // Line 5, column (c) — Corrected taxable income. Subtract line 4 from line 2
      "form-8978.0.line.5_corrected_taxable_income_col_c": 196700,
      // Line 5, column (d) — Corrected taxable income. Subtract line 4 from line 2
      "form-8978.0.line.5_corrected_taxable_income_col_d": 204000,
      // Line 6, column (a) — Income tax on line 5
      "form-8978.0.line.6_income_tax_col_a": 47904,
      // Line 6, column (b) — Income tax on line 5
      "form-8978.0.line.6_income_tax_col_b": 36680,
      // Line 6, column (c) — Income tax on line 5
      "form-8978.0.line.6_income_tax_col_c": 41776,
      // Line 6, column (d) — Income tax on line 5
      "form-8978.0.line.6_income_tax_col_d": 42967,
      // Line 8, column (a) — Total corrected income tax. Add lines 6 and 7
      "form-8978.0.line.8_total_corrected_income_tax_col_a": 47904,
      // Line 8, column (b) — Total corrected income tax. Add lines 6 and 7
      "form-8978.0.line.8_total_corrected_income_tax_col_b": 36680,
      // Line 8, column (c) — Total corrected income tax. Add lines 6 and 7
      "form-8978.0.line.8_total_corrected_income_tax_col_c": 41776,
      // Line 8, column (d) — Total corrected income tax. Add lines 6 and 7
      "form-8978.0.line.8_total_corrected_income_tax_col_d": 42967,
      // Line 9a, column (a) — Total credits per original return or as previously adjusted
      "form-8978.0.line.9a_total_credits_original_col_a": 1200,
      // Line 9a, column (c) — Total credits per original return or as previously adjusted
      "form-8978.0.line.9a_total_credits_original_col_c": 800,
      // Line 9a, column (d) — Total credits per original return or as previously adjusted
      "form-8978.0.line.9a_total_credits_original_col_d": 600,
      // Line 9b, column (a) — Adjustments to credits from Schedule A (Form 8978), line 6, columns
      "form-8978.0.line.9b_adjustments_to_credits_col_a": -950,
      // Line 9b, column (c) — Adjustments to credits from Schedule A (Form 8978), line 6, columns
      "form-8978.0.line.9b_adjustments_to_credits_col_c": -350,
      // Line 9b, column (d) — Adjustments to credits from Schedule A (Form 8978), line 6, columns
      "form-8978.0.line.9b_adjustments_to_credits_col_d": -250,
      // Line 10, column (a) — Combine lines 9a and 9b and enter the corrected credits
      "form-8978.0.line.10_corrected_credits_col_a": 250,
      // Line 10, column (c) — Combine lines 9a and 9b and enter the corrected credits
      "form-8978.0.line.10_corrected_credits_col_c": 450,
      // Line 10, column (d) — Combine lines 9a and 9b and enter the corrected credits
      "form-8978.0.line.10_corrected_credits_col_d": 350,
      // Line 11, column (a) — Total corrected income tax liability. Subtract line 10 from line 8
      "form-8978.0.line.11_total_corrected_tax_liability_col_a": 47654,
      // Line 11, column (b) — Total corrected income tax liability. Subtract line 10 from line 8
      "form-8978.0.line.11_total_corrected_tax_liability_col_b": 36680,
      // Line 11, column (c) — Total corrected income tax liability. Subtract line 10 from line 8
      "form-8978.0.line.11_total_corrected_tax_liability_col_c": 41326,
      // Line 11, column (d) — Total corrected income tax liability. Subtract line 10 from line 8
      "form-8978.0.line.11_total_corrected_tax_liability_col_d": 42617,
      // Line 12, column (a) — Total income tax shown on original return or as previously adjusted
      "form-8978.0.line.12_total_income_tax_original_col_a": 38827,
      // Line 12, column (b) — Total income tax shown on original return or as previously adjusted
      "form-8978.0.line.12_total_income_tax_original_col_b": 36552,
      // Line 12, column (c) — Total income tax shown on original return or as previously adjusted
      "form-8978.0.line.12_total_income_tax_original_col_c": 40112,
      // Line 12, column (d) — Total income tax shown on original return or as previously adjusted
      "form-8978.0.line.12_total_income_tax_original_col_d": 42047,
      // Line 13, column (a) — Increase/Decrease to tax. Subtract line 12 from line 11, columns (a)
      "form-8978.0.line.13_increase_decrease_to_tax_col_a": 8827,
      // Line 13, column (b) — Increase/Decrease to tax. Subtract line 12 from line 11, columns (a)
      "form-8978.0.line.13_increase_decrease_to_tax_col_b": 128,
      // Line 13, column (c) — Increase/Decrease to tax. Subtract line 12 from line 11, columns (a)
      "form-8978.0.line.13_increase_decrease_to_tax_col_c": 1214,
      // Line 13, column (d) — Increase/Decrease to tax. Subtract line 12 from line 11, columns (a)
      "form-8978.0.line.13_increase_decrease_to_tax_col_d": 570,
      // Line 14 — Total increase/decrease to reporting year tax. Add line 13, columns (a) through
      "form-8978.0.line.14_total_increase_decrease_reporting_year_tax": 10739,
      // Line 17, column (a) — Interest
      "form-8978.0.line.17_interest_col_a": 3803,
      // Line 17, column (b) — Interest
      "form-8978.0.line.17_interest_col_b": 42,
      // Line 17, column (c) — Interest
      "form-8978.0.line.17_interest_col_c": 249,
      // Line 17, column (d) — Interest
      "form-8978.0.line.17_interest_col_d": 53,
      // Line 18 — Total interest. Add line 17, columns (a) through (d)
      "form-8978.0.line.18_total_interest": 4147,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 195000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 195000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 195000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 195000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 195000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 179250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 46606,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 46606,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 46606,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 46606,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 47000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 47000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 47000,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 394,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 394,
    },
    // Line 16 box 3: "Form 8978" and the amount (irs-1040-inst-2025::sec::line-16::b02).
    renderedText: { "form-1040.line.16_other_form_number": "Form 8978 10,739" },
    renderedChecked: ["form-1040.line.16_from_other_form"],
  },
};

export function maighdinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
