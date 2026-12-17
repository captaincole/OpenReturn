/*
 * talene — LOCKED expected values, drafted from the engine's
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
  // Added 2026-12-16 with the Form 7220 join of Form 8933; checked by hand (README).
  "form-7220": {
    engineFields: {
      // Row 1 — (d) Number of laborers/mechanics in classification
      "form-7220.1.part2.row1_col_d": 2,
      // Row 1 — (e) Total hours worked
      "form-7220.1.part2.row1_col_e": 640,
      // Row 1 — (f) Total hourly wages paid to laborers/mechanics
      "form-7220.1.part2.row1_col_f": 32000,
      // Row 1 — (g) Total bona fide fringe benefits paid to laborers/mechanics
      "form-7220.1.part2.row1_col_g": 9600,
      // Row 1 — (h) Add columns (f) and (g)
      "form-7220.1.part2.row1_col_h": 41600,
      // Line 20 — Totals for all items — (d) Number of laborers/mechanics in classification
      "form-7220.1.part2.line20_col_d": 2,
      // Line 20 — Totals for all items — (e) Total hours worked
      "form-7220.1.part2.line20_col_e": 640,
      // Line 20 — Totals for all items — (f) Total hourly wages paid to laborers/mechanics
      "form-7220.1.part2.line20_col_f": 32000,
      // Line 20 — Totals for all items — (g) Total bona fide fringe benefits paid to laborers/mech
      "form-7220.1.part2.line20_col_g": 9600,
      // Line 20 — Totals for all items — (h) Add columns (f) and (g)
      "form-7220.1.part2.line20_col_h": 41600,
    },
  },
  "form-8933": {
    engineFields: {
      // Line 1g — Credit rate or applicable dollar amount (see instructions)
      "form-8933.2.part3.1g_credit_rate": 36,
      // Line 1h — Multiply line 1f by line 1g
      "form-8933.2.part3.1h_tons_times_rate": 39600,
      // Line 1i — Increased credit amount for qualified facility and equipment. If you answered “Y
      "form-8933.2.part3.1i_increased_credit_amount": 198000,
      // Line 2g — Credit rate or applicable dollar amount (see instructions)
      "form-8933.2.part3.2g_credit_rate": 26,
      // Line 2h — Multiply line 2f by line 2g
      "form-8933.2.part3.2h_tons_times_rate": 5200,
      // Line 2i — Increased credit amount for qualified facility and equipment. If you answered “Y
      "form-8933.2.part3.2i_increased_credit_amount": 26000,
      // Line 3j — Multiply line 3h by line 3i
      "form-8933.3.part3.3j_multiply_3h_by_3i": 2210,
      // Line 3k — Increased credit amount for qualified facility and equipment. If you answered "Y
      "form-8933.3.part3.3k_increased_credit_amount": 11050,
      // Line 4 — Credit before reduction. Add lines 1i, 2i, and 3k
      "form-8933.3.part3.4_credit_before_reduction": 235050,
      // Line 5b — Multiply line 4 by line 5a
      "form-8933.3.part3.5b_multiply_4_by_5a": 23505,
      // Line 5c — Multiply line 4 by 15% (0.15)
      "form-8933.3.part3.5c_multiply_4_by_15_percent": 35258,
      // Line 5d — Enter the smaller of line 5b or line 5c
      "form-8933.3.part3.5d_smaller_of_5b_5c": 23505,
      // Line 6 — Subtract line 5d from line 4
      "form-8933.3.part3.6_subtract_5d_from_4": 211545,
      // Line 9 — Add lines 6, 7f, and 8
      "form-8933.3.part3.9_add_lines_6_7f_8": 211545,
    },
    // The text lines of the facility's copy: codes, dates and metric tons (hand-checked: README.md).
    renderedText: {
      "form-8933.0.header.identifying_number": "400-00-8933",
      "form-8933.0.line.3_facility_type_entry1": "GEO",
      "form-8933.0.line.3_facility_type_entry3": "UTZ",
      "form-8933.0.line.6_date_placed_in_service": "06/01/2024",
      "form-8933.0.line.7_total_metric_tons_captured": "1,650",
      "form-8933.2.part3.1d_total_tons_stored": "1,200",
      "form-8933.2.part3.1e_tons_credit_allowed_to_another": "100",
      "form-8933.2.part3.1f_net_tons_stored": "1,100",
      "form-8933.3.part3.3e_tons_credit_allowed_to_another": "50",
      "form-8933.3.part3.3f_subtract_3e_from_3d": "100",
      "form-8933.3.part3.3g_displacement_factor_decimal": "85",
      "form-8933.3.part3.3h_multiply_3f_by_3g": "85",
      "form-8933.3.part3.3i_credit_rate": "26",
      "form-8933.3.part3.5a_tax_exempt_bond_ratio": "0.1",
    },
  },
  "form-8933-schedule-a": {
    engineFields: {},
    renderedText: {
      "form-8933-schedule-a.0.line.15_total_tons_injected": "950",
      "form-8933-schedule-a.0.line.16_total_tons_stored": "940",
    },
  },
  "form-8933-schedule-b": {
    engineFields: {},
    renderedText: {
      "form-8933-schedule-b.1.line.10_row_a_all_suppliers_delivered_col_l": "950",
      "form-8933-schedule-b.1.line.10_total_all_suppliers_stored_col_m": "940",
    },
  },
  "form-8933-schedule-e": {
    engineFields: {
      // Line 6 — Carbon oxide sequestration credit allowed by the electing taxpayer to be claimed
      "form-8933-schedule-e.1.part2.6_credit_allowed_to_claimant": 3600,
      // Line 8 — Multiply line 7 by line 5. Carbon oxide sequestration credit retained by the elec
      "form-8933-schedule-e.1.part2.8_credit_retained_by_electing_taxpayer": 7200,
    },
    renderedText: {
      "form-8933-schedule-e.1.part2.5_credit_rate": "36",
      "form-8933-schedule-e.1.part2.7_tons_not_allowed_to_claimant": "200",
    },
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 90000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 90000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 90000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 90000,
      // Line 21 — Repairs and maintenance
      "schedule-c.0.line.21": 26000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 12000,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 22000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 60000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 30000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 30000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 30000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 30000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 27705,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 27705,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 27705,
      // Line 8a — Total social security wages and tips (total of boxes 3 and 7 on Form(s) W-2) and
      "schedule-se.0.line.8a": 176100,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 803,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 803,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 402,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 30000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 30000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 402,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 402,
    },
  },
  "form-8995-a": {
    engineFields: {
      // Line 2 — Qualified business income from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.2_a": 29598,
      // Line 3 — Multiply line 2 by 20% (0.20) (Column A)
      "form-8995-a.0.line.3_a": 5920,
      // Line 33 — Taxable income before qualified business income deduction
      "form-8995-a.1.line.33": 533848,
      // Line 35 — Subtract line 34 from line 33. If zero or less, enter -0-
      "form-8995-a.1.line.35": 533848,
      // Line 36 — Income limitation. Multiply line 35 by 20% (0.20)
      "form-8995-a.1.line.36": 106770,
    },
  },
  "form-8959": {
    engineFields: {
      // Line 1 — Medicare wages and tips from Form W-2, box 5
      "form-8959.0.line.1_medicare_wages_tips": 520000,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 520000,
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-8959.0.line.6_excess_medicare_wages": 320000,
      // Line 7 — Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9% (0.009)
      "form-8959.0.line.7_additional_medicare_tax_wages": 2880,
      // Line 8 — Self-employment income from Schedule SE (Form 1040), Part I, line 6
      "form-8959.0.line.8_self_employment_income": 27705,
      // Line 9 — Enter the following amount for your filing status
      "form-8959.0.line.9_filing_status_threshold_se": 200000,
      // Line 10 — Enter the amount from line 4
      "form-8959.0.line.10_medicare_wages_from_line4": 520000,
      // Line 12 — Subtract line 11 from line 8. If zero or less, enter -0-
      "form-8959.0.line.12_excess_se_income": 27705,
      // Line 13 — Additional Medicare Tax on self-employment income. Multiply line 12 by 0.9% (0.0
      "form-8959.0.line.13_additional_medicare_tax_se": 249,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 3129,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 9290,
      // Line 20 — Enter the amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 520000,
      // Line 21 — Multiply line 20 by 1.45% (0.0145). Regular Medicare tax withholding on Medicare
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 7540,
      // Line 22 — Subtract line 21 from line 19. If zero or less, enter -0-. Additional Medicare T
      "form-8959.0.line.22_additional_medicare_tax_withholding_wages": 1750,
      // Line 24 — Total Additional Medicare Tax withholding. Add lines 22 and 23
      "form-8959.0.line.24_total_additional_medicare_tax_withholding": 1750,
    },
  },
  "form-6251": {
    engineFields: {
      // Line 1a — Subtract Schedule 1-A (Form 1040), line 37, from Form 1040, 1040-SR, or 1040-NR,
      "form-6251.0.line.1a_deductions_less_schedule_1a": 15750,
      // Line 1b — Subtract line 1a from Form 1040, 1040-SR, or 1040-NR, line 11b (if less than zer
      "form-6251.0.line.1b_taxable_income_start": 533848,
      // Line 2a — If filing Schedule A (Form 1040), enter the taxes from Schedule A, line 7; other
      "form-6251.0.line.2a_taxes_or_standard_deduction": 15750,
      // Line 4 — Alternative minimum taxable income. Combine lines 1b through 3
      "form-6251.0.line.4_alternative_minimum_taxable_income": 549598,
      // Line 5 — Exemption
      "form-6251.0.line.5_exemption": 88100,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-6251.0.line.6_amti_less_exemption": 461498,
      // Line 7 — Tax on line 6: complete Part III and enter line 40 if you have capital gain distr
      "form-6251.0.line.7_tax_on_line_6": 124437,
      // Line 9 — Tentative minimum tax. Subtract line 8 from line 7
      "form-6251.0.line.9_tentative_minimum_tax": 124437,
      // Line 10 — Add Form 1040 or 1040-SR, line 16 (minus any tax from Form 4972), and Schedule 2
      "form-6251.0.line.10_regular_tax_less_credits": 156394,
    },
  },
  "form-3800": {
    engineFields: {
      // B(ii) — If "Yes," enter the number of transfer election statements attached to your return
      "form-3800.0.header.b_ii_transfer_election_statements_count": 1,
      // Line 1 — Credits not subject to the passive activity limit from Part III, line 2: combine
      "form-3800.0.line.1_credits_not_passive_limited": 111545,
      // Line 6 — Add lines 1, 3, 4, and 5
      "form-3800.0.line.6_total_credits_not_allowed_tmt": 111545,
      // Line 7 — Regular tax before credits
      "form-3800.0.line.7_regular_tax_before_credits": 156394,
      // Line 9 — Add lines 7 and 8
      "form-3800.0.line.9_regular_tax_plus_amt": 156394,
      // Line 11 — Net income tax. Subtract line 10c from line 9
      "form-3800.0.line.11_net_income_tax": 156394,
      // Line 12 — Net regular tax. Subtract line 10c from line 7. If zero or less, enter -0-
      "form-3800.0.line.12_net_regular_tax": 156394,
      // Line 13 — Enter 25% (0.25) of the excess, if any, of line 12 (line 11 for corporations) ov
      "form-3800.0.line.13_25_percent_of_excess": 32849,
      // Line 14 — Tentative minimum tax
      "form-3800.0.line.14_tentative_minimum_tax": 124437,
      // Line 15 — Enter the greater of line 13 or line 14
      "form-3800.0.line.15_greater_of_line_13_or_14": 124437,
      // Line 16 — Subtract line 15 from line 11. If zero or less, enter -0-
      "form-3800.0.line.16_net_income_tax_less_line_15": 31957,
      // Line 17 — Enter the smaller of line 6 or line 16. This is the amount of your credit allowe
      "form-3800.0.line.17_credit_allowed_after_38c1_limit": 31957,
      // Line 27 — Subtract line 13 from line 11. If zero or less, enter -0-
      "form-3800.1.line.27_subtract_line_13_from_11": 123545,
      // Line 28 — Add lines 17 and 26
      "form-3800.1.line.28_add_lines_17_and_26": 31957,
      // Line 29 — Subtract line 28 from line 27. If zero or less, enter -0-
      "form-3800.1.line.29_subtract_line_28_from_27": 91588,
      // Line 38 — Credit allowed for the current year. Add lines 28 and 37
      "form-3800.1.line.38_credit_allowed_current_year": 31957,
      // Line 1x — Form 8933 — (e) Credits not subject to the passive activity limits
      "form-3800.2.part3.1x_form_8933_col_e": 211545,
      // Line 1x — Form 8933 — (f) Credit transfer election amount (enter amounts transferred out a
      "form-3800.2.part3.1x_form_8933_col_f": -100000,
      // Line 1x — Form 8933 — (g) Combine columns (e) and (f) with the credit from column (d) allo
      "form-3800.2.part3.1x_form_8933_col_g": 111545,
      // Line 1x — Form 8933 — (i) Amount of column (g) applied against tax in Part II
      "form-3800.2.part3.1x_form_8933_col_i": 31957,
      // Line 2 — Add lines 1a–1zz — (e) Credits not subject to the passive activity limits
      "form-3800.2.part3.2_add_lines_1a_1zz_col_e": 211545,
      // Line 2 — Add lines 1a–1zz — (f) Credit transfer election amount (enter amounts transferred
      "form-3800.2.part3.2_add_lines_1a_1zz_col_f": -100000,
      // Line 2 — Add lines 1a–1zz — (g) Combine columns (e) and (f) with the credit from column (d
      "form-3800.2.part3.2_add_lines_1a_1zz_col_g": 111545,
      // Line 2 — Add lines 1a–1zz — (i) Amount of column (g) applied against tax in Part II
      "form-3800.2.part3.2_add_lines_1a_1zz_col_i": 31957,
      // Line 6 — Add lines 2, 3, and 5: (e) Credits not subject to the passive activity limits
      "form-3800.3.part3.6_add_lines_2_3_5_col_e": 211545,
      // Line 6 — Add lines 2, 3, and 5: (f) Credit transfer election amount (enter amounts transfe
      "form-3800.3.part3.6_add_lines_2_3_5_col_f": -100000,
      // Line 6 — Add lines 2, 3, and 5: (g) Combine columns (e) and (f) with the credit from colum
      "form-3800.3.part3.6_add_lines_2_3_5_col_g": 111545,
      // Line 6 — Add lines 2, 3, and 5: (i) Amount of column (g) applied against tax in Part II
      "form-3800.3.part3.6_add_lines_2_3_5_col_i": 31957,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 803,
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 3129,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 3932,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 6a — General business credit. Attach Form 3800
      "schedule-3.0.line.6a": 31957,
      // Line 7 — Total other nonrefundable credits. Add lines 6a through 6z
      "schedule-3.0.line.7": 31957,
      // Line 8 — Add lines 1 through 4, 5a, 5b, and 7. Enter here and on Form 1040, line 20
      "schedule-3.0.line.8": 31957,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 520000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 520000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 30000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 550000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 402,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 549598,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 549598,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 533848,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 156394,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 156394,
      // Line 20 — Amount from Schedule 3, line 8
      "form-1040.line.20": 31957,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 31957,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 124437,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 3932,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 128369,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 150000,
      // Line 25c — Federal income tax withheld from other forms (see instructions)
      "form-1040.line.25c": 1750,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 151750,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 151750,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 23381,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 23381,
    },
  },
};

export function taleneExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
