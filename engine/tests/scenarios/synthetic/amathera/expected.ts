/*
 * amathera — LOCKED expected values, drafted from the engine's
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
  "form-4562": {
    engineFields: {
      // Line 1 — Maximum amount
      "form-4562.0.line.1_maximum_amount": 172600,
      // Line 2 — Total cost of section 179 property placed in service
      "form-4562.0.line.2_total_cost_section_179_property": 172600,
      // Line 3 — Threshold cost of section 179 property before reduction in limitation
      "form-4562.0.line.3_threshold_cost": 4000000,
      // Line 5 — Dollar limitation for tax year. Subtract line 4 from line 1. If zero or less, ent
      "form-4562.0.line.5_dollar_limitation": 172600,
      // Line 6, row 1 — (b) Cost (business use only)
      "form-4562.0.line.6_row1_cost": 9000,
      // Line 6, row 1 — (c) Elected cost
      "form-4562.0.line.6_row1_elected_cost": 9000,
      // Line 6, row 2 — (b) Cost (business use only)
      "form-4562.0.line.6_row2_cost": 28000,
      // Line 6, row 2 — (c) Elected cost
      "form-4562.0.line.6_row2_elected_cost": 20000,
      // Line 7 — Listed property. Enter the amount from line 29
      "form-4562.0.line.7_listed_property": 3000,
      // Line 8 — Total elected cost of section 179 property. Add amounts in column (c), lines 6 an
      "form-4562.0.line.8_total_elected_cost": 32000,
      // Line 9 — Tentative deduction. Enter the smaller of line 5 or line 8
      "form-4562.0.line.9_tentative_deduction": 32000,
      // Line 10 — Carryover of disallowed deduction from line 13 of your 2024 Form 4562
      "form-4562.0.line.10_carryover_from_2024": 4500,
      // Line 11 — Business income limitation. Enter the smaller of business income (not less than
      "form-4562.0.line.11_business_income_limitation": 30000,
      // Line 12 — Section 179 expense deduction. Add lines 9 and 10, but don't enter more than lin
      "form-4562.0.line.12_section_179_expense_deduction": 30000,
      // Line 13 — Carryover of disallowed deduction to 2026. Add lines 9 and 10, less line 12
      "form-4562.0.line.13_carryover_to_2026": 6500,
      // Line 14 — Special depreciation allowance for qualified property (other than listed propert
      "form-4562.0.line.14_special_depreciation_allowance": 10400,
      // Line 15 — Property subject to section 168(f)(1) election
      "form-4562.0.line.15_section_168f1_election": 1200,
      // Line 16 — Other depreciation (including ACRS)
      "form-4562.0.line.16_other_depreciation": 800,
      // Line 17 — MACRS deductions for assets placed in service in tax years beginning before 2025
      "form-4562.0.line.17_macrs_prior_years": 5400,
      // Line 19a (3-year property) — (c) Basis for depreciation (business/investment use only)
      "form-4562.0.line.19a_basis": 45000,
      // Line 19a (3-year property) — (g) Depreciation deduction
      "form-4562.0.line.19a_deduction": 15000,
      // Line 19b (5-year property) — (c) Basis for depreciation (business/investment use only)
      "form-4562.0.line.19b_basis": 3600,
      // Line 19b (5-year property) — (g) Depreciation deduction
      "form-4562.0.line.19b_deduction": 720,
      // Line 19c (7-year property) — (c) Basis for depreciation (business/investment use only)
      "form-4562.0.line.19c_basis": 12000,
      // Line 19c (7-year property) — (g) Depreciation deduction
      "form-4562.0.line.19c_deduction": 1715,
      // Line 20a (Class life) — (c) Basis for depreciation (business/investment use only)
      "form-4562.0.line.20a_basis": 60000,
      // Line 20a (Class life) — (g) Depreciation deduction
      "form-4562.0.line.20a_deduction": 5000,
      // Line 20b (12-year) — (c) Basis for depreciation (business/investment use only)
      "form-4562.0.line.20b_basis": 4800,
      // Line 20b (12-year) — (g) Depreciation deduction
      "form-4562.0.line.20b_deduction": 200,
      // Line 20d (40-year) — (c) Basis for depreciation (business/investment use only)
      "form-4562.0.line.20d_basis": 320000,
      // Line 20d (40-year) — (g) Depreciation deduction
      "form-4562.0.line.20d_deduction": 3000,
      // Line 20e (50-year) — (c) Basis for depreciation (business/investment use only)
      "form-4562.0.line.20e_basis": 24000,
      // Line 20e (50-year) — (g) Depreciation deduction
      "form-4562.0.line.20e_deduction": 140,
      // Line 21 — Listed property. Enter amount from line 28
      "form-4562.1.line.21_listed_property": 43917,
      // Line 22 — Total. Add amounts from line 12, lines 14 through 17, lines 19 and 20 in column
      "form-4562.1.line.22_total": 117492,
      // Line 23a — For assets shown in Part III that are placed in service during the current tax
      "form-4562.1.line.23a_section_263a_interest_basis": 6000,
      // Line 23b — For assets shown in Part III that are placed in service during the current tax
      "form-4562.1.line.23b_section_263a_other_basis": 4000,
      // Line 25 — Special depreciation allowance for qualified listed property placed in service d
      "form-4562.1.line.25_special_depreciation_allowance": 27840,
      // Line 26 — Property used more than 50% in a qualified business use: Row 1 — (d) Cost or oth
      "form-4562.1.line.26_row1_cost": 34000,
      // Line 26 — Property used more than 50% in a qualified business use: Row 1 — (e) Basis for d
      "form-4562.1.line.26_row1_basis": 16560,
      // Line 26 — Property used more than 50% in a qualified business use: Row 1 — (h) Depreciatio
      "form-4562.1.line.26_row1_depreciation": 3312,
      // Line 26 — Property used more than 50% in a qualified business use: Row 1 — (i) Elected sec
      "form-4562.1.line.26_row1_elected_section_179": 3000,
      // Line 26 — Property used more than 50% in a qualified business use: Row 2 — (d) Cost or oth
      "form-4562.1.line.26_row2_cost": 40000,
      // Line 26 — Property used more than 50% in a qualified business use: Row 2 — (e) Basis for d
      "form-4562.1.line.26_row2_basis": 34000,
      // Line 26 — Property used more than 50% in a qualified business use: Row 2 — (h) Depreciatio
      "form-4562.1.line.26_row2_depreciation": 6528,
      // Line 26 — Property used more than 50% in a qualified business use: Row 3 — (d) Cost or oth
      "form-4562.1.line.26_row3_cost": 42000,
      // Line 26 — Property used more than 50% in a qualified business use: Row 3 — (e) Basis for d
      "form-4562.1.line.26_row3_basis": 25200,
      // Line 26 — Property used more than 50% in a qualified business use: Row 3 — (h) Depreciatio
      "form-4562.1.line.26_row3_depreciation": 3400,
      // Line 27 — Property used 50% or less in a qualified business use: Row 1 — (d) Cost or other
      "form-4562.1.line.27_row1_cost": 36000,
      // Line 27 — Property used 50% or less in a qualified business use: Row 1 — (e) Basis for dep
      "form-4562.1.line.27_row1_basis": 16200,
      // Line 27 — Property used 50% or less in a qualified business use: Row 1 — (h) Depreciation
      "form-4562.1.line.27_row1_depreciation": 2637,
      // Line 27 — Property used 50% or less in a qualified business use: Row 2 — (d) Cost or other
      "form-4562.1.line.27_row2_cost": 5000,
      // Line 27 — Property used 50% or less in a qualified business use: Row 2 — (e) Basis for dep
      "form-4562.1.line.27_row2_basis": 2000,
      // Line 27 — Property used 50% or less in a qualified business use: Row 2 — (h) Depreciation
      "form-4562.1.line.27_row2_depreciation": 200,
      // Line 28 — Add amounts in column (h), lines 25 through 27
      "form-4562.1.line.28_total_listed_depreciation": 43917,
      // Line 29 — Add amounts in column (i), line 26
      "form-4562.1.line.29_total_section_179_listed": 3000,
      // Line 30 — Total business/investment miles driven during the year (don't include commuting
      "form-4562.1.line.30_vehicle1_business_miles": 13500,
      // Line 30 — Total business/investment miles driven during the year (don't include commuting
      "form-4562.1.line.30_vehicle2_business_miles": 17000,
      // Line 30 — Total business/investment miles driven during the year (don't include commuting
      "form-4562.1.line.30_vehicle3_business_miles": 4500,
      // Line 31 — Total commuting miles driven during the year: (c) Vehicle 3
      "form-4562.1.line.31_vehicle3_commuting_miles": 1000,
      // Line 32 — Total other personal (noncommuting) miles driven: (a) Vehicle 1
      "form-4562.1.line.32_vehicle1_personal_miles": 1500,
      // Line 32 — Total other personal (noncommuting) miles driven: (b) Vehicle 2
      "form-4562.1.line.32_vehicle2_personal_miles": 3000,
      // Line 32 — Total other personal (noncommuting) miles driven: (c) Vehicle 3
      "form-4562.1.line.32_vehicle3_personal_miles": 4500,
      // Line 33 — Total miles driven during the year. Add lines 30 through 32: (a) Vehicle 1
      "form-4562.1.line.33_vehicle1_total_miles": 15000,
      // Line 33 — Total miles driven during the year. Add lines 30 through 32: (b) Vehicle 2
      "form-4562.1.line.33_vehicle2_total_miles": 20000,
      // Line 33 — Total miles driven during the year. Add lines 30 through 32: (c) Vehicle 3
      "form-4562.1.line.33_vehicle3_total_miles": 10000,
      // Line 42 — Amortization of costs that begins during your 2025 tax year, row 1 — (c) Amortiz
      "form-4562.2.line.42_row1_amortizable_amount": 18000,
      // Line 42 — Amortization of costs that begins during your 2025 tax year, row 1 — (f) Amortiz
      "form-4562.2.line.42_row1_amortization": 1200,
      // Line 43 — Amortization of costs that began before your 2025 tax year
      "form-4562.2.line.43_prior_year_amortization": 300,
      // Line 44 — Total. Add amounts in column (f)
      "form-4562.2.line.44_total": 1500,
    },
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 402000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 402000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 402000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 402000,
      // Line 21 — Repairs and maintenance
      "schedule-c.0.line.21": 30000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 18000,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 22000,
      // Line 13 — Depreciation and section 179 expense deduction (not included in Part III)
      "schedule-c.0.line.13": 117492,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 24000,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 9008,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 180000,
      // Line 27b — Other expenses (from line 48)
      "schedule-c.0.line.27b": 1500,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 402000,
      // Part V — Other expenses: amount (row 1)
      "schedule-c.1.line.48_amount_1": 1500,
      // Line 48 — Total other expenses
      "schedule-c.1.line.48": 1500,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 2 — Fair Rental Days (Property A)
      "schedule-e.0.line.2_fair_rental_days_a": 275,
      // Line 3 — Rents received (Property A)
      "schedule-e.0.line.3_rents_received_a": 48000,
      // Line 9 — Insurance (Property A)
      "schedule-e.0.line.9_insurance_a": 1500,
      // Line 14 — Repairs (Property A)
      "schedule-e.0.line.14_repairs_a": 1125,
      // Line 16 — Taxes (Property A)
      "schedule-e.0.line.16_taxes_a": 4000,
      // Line 18 — Depreciation expense or depletion (Property A)
      "schedule-e.0.line.18_depreciation_or_depletion_a": 6375,
      // Line 20 — Total expenses. Add lines 5 through 19 (Property A)
      "schedule-e.0.line.20_total_expenses_a": 13000,
      // Line 21 — Subtract line 20 from line 3 (rents) and/or 4 (royalties) (Property A)
      "schedule-e.0.line.21_income_or_loss_a": 35000,
      // Line 23a — Total of all amounts reported on line 3 for all rental properties
      "schedule-e.0.line.23a_total_rents": 48000,
      // Line 23d — Total of all amounts reported on line 18 for all properties
      "schedule-e.0.line.23d_total_depreciation": 6375,
      // Line 23e — Total of all amounts reported on line 20 for all properties
      "schedule-e.0.line.23e_total_expenses": 13000,
      // Line 24 — Income. Add positive amounts shown on line 21. Do not include any losses
      "schedule-e.0.line.24_income": 35000,
      // Line 26 — Total rental real estate and royalty income or (loss). Combine lines 24 and 25
      "schedule-e.0.line.26_total_income_or_loss": 35000,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 35000,
    },
  },
  "form-8582": {
    engineFields: {
      // Line 1a — Activities with net income (rental real estate)
      "form-8582.0.line.1a_rental_net_income": 35000,
      // Line 1d — Combine lines 1a, 1b, and 1c
      "form-8582.0.line.1d_rental_combined": 35000,
      // Line 3 — Combine lines 1d and 2c
      "form-8582.0.line.3_combined": 35000,
      // Part IV row 1 — (a) Net income
      "form-8582.0.part4.row_1_col_a_net_income": 35000,
      // Part IV row 1 — (d) Overall gain
      "form-8582.0.part4.row_1_col_d_gain": 35000,
      // Part IV total — (a) Net income
      "form-8582.0.part4.total_col_a_net_income": 35000,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 35000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 35000,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 19250,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 19250,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 3850,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 35000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 35000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 35000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 35000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 19250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 2075,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 2075,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 2075,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 2075,
      // Line 37 — Amount you owe
      "form-1040.line.37": 2075,
    },
  },
};

export function amatheraExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
