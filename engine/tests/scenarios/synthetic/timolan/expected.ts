/*
 * timolan — LOCKED expected values, drafted from the engine's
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
  "form-1118-schedule-i": {
    engineFields: {
      // Line A, column (2) — Gross foreign oil and gas extraction income
      "form-1118-schedule-i.0.part1.a_col_2": 3000000,
      // Line A, column (3) — Gross foreign oil related income
      "form-1118-schedule-i.0.part1.a_col_3": 400000,
      // Line A, column (6) — Total (add columns 2 through 5)
      "form-1118-schedule-i.0.part1.a_col_6": 3400000,
      // Line B, column (4) — Inclusions under sections 951(a)(1) and 951A
      "form-1118-schedule-i.0.part1.b_col_4": 1250000,
      // Line B, column (6) — Total (add columns 2 through 5)
      "form-1118-schedule-i.0.part1.b_col_6": 1250000,
      // Line C, column (2) — Gross foreign oil and gas extraction income
      "form-1118-schedule-i.0.part1.c_col_2": 800000,
      // Line C, column (4) — Inclusions under sections 951(a)(1) and 951A
      "form-1118-schedule-i.0.part1.c_col_4": 300000,
      // Line C, column (6) — Total (add columns 2 through 5)
      "form-1118-schedule-i.0.part1.c_col_6": 1100000,
      // Line D, column (3) — Gross foreign oil related income
      "form-1118-schedule-i.0.part1.d_col_3": 120000,
      // Line D, column (5) — Other
      "form-1118-schedule-i.0.part1.d_col_5": 450000,
      // Line D, column (6) — Total (add columns 2 through 5)
      "form-1118-schedule-i.0.part1.d_col_6": 570000,
      // Line E, column (2) — Gross foreign oil and gas extraction income
      "form-1118-schedule-i.0.part1.e_col_2": 200000,
      // Line E, column (6) — Total (add columns 2 through 5)
      "form-1118-schedule-i.0.part1.e_col_6": 200000,
      // Line F, column (3) — Gross foreign oil related income
      "form-1118-schedule-i.0.part1.f_col_3": 250000,
      // Line F, column (6) — Total (add columns 2 through 5)
      "form-1118-schedule-i.0.part1.f_col_6": 250000,
      // Totals, column (2) — Gross foreign oil and gas extraction income
      "form-1118-schedule-i.0.part1.total_col_2": 4000000,
      // Totals, column (3) — Gross foreign oil related income
      "form-1118-schedule-i.0.part1.total_col_3": 770000,
      // Totals, column (4) — Inclusions under sections 951(a)(1) and 951A
      "form-1118-schedule-i.0.part1.total_col_4": 1550000,
      // Totals, column (5) — Other
      "form-1118-schedule-i.0.part1.total_col_5": 450000,
      // Totals, column (6) — Total (add columns 2 through 5)
      "form-1118-schedule-i.0.part1.total_col_6": 6770000,
      // Line A, column (7) — Allocable deductions
      "form-1118-schedule-i.0.part1.a_col_7": 900000,
      // Line A, column (8) — Apportioned deductions
      "form-1118-schedule-i.0.part1.a_col_8": 150000,
      // Line A, column (9) — Total (add columns 7 and 8)
      "form-1118-schedule-i.0.part1.a_col_9": 1050000,
      // Line A, column (10) — Taxable income (column 6 minus column 9)
      "form-1118-schedule-i.0.part1.a_col_10": 2350000,
      // Line A, column (11) — Foreign oil and gas taxes paid or accrued
      "form-1118-schedule-i.0.part1.a_col_11": 1050000,
      // Line A, column (13) — Total foreign oil and gas taxes (add columns 11 and 12)
      "form-1118-schedule-i.0.part1.a_col_13": 1050000,
      // Line B, column (8) — Apportioned deductions
      "form-1118-schedule-i.0.part1.b_col_8": 50000,
      // Line B, column (9) — Total (add columns 7 and 8)
      "form-1118-schedule-i.0.part1.b_col_9": 50000,
      // Line B, column (10) — Taxable income (column 6 minus column 9)
      "form-1118-schedule-i.0.part1.b_col_10": 1200000,
      // Line B, column (12) — Foreign oil and gas taxes deemed paid
      "form-1118-schedule-i.0.part1.b_col_12": 380000,
      // Line B, column (13) — Total foreign oil and gas taxes (add columns 11 and 12)
      "form-1118-schedule-i.0.part1.b_col_13": 380000,
      // Line C, column (7) — Allocable deductions
      "form-1118-schedule-i.0.part1.c_col_7": 260000,
      // Line C, column (8) — Apportioned deductions
      "form-1118-schedule-i.0.part1.c_col_8": 40000,
      // Line C, column (9) — Total (add columns 7 and 8)
      "form-1118-schedule-i.0.part1.c_col_9": 300000,
      // Line C, column (10) — Taxable income (column 6 minus column 9)
      "form-1118-schedule-i.0.part1.c_col_10": 800000,
      // Line C, column (11) — Foreign oil and gas taxes paid or accrued
      "form-1118-schedule-i.0.part1.c_col_11": 300000,
      // Line C, column (12) — Foreign oil and gas taxes deemed paid
      "form-1118-schedule-i.0.part1.c_col_12": 90000,
      // Line C, column (13) — Total foreign oil and gas taxes (add columns 11 and 12)
      "form-1118-schedule-i.0.part1.c_col_13": 390000,
      // Line D, column (7) — Allocable deductions
      "form-1118-schedule-i.0.part1.d_col_7": 70000,
      // Line D, column (8) — Apportioned deductions
      "form-1118-schedule-i.0.part1.d_col_8": 30000,
      // Line D, column (9) — Total (add columns 7 and 8)
      "form-1118-schedule-i.0.part1.d_col_9": 100000,
      // Line D, column (10) — Taxable income (column 6 minus column 9)
      "form-1118-schedule-i.0.part1.d_col_10": 470000,
      // Line D, column (11) — Foreign oil and gas taxes paid or accrued
      "form-1118-schedule-i.0.part1.d_col_11": 150000,
      // Line D, column (13) — Total foreign oil and gas taxes (add columns 11 and 12)
      "form-1118-schedule-i.0.part1.d_col_13": 150000,
      // Line E, column (7) — Allocable deductions
      "form-1118-schedule-i.0.part1.e_col_7": 380000,
      // Line E, column (8) — Apportioned deductions
      "form-1118-schedule-i.0.part1.e_col_8": 20000,
      // Line E, column (9) — Total (add columns 7 and 8)
      "form-1118-schedule-i.0.part1.e_col_9": 400000,
      // Line E, column (10) — Taxable income (column 6 minus column 9)
      "form-1118-schedule-i.0.part1.e_col_10": -200000,
      // Line E, column (11) — Foreign oil and gas taxes paid or accrued
      "form-1118-schedule-i.0.part1.e_col_11": 15000,
      // Line E, column (13) — Total foreign oil and gas taxes (add columns 11 and 12)
      "form-1118-schedule-i.0.part1.e_col_13": 15000,
      // Line F, column (7) — Allocable deductions
      "form-1118-schedule-i.0.part1.f_col_7": 60000,
      // Line F, column (8) — Apportioned deductions
      "form-1118-schedule-i.0.part1.f_col_8": 10000,
      // Line F, column (9) — Total (add columns 7 and 8)
      "form-1118-schedule-i.0.part1.f_col_9": 70000,
      // Line F, column (10) — Taxable income (column 6 minus column 9)
      "form-1118-schedule-i.0.part1.f_col_10": 180000,
      // Line F, column (11) — Foreign oil and gas taxes paid or accrued
      "form-1118-schedule-i.0.part1.f_col_11": 25000,
      // Line F, column (13) — Total foreign oil and gas taxes (add columns 11 and 12)
      "form-1118-schedule-i.0.part1.f_col_13": 25000,
      // Totals, column (7) — Allocable deductions
      "form-1118-schedule-i.0.part1.total_col_7": 1670000,
      // Totals, column (8) — Apportioned deductions
      "form-1118-schedule-i.0.part1.total_col_8": 300000,
      // Totals, column (9) — Total (add columns 7 and 8)
      "form-1118-schedule-i.0.part1.total_col_9": 1970000,
      // Totals, column (10) — Taxable income (column 6 minus column 9)
      "form-1118-schedule-i.0.part1.total_col_10": 4800000,
      // Totals, column (11) — Foreign oil and gas taxes paid or accrued
      "form-1118-schedule-i.0.part1.total_col_11": 1540000,
      // Totals, column (12) — Foreign oil and gas taxes deemed paid
      "form-1118-schedule-i.0.part1.total_col_12": 470000,
      // Totals, column (13) — Total foreign oil and gas taxes (add columns 11 and 12)
      "form-1118-schedule-i.0.part1.total_col_13": 2010000,
      // Part II, Line 1 — Combined foreign oil and gas income
      "form-1118-schedule-i.1.part2.1_combined_foreign_oil_gas_income": 4500000,
      // Part II, Line 2 — Multiply line 1 by the highest rate of tax under section 11(b)
      "form-1118-schedule-i.1.part2.2_line_1_times_highest_rate": 945000,
      // Part II, Line 3 — Total taxes (from Part I, column 13, "Totals" line)
      "form-1118-schedule-i.1.part2.3_total_taxes_part1": 2010000,
      // Part II, Line 4 — Reduction (subtract line 2 from line 3; if zero or less, enter -0-). Ent
      "form-1118-schedule-i.1.part2.4_reduction": 1065000,
      // Part III, Line 1 — Excess section 907(a) limitation: 945,000 − 2,010,000 is below 0. MANUAL EDIT: the draft leaves out a 0.
      "form-1118-schedule-i.1.part3.1_excess_907a_limitation": 0,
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
      "form-1040.line.16": 35867,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 35867,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 35867,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 35867,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 35000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 35000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 35000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 867,
    },
  },
};

export function timolanExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
