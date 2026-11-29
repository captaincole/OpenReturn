/*
 * hadnan — LOCKED expected values, drafted from the engine's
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
  "form-3115": {
    engineFields: {
      // Line 19a — 1st preceding year ended: month
      "form-3115.2.line.19a_1st_preceding_year_month": 12,
      // Line 19a — 1st preceding year ended: year
      "form-3115.2.line.19a_1st_preceding_year_year": 2024,
      // Line 19a — 2nd preceding year ended: month
      "form-3115.2.line.19a_2nd_preceding_year_month": 12,
      // Line 19a — 2nd preceding year ended: year
      "form-3115.2.line.19a_2nd_preceding_year_year": 2023,
      // Line 19a — 3rd preceding year ended: month
      "form-3115.2.line.19a_3rd_preceding_year_month": 12,
      // Line 19a — 3rd preceding year ended: year
      "form-3115.2.line.19a_3rd_preceding_year_year": 2022,
      // Line 19a — Gross receipts for the 1st preceding year
      "form-3115.2.line.19a_1st_preceding_gross_receipts": 212000,
      // Line 19a — Gross receipts for the 2nd preceding year
      "form-3115.2.line.19a_2nd_preceding_gross_receipts": 198400,
      // Line 19a — Gross receipts for the 3rd preceding year
      "form-3115.2.line.19a_3rd_preceding_gross_receipts": 187600,
      // Line 26 — Enter the section 481(a) adjustment (indicate increase (+) or decrease (-) in in
      "form-3115.3.line.26_section_481a_adjustment": 36000,
      // Line 4b — Enter the value at the end of the tax year preceding the year of change, present
      "form-3115.5.schedd_part2.4b_ending_value_present_col_a": 84000,
      // Line 4b — Enter the value at the end of the tax year preceding the year of change, propose
      "form-3115.5.schedd_part2.4b_ending_value_proposed_col_b": 120000,
    },
  },
  "schedule-f": {
    engineFields: {
      // Line 37 — Sales of livestock, produce, grains, and other products (accrual)
      "schedule-f.1.line.37_sales_livestock_produce_accrual": 186000,
      // Line 43 — Other income (accrual): the Form 3115 parts, 36,000 + 2,000
      "schedule-f.1.line.43_other_income_accrual": 38000,
      // Line 44 — Add lines 37 through 43
      "schedule-f.1.line.44_total_income_accrual": 224000,
      // Line 45 — Inventory at beginning of the year (farm-price method)
      "schedule-f.1.line.45_inventory_beginning_of_year": 120000,
      // Line 47 — Add lines 45 and 46
      "schedule-f.1.line.47_add_lines_45_46": 120000,
      // Line 48 — Inventory at end of year
      "schedule-f.1.line.48_inventory_end_of_year": 120000,
      // Line 49 — Subtract line 48 from line 47
      "schedule-f.1.line.49_cost_products_sold": 0,
      // Line 50 — Gross income (accrual): line 44 less line 49
      "schedule-f.1.line.50_gross_income_accrual": 224000,
      // Line 9 — Gross income. Add amounts in the right column (lines 1c, 2, 3b, 4b, 5a, 5c, 6b, 6
      "schedule-f.0.line.9_gross_income": 224000,
      // Line 25 — Repairs and maintenance
      "schedule-f.0.line.25_repairs_maintenance": 7400,
      // Line 14 — Depreciation and section 179 expense
      "schedule-f.0.line.14_depreciation_section_179": 9800,
      // Line 29 — Taxes
      "schedule-f.0.line.29_taxes": 3300,
      // Line 16 — Feed
      "schedule-f.0.line.16_feed": 41000,
      // Line 30 — Utilities
      "schedule-f.0.line.30_utilities": 2400,
      // Line 17 — Fertilizers and lime
      "schedule-f.0.line.17_fertilizers_lime": 6200,
      // Line 31 — Veterinary, breeding, and medicine
      "schedule-f.0.line.31_veterinary_breeding_medicine": 5200,
      // Line 19 — Gasoline, fuel, and oil
      "schedule-f.0.line.19_gasoline_fuel_oil": 8600,
      // Line 32a — Other expenses (specify): amount
      "schedule-f.0.line.32a_other_expenses_amount": 1900,
      // Line 20 — Insurance (other than health)
      "schedule-f.0.line.20_insurance_other_than_health": 4100,
      // Line 32b — Other expenses (specify): amount
      "schedule-f.0.line.32b_other_expenses_amount": 6500,
      // Line 22 — Labor hired (less employment credits)
      "schedule-f.0.line.22_labor_hired": 28000,
      // Line 33 — Total expenses. Add lines 10 through 32f
      "schedule-f.0.line.33_total_expenses": 124400,
      // Line 34 — Net farm profit or (loss). Subtract line 33 from line 9
      "schedule-f.0.line.34_net_farm_profit_loss": 99600,
    },
  },
  "form-8582": {
    engineFields: {
      // Line 1a — Rental real estate activities with active participation: activities with net inc
      "form-8582.0.line.1a_rental_net_income": 1600,
      // Line 1d — Combine lines 1a, 1b, and 1c
      "form-8582.0.line.1d_rental_combined": 1600,
      // Line 3 — Combine lines 1d and 2d and subtract any prior year unallowed CRD
      "form-8582.0.line.3_combined": 1600,
      // Part IV Row 1 — (a) Current year net income (line 1a)
      "form-8582.0.part4.row_1_col_a_net_income": 1600,
      // Part IV Row 1 — (d) Overall gain
      "form-8582.0.part4.row_1_col_d_gain": 1600,
      // Part IV Total — (a) Current year net income (line 1a)
      "form-8582.0.part4.total_col_a_net_income": 1600,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 2 — Fair Rental Days (Property A)
      "schedule-e.0.line.2_fair_rental_days_a": 365,
      // Line 3 — Rents received (Property A)
      "schedule-e.0.line.3_rents_received_a": 24000,
      // Line 9 — Insurance (Property A)
      "schedule-e.0.line.9_insurance_a": 1400,
      // Line 12 — Mortgage interest paid to banks, etc. (Property A)
      "schedule-e.0.line.12_mortgage_interest_a": 6800,
      // Line 14 — Repairs (Property A)
      "schedule-e.0.line.14_repairs_a": 1900,
      // Line 16 — Taxes (Property A)
      "schedule-e.0.line.16_taxes_a": 3100,
      // Line 18 — Depreciation expense or depletion (Property A)
      "schedule-e.0.line.18_depreciation_or_depletion_a": 4000,
      // Line 19 — Other (list) (Property A)
      "schedule-e.0.line.19_other_a": 5200,
      // Line 20 — Total expenses. Add lines 5 through 19 (Property A)
      "schedule-e.0.line.20_total_expenses_a": 22400,
      // Line 21 — Subtract line 20 from line 3 (rents) and/or 4 (royalties) (Property A)
      "schedule-e.0.line.21_income_or_loss_a": 1600,
      // Line 23a — Total of all amounts reported on line 3 for all rental properties
      "schedule-e.0.line.23a_total_rents": 24000,
      // Line 23c — Total of all amounts reported on line 12 for all properties
      "schedule-e.0.line.23c_total_mortgage_interest": 6800,
      // Line 23d — Total of all amounts reported on line 18 for all properties
      "schedule-e.0.line.23d_total_depreciation": 4000,
      // Line 23e — Total of all amounts reported on line 20 for all properties
      "schedule-e.0.line.23e_total_expenses": 22400,
      // Line 24 — Income. Add positive amounts shown on line 21. Do not include any losses
      "schedule-e.0.line.24_income": 1600,
      // Line 26 — Total rental real estate and royalty income or (loss). Combine lines 24 and 25
      "schedule-e.0.line.26_total_income_or_loss": 1600,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 1600,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 1a — Net farm profit or (loss) from Schedule F, line 34, and farm partnerships, Sched
      "schedule-se.0.line.1a": 99600,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 99600,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 91981,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 91981,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 91981,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 11406,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 2667,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 14073,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 7037,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 1600,
      // Line 6 — Farm income or (loss). Attach Schedule F
      "schedule-1.0.line.6": 99600,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 101200,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 7037,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 7037,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 92563,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 92563,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 92563,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 18513,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 18513,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 78413,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 78413,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 15683,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 15683,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 14073,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 14073,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 101200,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 101200,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 7037,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 94163,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 94163,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 15683,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31433,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 62730,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 8714,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 8714,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 8714,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 14073,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 22787,
      // Line 37 — Amount you owe
      "form-1040.line.37": 22787,
    },
  },
};

export function hadnanExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
