/*
 * merana — LOCKED expected values, drafted from the engine's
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
  "form-8936-schedule-a": {
    engineFields: {
      // Line 18e — Enter the vehicle's gross vehicle weight rating (GVWR)
      "form-8936-schedule-a.2.line.18e_gross_vehicle_weight_rating": 9350,
      // Line 19 — Enter the cost or other basis of the vehicle
      "form-8936-schedule-a.2.line.19_commercial_vehicle_cost_basis": 61800,
      // Line 20 — Section 179 expense deduction
      "form-8936-schedule-a.2.line.20_section_179_expense_deduction": 10000,
      // Line 21 — Subtract line 20 from line 19
      "form-8936-schedule-a.2.line.21_basis_less_section_179": 51800,
      // Line 22 — Multiply line 21 by 15% (0.15) (30% (0.30) if the answer on line 18d above is "N
      "form-8936-schedule-a.2.line.22_basis_times_credit_rate": 15540,
      // Line 23 — Enter the incremental cost of the vehicle
      "form-8936-schedule-a.2.line.23_incremental_cost_vehicle": 7500,
      // Line 24 — Enter the smaller of line 22 or line 23
      "form-8936-schedule-a.2.line.24_smaller_line_22_23": 7500,
      // Line 25 — Maximum credit. Enter $7,500 ($40,000 if the vehicle's gross vehicle weight rati
      "form-8936-schedule-a.2.line.25_commercial_maximum_credit": 7500,
      // Line 26 — Enter the smaller of line 24 or line 25
      "form-8936-schedule-a.2.line.26_commercial_clean_vehicle_credit": 7500,
    },
    // Copy 1 is the van (the first vehicle fact); copies 2 and 3 are checked in tests/unit/federal/8936-schedule-a/.
    renderedText: {
      "form-8936-schedule-a.0.header.taxpayer_name": "Merana Talvesh",
      "form-8936-schedule-a.0.header.identifying_number": "400-00-8936",
      "form-8936-schedule-a.0.line.1a_vehicle_year": "2025",
      "form-8936-schedule-a.0.line.1b_vehicle_make": "Corvane",
      "form-8936-schedule-a.0.line.1c_vehicle_model": "Haul E2",
      "form-8936-schedule-a.0.line.2_vehicle_identification_number": "1CVHE2EV6SA089361",
      "form-8936-schedule-a.0.line.3_date_placed_in_service": "10/20/2025",
    },
    renderedChecked: [
      "form-8936-schedule-a.0.line.4a_transferred_credit_to_dealer_no",
      "form-8936-schedule-a.0.line.5_new_clean_vehicle_no",
      "form-8936-schedule-a.0.line.6_previously_owned_vehicle_no",
      "form-8936-schedule-a.0.line.7_qualified_commercial_vehicle_yes",
      "form-8936-schedule-a.2.line.18b_subject_to_depreciation_yes",
      "form-8936-schedule-a.2.line.18c_acquired_for_use_yes",
      "form-8936-schedule-a.2.line.18d_powered_by_gas_diesel_no",
    ],
    // A commercial vehicle skips Parts II–IV; line 18a is for an applicable entity's elective payment.
    renderedBlank: [
      "form-8936-schedule-a.0.line.4a_transferred_amount_seller_report",
      "form-8936-schedule-a.1.line.9_tentative_credit_amount",
      "form-8936-schedule-a.1.line.12_personal_use_credit_amount",
      "form-8936-schedule-a.1.line.14_vehicle_sales_price",
      "form-8936-schedule-a.1.line.17_previously_owned_credit_amount",
      "form-8936-schedule-a.2.line.18a_commercial_registration_number",
    ],
  },
  "form-8936": {
    engineFields: {
      // Line 1a — Enter the amount from line 11a of your 2025 Form 1040, 1040-SR, or 1040-NR
      "form-8936.0.line.1a_2025_form_1040_line_11a": 177541,
      // Line 2 — Add lines 1a through 1e
      "form-8936.0.line.2_2025_magi": 177541,
      // Line 3a — Enter the amount from line 11 of your 2024 Form 1040, 1040-SR, or 1040-NR
      "form-8936.0.line.3a_2024_form_1040_line_11": 72000,
      // Line 4 — Add lines 3a through 3e
      "form-8936.0.line.4_2024_magi": 72000,
      // Line 6 — Enter the total credit amount figured in Part II of Schedule(s) A (Form 8936)
      "form-8936.0.line.6_business_use_credit_schedule_a": 3000,
      // Line 8 — Business/investment use part of credit. Add lines 6 and 7
      "form-8936.0.line.8_business_investment_use_credit": 3000,
      // Line 9 — Enter the total credit amount figured in Part III of Schedule(s) A (Form 8936)
      "form-8936.0.line.9_personal_use_credit_schedule_a": 4500,
      // Line 10 — Enter the amount from Form 1040, 1040-SR, or 1040-NR, line 18
      "form-8936.0.line.10_form_1040_line_18": 28819,
      // Line 11 — Personal credits from Form 1040, 1040-SR, or 1040-NR
      "form-8936.0.line.11_personal_credits_form_1040": 3705,
      // Line 12 — Subtract line 11 from line 10. If zero or less, enter -0-
      "form-8936.0.line.12_tax_less_personal_credits": 25114,
      // Line 13 — Personal use part of credit. Enter the smaller of line 9 or line 12
      "form-8936.0.line.13_personal_use_credit": 4500,
      // Line 14 — Enter the total credit amount figured in Part IV of Schedule(s) A (Form 8936)
      "form-8936.0.line.14_previously_owned_credit_schedule_a": 3705,
      // Line 15 — Enter the amount from Form 1040, 1040-SR, or 1040-NR, line 18
      "form-8936.0.line.15_form_1040_line_18": 28819,
      // Line 17 — Subtract line 16 from line 15. If zero or less, enter -0-
      "form-8936.0.line.17_tax_less_personal_credits": 28819,
      // Line 18 — Enter the smaller of line 14 or line 17
      "form-8936.0.line.18_previously_owned_vehicle_credit": 3705,
      // Line 19 — Enter the total credit amount figured in Part V of Schedule(s) A (Form 8936)
      "form-8936.0.line.19_commercial_vehicle_credit_schedule_a": 7500,
      // Line 21 — Add lines 19 and 20
      "form-8936.0.line.21_commercial_vehicle_credit_total": 7500,
    },
    renderedText: {
      "form-8936.0.header.taxpayer_name": "Merana Talvesh",
      "form-8936.0.line.5_2024_filing_status": "S",
    },
  },
  "form-3800": {
    engineFields: {
      // Line 1 — Credits not subject to the passive activity limit from Part III, line 2: combine
      "form-3800.0.line.1_credits_not_passive_limited": 10500,
      // Line 6 — Add lines 1, 3, 4, and 5
      "form-3800.0.line.6_total_credits_not_allowed_tmt": 10500,
      // Line 7 — Regular tax before credits
      "form-3800.0.line.7_regular_tax_before_credits": 28819,
      // Line 9 — Add lines 7 and 8
      "form-3800.0.line.9_regular_tax_plus_amt": 28819,
      // Line 10b — Certain allowable credits (see instructions)
      "form-3800.0.line.10b_certain_allowable_credits": 8205,
      // Line 10c — Add lines 10a and 10b
      "form-3800.0.line.10c_total_other_credits": 8205,
      // Line 11 — Net income tax. Subtract line 10c from line 9
      "form-3800.0.line.11_net_income_tax": 20614,
      // Line 12 — Net regular tax. Subtract line 10c from line 7. If zero or less, enter -0-
      "form-3800.0.line.12_net_regular_tax": 20614,
      // Line 14 — Tentative minimum tax
      "form-3800.0.line.14_tentative_minimum_tax": 20159,
      // Line 15 — Enter the greater of line 13 or line 14
      "form-3800.0.line.15_greater_of_line_13_or_14": 20159,
      // Line 16 — Subtract line 15 from line 11. If zero or less, enter -0-
      "form-3800.0.line.16_net_income_tax_less_line_15": 455,
      // Line 17 — Enter the smaller of line 6 or line 16. This is the amount of your credit allowe
      "form-3800.0.line.17_credit_allowed_after_38c1_limit": 455,
      // Line 27 — Subtract line 13 from line 11. If zero or less, enter -0-
      "form-3800.1.line.27_subtract_line_13_from_11": 20614,
      // Line 28 — Add lines 17 and 26
      "form-3800.1.line.28_add_lines_17_and_26": 455,
      // Line 29 — Subtract line 28 from line 27. If zero or less, enter -0-
      "form-3800.1.line.29_subtract_line_28_from_27": 20159,
      // Line 38 — Credit allowed for the current year. Add lines 28 and 37
      "form-3800.1.line.38_credit_allowed_current_year": 455,
      // Line 1y — Form 8936, Part II — (e) Credits not subject to the passive activity limits
      "form-3800.2.part3.1y_form_8936_part_ii_col_e": 3000,
      // Line 1y — Form 8936, Part II — (g) Combine columns (e) and (f) with the credit from column
      "form-3800.2.part3.1y_form_8936_part_ii_col_g": 3000,
      // Line 1aa — Form 8936, Part V — (e) Credits not subject to the passive activity limits
      "form-3800.2.part3.1aa_form_8936_part_v_col_e": 7500,
      // Line 1aa — Form 8936, Part V — (g) Combine columns (e) and (f) with the credit from column
      "form-3800.2.part3.1aa_form_8936_part_v_col_g": 7500,
      // Line 2 — Add lines 1a–1zz — (e) Credits not subject to the passive activity limits
      "form-3800.2.part3.2_add_lines_1a_1zz_col_e": 10500,
      // Line 2 — Add lines 1a–1zz — (g) Combine columns (e) and (f) with the credit from column (d
      "form-3800.2.part3.2_add_lines_1a_1zz_col_g": 10500,
      // Line 6 — Add lines 2, 3, and 5: (e) Credits not subject to the passive activity limits
      "form-3800.3.part3.6_add_lines_2_3_5_col_e": 10500,
      // Line 6 — Add lines 2, 3, and 5: (g) Combine columns (e) and (f) with the credit from colum
      "form-3800.3.part3.6_add_lines_2_3_5_col_g": 10500,
    },
  },
  "form-6251": {
    engineFields: {
      // Line 1a — Subtract Schedule 1-A (Form 1040), line 37, from Form 1040, 1040-SR, or 1040-NR,
      "form-6251.0.line.1a_deductions_less_schedule_1a": 27658,
      // Line 1b — Subtract line 1a from Form 1040, 1040-SR, or 1040-NR, line 11b (if less than zer
      "form-6251.0.line.1b_taxable_income_start": 149883,
      // Line 2a — If filing Schedule A (Form 1040), enter the taxes from Schedule A, line 7; other
      "form-6251.0.line.2a_taxes_or_standard_deduction": 15750,
      // Line 4 — Alternative minimum taxable income. Combine lines 1b through 3
      "form-6251.0.line.4_alternative_minimum_taxable_income": 165633,
      // Line 5 — Exemption
      "form-6251.0.line.5_exemption": 88100,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-6251.0.line.6_amti_less_exemption": 77533,
      // Line 7 — Tax on line 6: complete Part III and enter line 40 if you have capital gain distr
      "form-6251.0.line.7_tax_on_line_6": 20159,
      // Line 9 — Tentative minimum tax. Subtract line 8 from line 7
      "form-6251.0.line.9_tentative_minimum_tax": 20159,
      // Line 10 — Add Form 1040 or 1040-SR, line 16 (minus any tax from Form 4972), and Schedule 2
      "form-6251.0.line.10_regular_tax_less_credits": 28819,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 6a — General business credit. Attach Form 3800
      "schedule-3.0.line.6a": 455,
      // Line 6f — Clean vehicle credit. Attach Form 8936
      "schedule-3.0.line.6f": 4500,
      // Line 6m — Credit for previously owned clean vehicles. Attach Form 8936
      "schedule-3.0.line.6m": 3705,
      // Line 7 — Total other nonrefundable credits. Add lines 6a through 6z
      "schedule-3.0.line.7": 8660,
      // Line 8 — Add lines 1 through 4, 5a, 5b, and 7. Enter here and on Form 1040, line 20
      "schedule-3.0.line.8": 8660,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 118000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 118000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 64000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 182000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 4459,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 177541,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 177541,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 11908,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 27658,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 149883,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 28819,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 28819,
      // Line 20 — Amount from Schedule 3, line 8
      "form-1040.line.20": 8660,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 8660,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 20159,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 8918,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 29077,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 19500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 19500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 19500,
      // Line 37 — Amount you owe
      "form-1040.line.37": 9577,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 64000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 64000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 4459,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 4459,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 8918,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 8918,
    },
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 92000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 92000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 92000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 92000,
      // Line 21 — Repairs and maintenance
      "schedule-c.0.line.21": 3000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 12400,
      // Line 13 — Depreciation and section 179 expense deduction (not included in Part III)
      "schedule-c.0.line.13": 10000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 2600,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 28000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 64000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 64000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 64000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 64000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 59104,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 59104,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 59104,
      // Line 8a — Total social security wages and tips (total of boxes 3 and 7 on Form(s) W-2) and
      "schedule-se.0.line.8a": 118000,
      // Line 8d — Add lines 8a, 8b, and 8c
      "schedule-se.0.line.8d": 118000,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 58100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 7204,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 1714,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 8918,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 4459,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 59541,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 59541,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 59541,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 11908,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 11908,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 161791,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 161791,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 32358,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 11908,
    },
  },
};

export function meranaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
