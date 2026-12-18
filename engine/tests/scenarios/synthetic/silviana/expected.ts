/*
 * silviana — LOCKED expected values, drafted from the engine's
 * output on 2026-12-16 (scripts/draftExpected.ts).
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
  "form-7220": {
    engineFields: {
      // Row 1 — (d) Number of laborers/mechanics in classification
      "form-7220.1.part2.row1_col_d": 6,
      // Row 1 — (e) Total hours worked
      "form-7220.1.part2.row1_col_e": 4320,
      // Row 1 — (f) Total hourly wages paid to laborers/mechanics
      "form-7220.1.part2.row1_col_f": 129600,
      // Row 1 — (g) Total bona fide fringe benefits paid to laborers/mechanics
      "form-7220.1.part2.row1_col_g": 25920,
      // Row 1 — (h) Add columns (f) and (g)
      "form-7220.1.part2.row1_col_h": 155520,
      // Row 2 — (d) Number of laborers/mechanics in classification
      "form-7220.1.part2.row2_col_d": 2,
      // Row 2 — (e) Total hours worked
      "form-7220.1.part2.row2_col_e": 1280,
      // Row 2 — (f) Total hourly wages paid to laborers/mechanics
      "form-7220.1.part2.row2_col_f": 51200,
      // Row 2 — (g) Total bona fide fringe benefits paid to laborers/mechanics
      "form-7220.1.part2.row2_col_g": 11521,
      // Row 2 — (h) Add columns (f) and (g)
      "form-7220.1.part2.row2_col_h": 62721,
      // Row 3 — (d) Number of laborers/mechanics in classification
      "form-7220.1.part2.row3_col_d": 5,
      // Row 3 — (e) Total hours worked
      "form-7220.1.part2.row3_col_e": 3600,
      // Row 3 — (f) Total hourly wages paid to laborers/mechanics
      "form-7220.1.part2.row3_col_f": 165600,
      // Row 3 — (g) Total bona fide fringe benefits paid to laborers/mechanics
      "form-7220.1.part2.row3_col_g": 39600,
      // Row 3 — (h) Add columns (f) and (g)
      "form-7220.1.part2.row3_col_h": 205200,
      // Line 20 — Totals for all items — (d) Number of laborers/mechanics in classification
      "form-7220.1.part2.line20_col_d": 13,
      // Line 20 — Totals for all items — (e) Total hours worked
      "form-7220.1.part2.line20_col_e": 9200,
      // Line 20 — Totals for all items — (f) Total hourly wages paid to laborers/mechanics
      "form-7220.1.part2.line20_col_f": 346400,
      // Line 20 — Totals for all items — (g) Total bona fide fringe benefits paid to laborers/mech
      "form-7220.1.part2.line20_col_g": 77041,
      // Line 20 — Totals for all items — (h) Add columns (f) and (g)
      "form-7220.1.part2.line20_col_h": 423441,
      // Line 1 — (d) Number of qualified apprentices in classification
      "form-7220.2.part3.row1_col_d": 1,
      // Line 1 — (e) Total labor hours worked
      "form-7220.2.part3.row1_col_e": 720,
      // Line 1 — (f) Total hourly wages paid to qualified apprentices
      "form-7220.2.part3.row1_col_f": 14400,
      // Line 1 — (g) Total bona fide fringe benefits paid to qualified apprentices
      "form-7220.2.part3.row1_col_g": 2880,
      // Line 2 — (d) Number of qualified apprentices in classification
      "form-7220.2.part3.row2_col_d": 1,
      // Line 2 — (e) Total labor hours worked
      "form-7220.2.part3.row2_col_e": 620,
      // Line 2 — (f) Total hourly wages paid to qualified apprentices
      "form-7220.2.part3.row2_col_f": 14880,
      // Line 2 — (g) Total bona fide fringe benefits paid to qualified apprentices
      "form-7220.2.part3.row2_col_g": 3720,
      // Line 2 — (h) Total labor hours that did not meet the requirements of IRC 45(b)(8)(A) and (
      "form-7220.2.part3.row2_col_h": 40,
      // Line 2 — (i) Penalty amount (multiply column (h) by $50)
      "form-7220.2.part3.row2_col_i": 2000,
      // Line 18 — Totals for all items: (d) Number of qualified apprentices in classification
      "form-7220.2.part3.line18_col_d": 2,
      // Line 18 — Totals for all items: (e) Total labor hours worked
      "form-7220.2.part3.line18_col_e": 1340,
      // Line 18 — Totals for all items: (f) Total hourly wages paid to qualified apprentices
      "form-7220.2.part3.line18_col_f": 29280,
      // Line 18 — Totals for all items: (g) Total bona fide fringe benefits paid to qualified appr
      "form-7220.2.part3.line18_col_g": 6600,
      // Line 18 — Totals for all items: (h) Total labor hours that did not meet the requirements o
      "form-7220.2.part3.line18_col_h": 40,
      // Line 18 — Totals for all items: (i) Penalty amount (multiply column (h) by $50)
      "form-7220.2.part3.line18_col_i": 2000,
      // Part IV, row 1 — (e) Total number of laborers/mechanics for whom you are reporting a penal
      "form-7220.3.part4.row1_col_e": 1,
      // Part IV, row 1 — (f) Penalty amount (multiply column (e) by $5,000)
      "form-7220.3.part4.row1_col_f": 5000,
      // Part IV, row 1 — (g)(i) Correction amounts: total correction payments paid by you
      "form-7220.3.part4.row1_col_g_i": 1840,
      // Part IV, row 1 — (g)(ii) Correction amounts: total interest paid
      "form-7220.3.part4.row1_col_g_ii": 96,
      // Part IV, row 1 — (g)(iii) Correction amounts: total correction amount (add (g)(i) and (g)(
      "form-7220.3.part4.row1_col_g_iii": 1936,
      // Line 18 — Totals for all items, column (e) Total number of laborers/mechanics for whom you
      "form-7220.3.part4.line18_col_e": 1,
      // Line 18 — Totals for all items, column (f) Penalty amount (multiply column (e) by $5,000)
      "form-7220.3.part4.line18_col_f": 5000,
      // Line 18 — Totals for all items, column (g)(i) Correction amounts: total correction payment
      "form-7220.3.part4.line18_col_g_i": 1840,
      // Line 18 — Totals for all items, column (g)(ii) Correction amounts: total interest paid
      "form-7220.3.part4.line18_col_g_ii": 96,
      // Line 18 — Totals for all items, column (g)(iii) Correction amounts: total correction amoun
      "form-7220.3.part4.line18_col_g_iii": 1936,
    },
  },
  "form-3468": {
    engineFields: {
      // Line 3a — Enter the basis of property using solar illumination (including electrochromic g
      "form-3468.4.part6.3a_basis_solar_property": 2400000,
      // Line 3c — Multiply line 3a by line 3b
      "form-3468.4.part6.3c_multiply_3a_by_3b": 720000,
      // Line 4 — Add lines 3c, 3j, 3l, and 3n
      "form-3468.4.part6.4_add_lines": 720000,
      // Line 27 — Add Part VI, lines 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, and 26
      "form-3468.10.part6.27_total_energy_credit": 720000,
      // Line 29 — If proceeds of tax-exempt bonds were used to finance your facility, enter the am
      "form-3468.10.part6.29_credit_after_bond_reduction": 720000,
      // Line 30 — If you are making an elective payment election under section 6417 for a facility
      "form-3468.10.part6.30_elective_payment_reduction": 720000,
      // Line 32 — Add lines 30 and 31
      "form-3468.10.part6.32_total_energy_credit": 720000,
    },
  },
  "form-4255": {
    engineFields: {
      // Line 1j — Form 3468, Part VI, column (o)(3): Prevailing wage penalty amounts not related t
      "form-4255.2.part1.1j_form_3468_part_vi_col_o3": 5000,
      // Line 1j — Form 3468, Part VI, column (p)(3): Apprenticeship penalty amounts not related to
      "form-4255.2.part1.1j_form_3468_part_vi_col_p3": 2000,
      // Line 1j — Form 3468, Part VI, column (r): Amount that cannot be reduced by nonrefundable c
      "form-4255.2.part1.1j_form_3468_part_vi_col_r": 7000,
      // Line 3 — Total, column (o)(3): Prevailing wage penalty amounts not related to an EPE amoun
      "form-4255.2.part1.3_total_col_o3": 5000,
      // Line 3 — Total, column (p)(3): Apprenticeship penalty amounts not related to an EPE amount
      "form-4255.2.part1.3_total_col_p3": 2000,
      // Line 3 — Total, column (r): Amount that cannot be reduced by nonrefundable credits
      "form-4255.2.part1.3_total_col_r": 7000,
    },
  },
  "form-3800": {
    engineFields: {
      // Line 7 — Regular tax before credits
      "form-3800.0.line.7_regular_tax_before_credits": 60764,
      // Line 9 — Add lines 7 and 8
      "form-3800.0.line.9_regular_tax_plus_amt": 60764,
      // Line 11 — Net income tax. Subtract line 10c from line 9
      "form-3800.0.line.11_net_income_tax": 60764,
      // Line 12 — Net regular tax. Subtract line 10c from line 7. If zero or less, enter -0-
      "form-3800.0.line.12_net_regular_tax": 60764,
      // Line 13 — Enter 25% (0.25) of the excess, if any, of line 12 (line 11 for corporations) ov
      "form-3800.0.line.13_25_percent_of_excess": 8941,
      // Line 27 — Subtract line 13 from line 11. If zero or less, enter -0-
      "form-3800.1.line.27_subtract_line_13_from_11": 51823,
      // Line 29 — Subtract line 28 from line 27. If zero or less, enter -0-
      "form-3800.1.line.29_subtract_line_28_from_27": 51823,
      // Line 30 — Enter the general business credit from line 5 of Part III: combine column (e) wi
      "form-3800.1.line.30_specified_general_business_credit": 720000,
      // Line 36 — Add lines 30, 33, 34, and 35
      "form-3800.1.line.36_add_lines_30_33_34_35": 720000,
      // Line 37 — Enter the smaller of line 29 or line 36. This is the amount allowed for specifie
      "form-3800.1.line.37_specified_credits_allowed": 51823,
      // Line 38 — Credit allowed for the current year. Add lines 28 and 37
      "form-3800.1.line.38_credit_allowed_current_year": 51823,
      // Line 4a — Form 3468, Part VI: (e) Credits not subject to the passive activity limits
      "form-3800.3.part3.4a_form_3468_part_vi_col_e": 720000,
      // Line 4a — Form 3468, Part VI: (g) Combine columns (e) and (f) with the credit from column
      "form-3800.3.part3.4a_form_3468_part_vi_col_g": 720000,
      // Line 5 — Add lines 4a–4z: (e) Credits not subject to the passive activity limits
      "form-3800.3.part3.5_add_lines_4a_4z_col_e": 720000,
      // Line 5 — Add lines 4a–4z: (g) Combine columns (e) and (f) with the credit from column (d)
      "form-3800.3.part3.5_add_lines_4a_4z_col_g": 720000,
      // Line 6 — Add lines 2, 3, and 5: (e) Credits not subject to the passive activity limits
      "form-3800.3.part3.6_add_lines_2_3_5_col_e": 720000,
      // Line 6 — Add lines 2, 3, and 5: (g) Combine columns (e) and (f) with the credit from colum
      "form-3800.3.part3.6_add_lines_2_3_5_col_g": 720000,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 31263,
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 1126,
      // Line 17z — Any other taxes amount
      "schedule-2.1.line.17z_other_taxes_amount": 7000,
      // Line 18 — Total additional taxes. Add lines 17a through 17z
      "schedule-2.1.line.18_total_additional_taxes": 7000,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 39389,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 6a — General business credit. Attach Form 3800
      "schedule-3.0.line.6a": 51823,
      // Line 7 — Total other nonrefundable credits. Add lines 6a through 6z
      "schedule-3.0.line.7": 51823,
      // Line 8 — Add lines 1 through 4, 5a, 5b, and 7. Enter here and on Form 1040, line 20
      "schedule-3.0.line.8": 51823,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 352000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 352000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 15632,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 336368,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 336368,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 60000,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 75750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 260618,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 60764,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 60764,
      // Line 20 — Amount from Schedule 3, line 8
      "form-1040.line.20": 51823,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 51823,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 8941,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 39389,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 48330,
      // Line 37 — Amount you owe
      "form-1040.line.37": 48330,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 352000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 352000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 15632,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 15632,
    },
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 540000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 540000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 540000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 540000,
      // Line 11 — Contract labor
      "schedule-c.0.line.11": 42000,
      // Line 21 — Repairs and maintenance
      "schedule-c.0.line.21": 6000,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 22000,
      // Line 13 — Depreciation and section 179 expense deduction (not included in Part III)
      "schedule-c.0.line.13": 96000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 18000,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 4000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 188000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 352000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 352000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 352000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 352000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 325072,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 325072,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 325072,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 21836,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 9427,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 31263,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 15632,
    },
  },
  "form-8959": {
    engineFields: {
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 8 — Self-employment income from Schedule SE (Form 1040), Part I, line 6
      "form-8959.0.line.8_self_employment_income": 325072,
      // Line 9 — Enter the following amount for your filing status
      "form-8959.0.line.9_filing_status_threshold_se": 200000,
      // Line 11 — Subtract line 10 from line 9. If zero or less, enter -0-
      "form-8959.0.line.11_threshold_reduced_by_wages": 200000,
      // Line 12 — Subtract line 11 from line 8. If zero or less, enter -0-
      "form-8959.0.line.12_excess_se_income": 125072,
      // Line 13 — Additional Medicare Tax on self-employment income. Multiply line 12 by 0.9% (0.0
      "form-8959.0.line.13_additional_medicare_tax_se": 1126,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 1126,
    },
  },
  "form-8995-a": {
    engineFields: {
      // Line 2 — Qualified business income from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.2_a": 336368,
      // Line 3 — Multiply line 2 by 20% (0.20) (Column A)
      "form-8995-a.0.line.3_a": 67274,
      // Line 7 — Allocable share of the unadjusted basis immediately after acquisition (UBIA) of a
      "form-8995-a.0.line.7_a": 2400000,
      // Line 8 — Multiply line 7 by 2.5% (0.025) (Column A)
      "form-8995-a.0.line.8_a": 60000,
      // Line 9 — Add lines 6 and 8 (Column A)
      "form-8995-a.0.line.9_a": 60000,
      // Line 10 — Enter the greater of line 5 or line 9 (Column A)
      "form-8995-a.0.line.10_a": 60000,
      // Line 11 — W-2 wage and UBIA of qualified property limitation. Enter the smaller of line 3
      "form-8995-a.0.line.11_a": 60000,
      // Line 13 — Qualified business income deduction before patron reduction. Enter the greater o
      "form-8995-a.0.line.13_a": 60000,
      // Line 15 — Qualified business income component. Subtract line 14 from line 13 (Column A)
      "form-8995-a.0.line.15_a": 60000,
      // Line 16 — Total qualified business income component. Add all amounts reported on line 15
      "form-8995-a.0.line.16": 60000,
      // Line 27 — Total qualified business income component from all qualified trades, businesses,
      "form-8995-a.1.line.27": 60000,
      // Line 32 — Qualified business income deduction before the income limitation. Add lines 27 a
      "form-8995-a.1.line.32": 60000,
      // Line 33 — Taxable income before qualified business income deduction
      "form-8995-a.1.line.33": 320618,
      // Line 35 — Subtract line 34 from line 33. If zero or less, enter -0-
      "form-8995-a.1.line.35": 320618,
      // Line 36 — Income limitation. Multiply line 35 by 20% (0.20)
      "form-8995-a.1.line.36": 64124,
      // Line 37 — Qualified business income deduction before the domestic production activities de
      "form-8995-a.1.line.37": 60000,
      // Line 39 — Total qualified business income deduction. Add lines 37 and 38
      "form-8995-a.1.line.39": 60000,
    },
  },
};

export function silvianaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
