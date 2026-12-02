/*
 * darlin — LOCKED expected values, drafted from the engine's
 * output on 2026-12-02 (scripts/draftExpected.ts).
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
  "form-172": {
    engineFields: {
      // Line 1 — For individuals, subtract your standard deduction or itemized deductions from you
      "form-172.0.part1.1_agi_less_deductions": 9900,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 6 — Farm income or (loss). Attach Schedule F
      "schedule-1.0.line.6": -45000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": -45000,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 86000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 86000,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 400,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": -45000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 41400,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 41400,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 41400,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 9900,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 993,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 993,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 993,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 993,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 6200,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 6200,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 6200,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 5207,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 5207,
    },
  },
  "schedule-f": {
    engineFields: {
      // Line 2 — Sales of livestock, produce, grains, and other products you raised
      "schedule-f.0.line.2_sales_products_raised": 52000,
      // Line 9 — Gross income. Add amounts in the right column (lines 1c, 2, 3b, 4b, 5a, 5c, 6b, 6
      "schedule-f.0.line.9_gross_income": 52000,
      // Line 24b — Rent or lease: Other (land, animals, etc.)
      "schedule-f.0.line.24b_rent_other": 20000,
      // Line 25 — Repairs and maintenance
      "schedule-f.0.line.25_repairs_maintenance": 7500,
      // Line 29 — Taxes
      "schedule-f.0.line.29_taxes": 3000,
      // Line 16 — Feed
      "schedule-f.0.line.16_feed": 48000,
      // Line 31 — Veterinary, breeding, and medicine
      "schedule-f.0.line.31_veterinary_breeding_medicine": 8500,
      // Line 19 — Gasoline, fuel, and oil
      "schedule-f.0.line.19_gasoline_fuel_oil": 6000,
      // Line 20 — Insurance (other than health)
      "schedule-f.0.line.20_insurance_other_than_health": 4000,
      // Line 33 — Total expenses. Add lines 10 through 32f
      "schedule-f.0.line.33_total_expenses": 97000,
      // Line 34 — Net farm profit or (loss). Subtract line 33 from line 9
      "schedule-f.0.line.34_net_farm_profit_loss": -45000,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": -45000,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": -45000,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 9900,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 9900,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 1980,
      // Line 16 — Total qualified business (loss) carryforward. Combine lines 2 and 3. If greater
      "form-8995.0.line.16": 45000,
    },
  },
};

export function darlinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
