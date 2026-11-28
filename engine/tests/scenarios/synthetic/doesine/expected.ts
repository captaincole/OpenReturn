/*
 * doesine — LOCKED expected values, drafted from the engine's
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
  "form-8911-schedule-a": {
    engineFields: {
      // Line 8 — Enter the cost of the qualified alternative fuel vehicle refueling property descr
      "form-8911-schedule-a.0.line.8_refueling_property_cost": 6250,
      // Line 10 — Multiply line 8 by line 9
      "form-8911-schedule-a.0.line.10_business_use_cost": 2500,
      // Line 12 — Subtract line 11 from line 10
      "form-8911-schedule-a.0.line.12_cost_less_section_179": 2500,
      // Line 14 — Multiply line 12 by 6% (0.06) (30% (0.30) if the answer on line 13 above is "Yes
      "form-8911-schedule-a.0.line.14_tentative_business_credit": 150,
      // Line 16 — Enter the smaller of line 14 or line 15
      "form-8911-schedule-a.0.line.16_business_use_credit": 150,
      // Line 18 — Subtract line 10 from line 8
      "form-8911-schedule-a.0.line.18_personal_use_cost": 3750,
      // Line 19 — Multiply line 18 by 30% (0.30)
      "form-8911-schedule-a.0.line.19_tentative_personal_credit": 1125,
      // Line 21 — Enter the smaller of line 19 or line 20
      "form-8911-schedule-a.0.line.21_personal_use_credit": 1000,
      // MANUAL EDIT: a verified zero. Line 11, no section 179 deduction for the home charger.
      "form-8911-schedule-a.0.line.11_section_179_deduction": 0,
    },
    // MANUAL EDIT: the first copy (the home charger), checked by hand against the fact.
    renderedText: {
      "form-8911-schedule-a.0.header.identifying_number": "400-00-8916",
      "form-8911-schedule-a.0.line.2a_property_description":
        "Level 2 charger, one port, home garage",
      "form-8911-schedule-a.0.line.3a_property_address":
        "1418 West Riverside Ridge Drive, Spokane, WA 99201",
      "form-8911-schedule-a.0.line.3b_i_latitude_sign": "+",
      "form-8911-schedule-a.0.line.3b_i_latitude_degrees": "47",
      "form-8911-schedule-a.0.line.3b_i_latitude_decimal": "659214",
      "form-8911-schedule-a.0.line.3b_ii_longitude_sign": "-",
      "form-8911-schedule-a.0.line.3b_ii_longitude_degrees": "117",
      "form-8911-schedule-a.0.line.3b_ii_longitude_decimal": "438205",
      "form-8911-schedule-a.0.line.4_date_construction_began": "05/12/2025",
      "form-8911-schedule-a.0.line.5_date_placed_in_service": "05/16/2025",
      "form-8911-schedule-a.0.line.6b_census_tract_geoid": "53063002500",
      "form-8911-schedule-a.0.line.7_certification_permit_number": "SPK-TEST-25-0512",
      "form-8911-schedule-a.0.line.9_business_use_percentage": "40",
    },
    renderedChecked: [
      "form-8911-schedule-a.0.line.6a_eligible_census_tract_yes",
      "form-8911-schedule-a.0.line.13_prevailing_wage_no",
      "form-8911-schedule-a.0.line.17_main_home_yes",
    ],
  },
  "form-8911": {
    engineFields: {
      // Line A — Enter the total number of qualified alternative fuel vehicle refueling properties
      "form-8911.0.header.a_number_of_refueling_properties": 2,
      // Line 1 — Enter the total credit amount figured in Part II of Schedule(s) A (Form 8911)
      "form-8911.0.line.1_business_credit_from_schedule_a": 6570,
      // Line 3 — Business/investment use part of credit. Add lines 1 and 2
      "form-8911.0.line.3_business_investment_use_credit": 6570,
      // Line 4 — Enter the total credit amount figured in Part III of Schedule(s) A (Form 8911)
      "form-8911.0.line.4_personal_credit_from_schedule_a": 1000,
      // Line 5 — Regular tax before credits
      "form-8911.0.line.5_regular_tax_before_credits": 19701,
      // Line 7 — Net regular tax. Subtract line 6c from line 5
      "form-8911.0.line.7_net_regular_tax": 19701,
      // Line 8 — Tentative minimum tax
      "form-8911.0.line.8_tentative_minimum_tax": 10281,
      // Line 9 — Subtract line 8 from line 7
      "form-8911.0.line.9_net_tax_less_minimum_tax": 9420,
      // Line 10 — Personal use part of credit. Enter the smaller of line 4 or line 9
      "form-8911.0.line.10_personal_use_credit": 1000,
    },
  },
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
      "schedule-c.0.line.8": 1900,
      // Line 9 — Car and truck expenses
      "schedule-c.0.line.9": 3100,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 9600,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 2800,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 1450,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 1350,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 20200,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 31800,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 31800,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 31800,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 31800,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 29367,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 29367,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 29367,
      // Line 8a — Total social security wages and tips (total of boxes 3 and 7 on Form(s) W-2) and
      "schedule-se.0.line.8a": 104000,
      // Line 8d — Add lines 8a, 8b, and 8c
      "schedule-se.0.line.8d": 104000,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 72100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 3642,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 852,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 4494,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 2247,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 31800,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 31800,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 2247,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 2247,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 29553,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 29553,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 29553,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 5911,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 5911,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 117803,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 117803,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 23561,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 5911,
    },
  },
  "form-6251": {
    engineFields: {
      // Line 1a — Subtract Schedule 1-A (Form 1040), line 37, from Form 1040, 1040-SR, or 1040-NR,
      "form-6251.0.line.1a_deductions_less_schedule_1a": 21661,
      // Line 1b — Subtract line 1a from Form 1040, 1040-SR, or 1040-NR, line 11b (if less than zer
      "form-6251.0.line.1b_taxable_income_start": 111892,
      // Line 2a — If filing Schedule A (Form 1040), enter the taxes from Schedule A, line 7; other
      "form-6251.0.line.2a_taxes_or_standard_deduction": 15750,
      // Line 4 — Alternative minimum taxable income. Combine lines 1b through 3
      "form-6251.0.line.4_alternative_minimum_taxable_income": 127642,
      // Line 5 — Exemption
      "form-6251.0.line.5_exemption": 88100,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-6251.0.line.6_amti_less_exemption": 39542,
      // Line 7 — Tax on line 6: complete Part III and enter line 40 if you have capital gain distr
      "form-6251.0.line.7_tax_on_line_6": 10281,
      // Line 9 — Tentative minimum tax. Subtract line 8 from line 7
      "form-6251.0.line.9_tentative_minimum_tax": 10281,
      // Line 10 — Add Form 1040 or 1040-SR, line 16 (minus any tax from Form 4972), and Schedule 2
      "form-6251.0.line.10_regular_tax_less_credits": 19701,
    },
  },
  "form-3800": {
    engineFields: {
      // Line 1 — Credits not subject to the passive activity limit from Part III, line 2: combine
      "form-3800.0.line.1_credits_not_passive_limited": 6570,
      // Line 6 — Add lines 1, 3, 4, and 5
      "form-3800.0.line.6_total_credits_not_allowed_tmt": 6570,
      // Line 7 — Regular tax before credits
      "form-3800.0.line.7_regular_tax_before_credits": 19701,
      // Line 9 — Add lines 7 and 8
      "form-3800.0.line.9_regular_tax_plus_amt": 19701,
      // Line 10b — Certain allowable credits (see instructions)
      "form-3800.0.line.10b_certain_allowable_credits": 1000,
      // Line 10c — Add lines 10a and 10b
      "form-3800.0.line.10c_total_other_credits": 1000,
      // Line 11 — Net income tax. Subtract line 10c from line 9
      "form-3800.0.line.11_net_income_tax": 18701,
      // Line 12 — Net regular tax. Subtract line 10c from line 7. If zero or less, enter -0-
      "form-3800.0.line.12_net_regular_tax": 18701,
      // Line 14 — Tentative minimum tax
      "form-3800.0.line.14_tentative_minimum_tax": 10281,
      // Line 15 — Enter the greater of line 13 or line 14
      "form-3800.0.line.15_greater_of_line_13_or_14": 10281,
      // Line 16 — Subtract line 15 from line 11. If zero or less, enter -0-
      "form-3800.0.line.16_net_income_tax_less_line_15": 8420,
      // Line 17 — Enter the smaller of line 6 or line 16. This is the amount of your credit allowe
      "form-3800.0.line.17_credit_allowed_after_38c1_limit": 6570,
      // Line 27 — Subtract line 13 from line 11. If zero or less, enter -0-
      "form-3800.1.line.27_subtract_line_13_from_11": 18701,
      // Line 28 — Add lines 17 and 26
      "form-3800.1.line.28_add_lines_17_and_26": 6570,
      // Line 29 — Subtract line 28 from line 27. If zero or less, enter -0-
      "form-3800.1.line.29_subtract_line_28_from_27": 12131,
      // Line 38 — Credit allowed for the current year. Add lines 28 and 37
      "form-3800.1.line.38_credit_allowed_current_year": 6570,
      // Line 1s — Form 8911, Part I — (e) Credits not subject to the passive activity limits
      "form-3800.2.part3.1s_form_8911_part_i_col_e": 6570,
      // Line 1s — Form 8911, Part I — (g) Combine columns (e) and (f) with the credit from column
      "form-3800.2.part3.1s_form_8911_part_i_col_g": 6570,
      // Line 2 — Add lines 1a–1zz — (e) Credits not subject to the passive activity limits
      "form-3800.2.part3.2_add_lines_1a_1zz_col_e": 6570,
      // Line 2 — Add lines 1a–1zz — (g) Combine columns (e) and (f) with the credit from column (d
      "form-3800.2.part3.2_add_lines_1a_1zz_col_g": 6570,
      // Line 6 — Add lines 2, 3, and 5: (e) Credits not subject to the passive activity limits
      "form-3800.3.part3.6_add_lines_2_3_5_col_e": 6570,
      // Line 6 — Add lines 2, 3, and 5: (g) Combine columns (e) and (f) with the credit from colum
      "form-3800.3.part3.6_add_lines_2_3_5_col_g": 6570,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 4494,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 4494,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 6a — General business credit. Attach Form 3800
      "schedule-3.0.line.6a": 6570,
      // Line 6j — Alternative fuel vehicle refueling property credit. Attach Form 8911
      "schedule-3.0.line.6j": 1000,
      // Line 7 — Total other nonrefundable credits. Add lines 6a through 6z
      "schedule-3.0.line.7": 7570,
      // Line 8 — Add lines 1 through 4, 5a, 5b, and 7. Enter here and on Form 1040, line 20
      "schedule-3.0.line.8": 7570,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 104000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 104000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 31800,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 135800,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 2247,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 133553,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 133553,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 5911,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 21661,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 111892,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 19701,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 19701,
      // Line 20 — Amount from Schedule 3, line 8
      "form-1040.line.20": 7570,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 7570,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 12131,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 4494,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 16625,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 17500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 17500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 17500,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 875,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 875,
    },
  },
};

export function doesineExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
