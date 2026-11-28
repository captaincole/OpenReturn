/*
 * harilin — LOCKED expected values, drafted from the engine's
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
  "schedule-f": {
    engineFields: {
      // Line 2 — Sales of livestock, produce, grains, and other products you raised
      "schedule-f.0.line.2_sales_products_raised": 236000,
      // Line 3a — Cooperative distributions (Form(s) 1099-PATR)
      "schedule-f.0.line.3a_cooperative_distributions": 64000,
      // Line 3b — Cooperative distributions: Taxable amount
      "schedule-f.0.line.3b_cooperative_distributions_taxable": 64000,
      // Line 9 — Gross income. Add amounts in the right column (lines 1c, 2, 3b, 4b, 5a, 5c, 6b, 6
      "schedule-f.0.line.9_gross_income": 300000,
      // Line 11 — Chemicals
      "schedule-f.0.line.11_chemicals": 21400,
      // Line 24b — Rent or lease: Other (land, animals, etc.)
      "schedule-f.0.line.24b_rent_other": 31000,
      // Line 25 — Repairs and maintenance
      "schedule-f.0.line.25_repairs_maintenance": 8700,
      // Line 26 — Seeds and plants
      "schedule-f.0.line.26_seeds_plants": 29500,
      // Line 14 — Depreciation and section 179 expense
      "schedule-f.0.line.14_depreciation_section_179": 26800,
      // Line 29 — Taxes
      "schedule-f.0.line.29_taxes": 4100,
      // Line 30 — Utilities
      "schedule-f.0.line.30_utilities": 2900,
      // Line 17 — Fertilizers and lime
      "schedule-f.0.line.17_fertilizers_lime": 38600,
      // Line 19 — Gasoline, fuel, and oil
      "schedule-f.0.line.19_gasoline_fuel_oil": 14200,
      // Line 20 — Insurance (other than health)
      "schedule-f.0.line.20_insurance_other_than_health": 9300,
      // Line 22 — Labor hired (less employment credits)
      "schedule-f.0.line.22_labor_hired": 62000,
      // Line 33 — Total expenses. Add lines 10 through 32f
      "schedule-f.0.line.33_total_expenses": 248500,
      // Line 34 — Net farm profit or (loss). Subtract line 33 from line 9
      "schedule-f.0.line.34_net_farm_profit_loss": 51500,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 1a — Net farm profit or (loss) from Schedule F, line 34, and farm partnerships, Sched
      "schedule-se.0.line.1a": 51500,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 51500,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 47560,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 47560,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 47560,
      // Line 8a — Total social security wages and tips (total of boxes 3 and 7 on Form(s) W-2) and
      "schedule-se.0.line.8a": 58000,
      // Line 8d — Add lines 8a, 8b, and 8c
      "schedule-se.0.line.8d": 58000,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 118100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 5897,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 1379,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 7276,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 3638,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 6 — Farm income or (loss). Attach Schedule F
      "schedule-1.0.line.6": 51500,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 51500,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 3638,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 3638,
    },
  },
  "form-8995-a-schedule-d": {
    engineFields: {
      // Line 2, column A — Qualified business income allocable to qualified payments received from
      "form-8995-a-schedule-d.0.line.2_qbi_qualified_payments_a": 11500,
      // Line 3, column A — Multiply line 2 by 9% (0.09)
      "form-8995-a-schedule-d.0.line.3_qbi_times_9_percent_a": 1035,
      // Line 4, column A — W-2 wages from trade or business allocable to the qualified payments
      "form-8995-a-schedule-d.0.line.4_w2_wages_qualified_payments_a": 15000,
      // Line 5, column A — Multiply line 4 by 50% (0.50)
      "form-8995-a-schedule-d.0.line.5_wages_times_50_percent_a": 7500,
      // Line 6, column A — Patron reduction. Enter the smaller of line 3 or line 5
      "form-8995-a-schedule-d.0.line.6_patron_reduction_a": 1035,
    },
  },
  "form-8995-a": {
    engineFields: {
      // Line 2 — Qualified business income from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.2_a": 47862,
      // Line 3 — Multiply line 2 by 20% (0.20) (Column A)
      "form-8995-a.0.line.3_a": 9572,
      // Line 4 — Allocable share of W-2 wages from the trade, business, or aggregation (Column A)
      "form-8995-a.0.line.4_a": 62000,
      // Line 5 — Multiply line 4 by 50% (0.50) (Column A)
      "form-8995-a.0.line.5_a": 31000,
      // Line 6 — Multiply line 4 by 25% (0.25) (Column A)
      "form-8995-a.0.line.6_a": 15500,
      // Line 7 — Allocable share of the unadjusted basis immediately after acquisition (UBIA) of a
      "form-8995-a.0.line.7_a": 540000,
      // Line 8 — Multiply line 7 by 2.5% (0.025) (Column A)
      "form-8995-a.0.line.8_a": 13500,
      // Line 9 — Add lines 6 and 8 (Column A)
      "form-8995-a.0.line.9_a": 29000,
      // Line 10 — Enter the greater of line 5 or line 9 (Column A)
      "form-8995-a.0.line.10_a": 31000,
      // Line 11 — W-2 wage and UBIA of qualified property limitation. Enter the smaller of line 3
      "form-8995-a.0.line.11_a": 9572,
      // Line 13 — Qualified business income deduction before patron reduction. Enter the greater o
      "form-8995-a.0.line.13_a": 9572,
      // Line 14 — Patron reduction. Enter the amount from Schedule D (Form 8995-A), line 6, if any
      "form-8995-a.0.line.14_a": 1035,
      // Line 15 — Qualified business income component. Subtract line 14 from line 13 (Column A)
      "form-8995-a.0.line.15_a": 8537,
      // Line 16 — Total qualified business income component. Add all amounts reported on line 15
      "form-8995-a.0.line.16": 8537,
      // Line 27 — Total qualified business income component from all qualified trades, businesses,
      "form-8995-a.1.line.27": 8537,
      // Line 32 — Qualified business income deduction before the income limitation. Add lines 27 a
      "form-8995-a.1.line.32": 8537,
      // Line 33 — Taxable income before qualified business income deduction
      "form-8995-a.1.line.33": 90112,
      // Line 35 — Subtract line 34 from line 33. If zero or less, enter -0-
      "form-8995-a.1.line.35": 90112,
      // Line 36 — Income limitation. Multiply line 35 by 20% (0.20)
      "form-8995-a.1.line.36": 18022,
      // Line 37 — Qualified business income deduction before the domestic production activities de
      "form-8995-a.1.line.37": 8537,
      // Line 38 — DPAD under section 199A(g) allocated from a cooperative (Form 1099-PATR box 6), at most line 33 minus line 37
      "form-8995-a.1.line.38": 2500,
      // Line 39 — Total qualified business income deduction. Add lines 37 and 38
      "form-8995-a.1.line.39": 11037,
    },
    // Line 1(b): the farm is a cooperative's patron (Form 1099-PATR box 7 above 0).
    renderedChecked: ["form-8995-a.0.part1.business_a_patron"],
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 7276,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 7276,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 58000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 58000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 51500,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 109500,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 3638,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 105862,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 105862,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 11037,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 26787,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 79075,
      // Line 16 — Tax (see instructions): the tax table row 79,050–79,100, single
      "form-1040.line.16": 12311,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 12311,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 12311,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 7276,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 19587,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 5900,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 5900,
      // Line 26 — 2025 estimated tax payments and amount applied from 2024 return
      "form-1040.line.26": 14000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 19900,
      // Line 34 — Overpaid: 19,900 − 19,587
      "form-1040.line.34": 313,
      // Line 35a — Refunded to you
      "form-1040.line.35a": 313,
    },
  },
};

export function harilinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
