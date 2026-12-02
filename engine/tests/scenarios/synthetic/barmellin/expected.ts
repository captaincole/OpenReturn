/*
 * barmellin — LOCKED expected values, drafted from the engine's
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
  "form-5695": {
    engineFields: {
      // Line 1 — Qualified solar electric property costs
      "form-5695.0.line.1": 18000,
      // Line 2 — Qualified solar water heating property costs
      "form-5695.0.line.2": 4200,
      // Line 3 — Qualified small wind energy property costs
      "form-5695.0.line.3": 6500,
      // Line 4 — Qualified geothermal heat pump property costs
      "form-5695.0.line.4": 9000,
      // Line 5b — Qualified battery storage technology costs
      "form-5695.0.line.5b": 11000,
      // Line 6a — Add lines 1 through 5b
      "form-5695.0.line.6a": 48700,
      // Line 6b — Multiply line 6a by 30% (0.30)
      "form-5695.0.line.6b": 14610,
      // Line 8 — Qualified fuel cell property costs
      "form-5695.0.line.8": 3334,
      // Line 9 — Multiply line 8 by 30% (0.30)
      "form-5695.0.line.9": 1000,
      // Line 10 — Kilowatt capacity of property on line 8 (whole kW portion)
      "form-5695.0.line.10_whole_kw": 1,
      // Line 10 — Kilowatt capacity of property on line 8 (decimal portion)
      "form-5695.0.line.10_decimal_kw": 5,
      // Line 10 — Kilowatt capacity result multiplied by $1,000
      "form-5695.0.line.10_kw_result": 1500,
      // Line 11 — Enter the smaller of line 9 or line 10
      "form-5695.0.line.11": 1000,
      // Line 12 — Credit carryforward from 2024
      "form-5695.0.line.12": 1250,
      // Line 13 — Add lines 6b, 11, and 12
      "form-5695.0.line.13": 16860,
      // Line 14 — Limitation based on tax liability
      "form-5695.0.line.14": 9617,
      // Line 15 — Residential clean energy credit (smaller of line 13 or line 14)
      "form-5695.0.line.15": 9617,
      // Line 16 — Credit carryforward to 2026
      "form-5695.0.line.16": 7243,
      // Line 18a — Cost of insulation material or system
      "form-5695.1.line.18a": 2000,
      // Line 18b — Multiply line 18a by 30% (not more than $1,200)
      "form-5695.1.line.18b": 600,
      // Line 19a — Cost of the most expensive exterior door bought
      "form-5695.1.line.19a": 1150,
      // Line 19c — Multiply line 19a by 30% (not more than $250)
      "form-5695.1.line.19c": 250,
      // Line 19d — Cost of the two next most expensive doors
      "form-5695.1.line.19d": 1540,
      // Line 19d(i) — Cost of the door
      "form-5695.1.line.19d_i_cost": 900,
      // Line 19d(ii) — Cost of the door
      "form-5695.1.line.19d_ii_cost": 640,
      // Line 19e — Cost of all other qualifying exterior doors (enter -0- if none)
      "form-5695.1.line.19e": 520,
      // Line 19f — Add lines 19d and 19e
      "form-5695.1.line.19f": 2060,
      // Line 19g — Multiply line 19f by 30%
      "form-5695.1.line.19g": 618,
      // Line 19h — Add lines 19c and 19g (not more than $500)
      "form-5695.1.line.19h": 500,
      // Line 20a — Cost of the four most expensive windows/skylights
      "form-5695.1.line.20a": 2275,
      // Line 20a(i) — Cost of the window/skylight
      "form-5695.1.line.20a_i_cost": 780,
      // Line 20a(ii) — Cost of the window/skylight
      "form-5695.1.line.20a_ii_cost": 610,
      // Line 20a(iii) — Cost of the window/skylight
      "form-5695.1.line.20a_iii_cost": 455,
      // Line 20a(iv) — Cost of the window/skylight
      "form-5695.1.line.20a_iv_cost": 430,
      // Line 20b — Cost of all other exterior windows and skylights (enter -0- if none)
      "form-5695.1.line.20b": 325,
      // Line 20c — Add lines 20a and 20b
      "form-5695.1.line.20c": 2600,
      // Line 20d — Multiply line 20c by 30% (not more than $600)
      "form-5695.1.line.20d": 600,
      // Line 22a — Cost of most expensive central air conditioner
      "form-5695.2.line.22a": 3400,
      // Line 22b — Cost of all other central air conditioners
      "form-5695.2.line.22b": 1600,
      // Line 22c — Add lines 22a and 22b
      "form-5695.2.line.22c": 5000,
      // Line 22d — Multiply line 22c by 30% (0.30)
      "form-5695.2.line.22d": 600,
      // Line 23a — Cost of most expensive natural gas, propane, or oil water heater
      "form-5695.2.line.23a": 2750,
      // Line 23a(i) — Cost of water heater
      "form-5695.2.line.23a_i_cost": 1450,
      // Line 23a(ii) — Cost of water heater
      "form-5695.2.line.23a_ii_cost": 1300,
      // Line 23b — Cost of all other natural gas, propane, or oil water heaters
      "form-5695.2.line.23b": 1100,
      // Line 23c — Add lines 23a and 23b
      "form-5695.2.line.23c": 3850,
      // Line 23d — Multiply line 23c by 30% (0.30)
      "form-5695.2.line.23d": 600,
      // Line 24a — Cost of most expensive natural gas, propane, or oil furnace or hot water boiler
      "form-5695.2.line.24a": 2900,
      // Line 24b — Cost of all other natural gas, propane, or oil furnace or hot water boilers
      "form-5695.2.line.24b": 2100,
      // Line 24c — Add lines 24a and 24b
      "form-5695.2.line.24c": 5000,
      // Line 24d — Multiply line 24c by 30% (0.30)
      "form-5695.2.line.24d": 600,
      // Line 25c — Cost of improvements or replacement of enabling property
      "form-5695.2.line.25c": 2150,
      // Line 25e — Multiply line 25c by 30% (0.30)
      "form-5695.2.line.25e": 600,
      // Line 26b — Enter the cost of the home energy audits
      "form-5695.3.line.26b": 400,
      // Line 26c — Multiply line 26b by 30% (0.30). Enter the results. Do not enter more than $150
      "form-5695.3.line.26c": 120,
      // Line 27 — Add lines 18b, 19h, 20d, 22d, 23d, 24d, 25e, and 26c
      "form-5695.3.line.27": 4220,
      // Line 28 — Enter the smaller of line 27 or $1,200
      "form-5695.3.line.28": 1200,
      // Line 29a — Enter the cost of the most expensive electric or natural gas heat pump
      "form-5695.3.line.29a": 6000,
      // Line 29b — Enter the cost of all other electric or natural gas heat pumps. If none, enter
      "form-5695.3.line.29b": 2500,
      // Line 29c — Enter the cost of the most expensive electric or natural gas heat pump water he
      "form-5695.3.line.29c": 3800,
      // Line 29d — Enter the cost of all other electric or natural gas heat pump water heaters. If
      "form-5695.3.line.29d": 2200,
      // Line 29e — Enter the cost of the most expensive biomass stove or boiler
      "form-5695.3.line.29e": 4000,
      // Line 29f — Enter the cost of all other biomass stoves and biomass boilers. If none, enter
      "form-5695.3.line.29f": 1500,
      // Line 29g — Add lines 29a through 29f
      "form-5695.3.line.29g": 20000,
      // Line 29h — Multiply line 29g by 30% (0.30). Enter the results. Do not enter more than $2,0
      "form-5695.3.line.29h": 1538,
      // Line 30 — Add lines 28 and 29h
      "form-5695.3.line.30": 2738,
      // Line 31 — Limitation based on tax liability. Enter the amount from the Energy Efficient Ho
      "form-5695.3.line.31": 12355,
      // Line 32 — Energy efficient home improvement credit. Enter the smaller of line 30 or line 3
      "form-5695.3.line.32": 2738,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 5a — Residential clean energy credit from Form 5695, line 15
      "schedule-3.0.line.5a": 9617,
      // Line 5b — Energy efficient home improvement credit from Form 5695, line 32
      "schedule-3.0.line.5b": 2738,
      // Line 8 — Add lines 1 through 4, 5a, 5b, and 7. Enter here and on Form 1040, line 20
      "schedule-3.0.line.8": 12355,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 95000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 95000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 95000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 95000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 95000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 79250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 12355,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 12355,
      // Line 20 — Amount from Schedule 3, line 8
      "form-1040.line.20": 12355,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 12355,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 11200,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 11200,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 11200,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 11200,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 11200,
    },
  },
};

export function barmellinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
