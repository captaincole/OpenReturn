/*
 * someryn — LOCKED expected values, drafted from the engine's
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
  "form-1118-schedule-l": {
    engineFields: {
      // Row A(1), column 6 — Payor entity's income subject to tax in the foreign jurisdiction
      "form-1118-schedule-l.0.part1.a1_col_6": 1450000,
      // Row A(1), column 7 — Additional tax accrued in local currency in which the tax is payable
      "form-1118-schedule-l.0.part1.a1_col_7": 18500,
      // Row A(2), column 6 — Payor entity's income subject to tax in the foreign jurisdiction
      "form-1118-schedule-l.0.part1.a2_col_6": 820000,
      // Row A(2), column 7 — Additional tax accrued in local currency in which the tax is payable
      "form-1118-schedule-l.0.part1.a2_col_7": 12300,
      // Row A(3), column 6 — Payor entity's income subject to tax in the foreign jurisdiction
      "form-1118-schedule-l.0.part1.a3_col_6": 95000000,
      // Row A(3), column 7 — Additional tax accrued in local currency in which the tax is payable
      "form-1118-schedule-l.0.part1.a3_col_7": 1900000,
      // Row B(1), column 6 — Payor entity's income subject to tax in the foreign jurisdiction
      "form-1118-schedule-l.0.part1.b1_col_6": 38000000,
      // Row B(1), column 7 — Additional tax accrued in local currency in which the tax is payable
      "form-1118-schedule-l.0.part1.b1_col_7": 1140000,
      // Row B(2), column 6 — Payor entity's income subject to tax in the foreign jurisdiction
      "form-1118-schedule-l.0.part1.b2_col_6": 2600000,
      // Row B(2), column 7 — Additional tax accrued in local currency in which the tax is payable
      "form-1118-schedule-l.0.part1.b2_col_7": 41000,
      // Row A(1), column 8 — Additional tax accrued in functional currency of taxpayer's QBU or fo
      "form-1118-schedule-l.0.part1.a1_col_8": 18500,
      // Row A(1), column 10 — Additional tax accrued in U.S. dollars (divide column 7 by column 9)
      "form-1118-schedule-l.0.part1.a1_col_10": 23648,
      // Row A(1), column 11 — U.S. dollar tax of payor entity per original/amended return
      "form-1118-schedule-l.0.part1.a1_col_11": 290400,
      // Row A(1), column 12 — Revised tax accrued (add column 10 and column 11)
      "form-1118-schedule-l.0.part1.a1_col_12": 314048,
      // Row A(2), column 8 — Additional tax accrued in functional currency of taxpayer's QBU or fo
      "form-1118-schedule-l.0.part1.a2_col_8": 12300,
      // Row A(2), column 10 — Additional tax accrued in U.S. dollars (divide column 7 by column 9)
      "form-1118-schedule-l.0.part1.a2_col_10": 13312,
      // Row A(2), column 11 — U.S. dollar tax of payor entity per original/amended return
      "form-1118-schedule-l.0.part1.a2_col_11": 190000,
      // Row A(2), column 12 — Revised tax accrued (add column 10 and column 11)
      "form-1118-schedule-l.0.part1.a2_col_12": 203312,
      // Row A(3), column 8 — Additional tax accrued in functional currency of taxpayer's QBU or fo
      "form-1118-schedule-l.0.part1.a3_col_8": 12554,
      // Row A(3), column 10 — Additional tax accrued in U.S. dollars (divide column 7 by column 9)
      "form-1118-schedule-l.0.part1.a3_col_10": 12554,
      // Row A(3), column 11 — U.S. dollar tax of payor entity per original/amended return
      "form-1118-schedule-l.0.part1.a3_col_11": 160000,
      // Row A(3), column 12 — Revised tax accrued (add column 10 and column 11)
      "form-1118-schedule-l.0.part1.a3_col_12": 172554,
      // Subtotal by relation back year of taxpayer A, column 10 — Additional tax accrued in U.S. d
      "form-1118-schedule-l.0.part1.a_subtotal_col_10": 49514,
      // Subtotal by relation back year of taxpayer A, column 11 — U.S. dollar tax of payor entity
      "form-1118-schedule-l.0.part1.a_subtotal_col_11": 640400,
      // Subtotal by relation back year of taxpayer A, column 12 — Revised tax accrued (add column
      "form-1118-schedule-l.0.part1.a_subtotal_col_12": 689914,
      // Row B(1), column 8 — Additional tax accrued in functional currency of taxpayer's QBU or fo
      "form-1118-schedule-l.0.part1.b1_col_8": 1140000,
      // Row B(1), column 10 — Additional tax accrued in U.S. dollars (divide column 7 by column 9)
      "form-1118-schedule-l.0.part1.b1_col_10": 64185,
      // Row B(1), column 11 — U.S. dollar tax of payor entity per original/amended return
      "form-1118-schedule-l.0.part1.b1_col_11": 540000,
      // Row B(1), column 12 — Revised tax accrued (add column 10 and column 11)
      "form-1118-schedule-l.0.part1.b1_col_12": 604185,
      // Row B(2), column 8 — Additional tax accrued in functional currency of taxpayer's QBU or fo
      "form-1118-schedule-l.0.part1.b2_col_8": 41000,
      // Row B(2), column 10 — Additional tax accrued in U.S. dollars (divide column 7 by column 9)
      "form-1118-schedule-l.0.part1.b2_col_10": 30377,
      // Row B(2), column 11 — U.S. dollar tax of payor entity per original/amended return
      "form-1118-schedule-l.0.part1.b2_col_11": 702000,
      // Row B(2), column 12 — Revised tax accrued (add column 10 and column 11)
      "form-1118-schedule-l.0.part1.b2_col_12": 732377,
      // Subtotal by relation back year of taxpayer B, column 10 — Additional tax accrued in U.S. d
      "form-1118-schedule-l.0.part1.b_subtotal_col_10": 94562,
      // Subtotal by relation back year of taxpayer B, column 11 — U.S. dollar tax of payor entity
      "form-1118-schedule-l.0.part1.b_subtotal_col_11": 1242000,
      // Subtotal by relation back year of taxpayer B, column 12 — Revised tax accrued (add column
      "form-1118-schedule-l.0.part1.b_subtotal_col_12": 1336562,
      // Row A(1), column 6 — Payor entity's income subject to tax in the foreign jurisdiction
      "form-1118-schedule-l.1.part2.a1_col_6": 310000,
      // Row A(1), column 7 — Tax refunded or deemed refunded in local currency in which the tax is
      "form-1118-schedule-l.1.part2.a1_col_7": 6200,
      // Row A(2), column 6 — Payor entity's income subject to tax in the foreign jurisdiction
      "form-1118-schedule-l.1.part2.a2_col_6": 1200000,
      // Row A(2), column 7 — Tax refunded or deemed refunded in local currency in which the tax is
      "form-1118-schedule-l.1.part2.a2_col_7": 9100,
      // Row B(1), column 6 — Payor entity's income subject to tax in the foreign jurisdiction
      "form-1118-schedule-l.1.part2.b1_col_6": 5400000,
      // Row B(1), column 7 — Tax refunded or deemed refunded in local currency in which the tax is
      "form-1118-schedule-l.1.part2.b1_col_7": 150000,
      // Row B(2), column 6 — Payor entity's income subject to tax in the foreign jurisdiction
      "form-1118-schedule-l.1.part2.b2_col_6": 1800000,
      // Row B(2), column 7 — Tax refunded or deemed refunded in local currency in which the tax is
      "form-1118-schedule-l.1.part2.b2_col_7": 22000,
      // Row A(1), column 8 — Refunded amount in functional currency of taxpayer's QBU or foreign c
      "form-1118-schedule-l.1.part2.a1_col_8": 6200,
      // Row A(1), column 10 — Refunded amount in U.S. dollars (divide column 7 by column 9)
      "form-1118-schedule-l.1.part2.a1_col_10": 6710,
      // Row A(1), column 11 — U.S. dollar tax of payor entity per original/amended return
      "form-1118-schedule-l.1.part2.a1_col_11": 71500,
      // Row A(1), column 12 — Revised tax paid or accrued (subtract column 10 from column 11)
      "form-1118-schedule-l.1.part2.a1_col_12": 64790,
      // Row A(2), column 8 — Refunded amount in functional currency of taxpayer's QBU or foreign c
      "form-1118-schedule-l.1.part2.a2_col_8": 9100,
      // Row A(2), column 10 — Refunded amount in U.S. dollars (divide column 7 by column 9)
      "form-1118-schedule-l.1.part2.a2_col_10": 6010,
      // Row A(2), column 11 — U.S. dollar tax of payor entity per original/amended return
      "form-1118-schedule-l.1.part2.a2_col_11": 88000,
      // Row A(2), column 12 — Revised tax paid or accrued (subtract column 10 from column 11)
      "form-1118-schedule-l.1.part2.a2_col_12": 81990,
      // Subtotal by relation back year of taxpayer A, column 10 — Refunded amount in U.S. dollars
      "form-1118-schedule-l.1.part2.a_subtotal_col_10": 12720,
      // Subtotal by relation back year of taxpayer A, column 11 — U.S. dollar tax of payor entity
      "form-1118-schedule-l.1.part2.a_subtotal_col_11": 159500,
      // Subtotal by relation back year of taxpayer A, column 12 — Revised tax paid or accrued
      "form-1118-schedule-l.1.part2.a_subtotal_col_12": 146780,
      // Row B(1), column 8 — Refunded amount in functional currency of taxpayer's QBU or foreign c
      "form-1118-schedule-l.1.part2.b1_col_8": 150000,
      // Row B(1), column 10 — Refunded amount in U.S. dollars (divide column 7 by column 9)
      "form-1118-schedule-l.1.part2.b1_col_10": 30028,
      // Row B(1), column 11 — U.S. dollar tax of payor entity per original/amended return
      "form-1118-schedule-l.1.part2.b1_col_11": 210000,
      // Row B(1), column 12 — Revised tax paid or accrued (subtract column 10 from column 11)
      "form-1118-schedule-l.1.part2.b1_col_12": 179972,
      // Row B(2), column 8 — Refunded amount in functional currency of taxpayer's QBU or foreign c
      "form-1118-schedule-l.1.part2.b2_col_8": 22000,
      // Row B(2), column 10 — Refunded amount in U.S. dollars (divide column 7 by column 9)
      "form-1118-schedule-l.1.part2.b2_col_10": 16408,
      // Row B(2), column 11 — U.S. dollar tax of payor entity per original/amended return
      "form-1118-schedule-l.1.part2.b2_col_11": 95000,
      // Row B(2), column 12 — Revised tax paid or accrued (subtract column 10 from column 11)
      "form-1118-schedule-l.1.part2.b2_col_12": 78592,
      // Subtotal by relation back year of taxpayer B, column 10 — Refunded amount in U.S. dollars
      "form-1118-schedule-l.1.part2.b_subtotal_col_10": 46436,
      // Subtotal by relation back year of taxpayer B, column 11 — U.S. dollar tax of payor entity
      "form-1118-schedule-l.1.part2.b_subtotal_col_11": 305000,
      // Subtotal by relation back year of taxpayer B, column 12 — Revised tax paid or accrued
      "form-1118-schedule-l.1.part2.b_subtotal_col_12": 258564,
      // Part III, row 1, column 2 — Redetermined direct section 901 and/or 903 taxes paid or accru
      "form-1118-schedule-l.2.part3.row_1_col_2": 1516794,
      // Part III, row 1, column 3 — Direct section 901 and/or 903 taxes paid or accrued per origin
      "form-1118-schedule-l.2.part3.row_1_col_3": 1480000,
      // Part III, row 1, column 4 — Redetermined section 951(a)(1) inclusion
      "form-1118-schedule-l.2.part3.row_1_col_4": 2400000,
      // Part III, row 1, column 5 — Section 951(a)(1) inclusion per original/amended return
      "form-1118-schedule-l.2.part3.row_1_col_5": 2400000,
      // Part III, row 2, column 2 — Redetermined direct section 901 and/or 903 taxes paid or accru
      "form-1118-schedule-l.2.part3.row_2_col_2": 1650349,
      // Part III, row 2, column 3 — Direct section 901 and/or 903 taxes paid or accrued per origin
      "form-1118-schedule-l.2.part3.row_2_col_3": 1650000,
      // Part III, row 2, column 5 — Section 951(a)(1) inclusion per original/amended return
      "form-1118-schedule-l.2.part3.row_2_col_5": 2150000,
      // Part III, row 1, column 6 — Redetermined taxes deemed paid under section 960(a)
      "form-1118-schedule-l.2.part3.row_1_col_6": 410000,
      // Part III, row 1, column 7 — Section 960(a) deemed paid taxes per original/amended return
      "form-1118-schedule-l.2.part3.row_1_col_7": 410000,
      // Part III, row 1, column 8 — Redetermined section 951A inclusion
      "form-1118-schedule-l.2.part3.row_1_col_8": 3100000,
      // Part III, row 1, column 9 — Section 951A inclusion per original/amended return
      "form-1118-schedule-l.2.part3.row_1_col_9": 3100000,
      // Part III, row 1, column 10 — Redetermined taxes deemed paid under section 960(d)
      "form-1118-schedule-l.2.part3.row_1_col_10": 372000,
      // Part III, row 1, column 11 — Section 960(d) deemed paid taxes per original/amended return
      "form-1118-schedule-l.2.part3.row_1_col_11": 372000,
      // Part III, row 2, column 7 — Section 960(a) deemed paid taxes per original/amended return
      "form-1118-schedule-l.2.part3.row_2_col_7": 388000,
      // Part III, row 2, column 9 — Section 951A inclusion per original/amended return
      "form-1118-schedule-l.2.part3.row_2_col_9": 2900000,
      // Part III, row 2, column 11 — Section 960(d) deemed paid taxes per original/amended return
      "form-1118-schedule-l.2.part3.row_2_col_11": 351000,
      // Part III, row 1, column 12 — Redetermined taxes deemed paid under section 960(b)(1)
      "form-1118-schedule-l.2.part3.row_1_col_12": 45000,
      // Part III, row 1, column 13 — Section 960(b)(1) deemed paid taxes per original/amended retu
      "form-1118-schedule-l.2.part3.row_1_col_13": 45000,
      // Part III, row 1, column 16 — Amount of FTC claimed per original/amended return
      "form-1118-schedule-l.2.part3.row_1_col_16": 1950000,
      // Part III, row 2, column 13 — Section 960(b)(1) deemed paid taxes per original/amended retu
      "form-1118-schedule-l.2.part3.row_2_col_13": 38000,
      // Part III, row 2, column 16 — Amount of FTC claimed per original/amended return
      "form-1118-schedule-l.2.part3.row_2_col_16": 2080000,
      // Part IV, row 1, column 3 — Total U.S. tax liability per original/amended return
      "form-1118-schedule-l.2.part4.row_1_col_3": 2840000,
      // Part IV, row 2, column 3 — Total U.S. tax liability per original/amended return
      "form-1118-schedule-l.2.part4.row_2_col_3": 2610000,
      // Part V, row (i), column 5 — Amount of contested tax provisionally claimed as credit
      "form-1118-schedule-l.3.part5.row_1_col_5": 45000,
      // Part V, row (ii), column 5 — Amount of contested tax provisionally claimed as credit
      "form-1118-schedule-l.3.part5.row_2_col_5": 30377,
      // Part V, row (ii), column 10 — Additional tax paid, if any
      "form-1118-schedule-l.3.part5.row_2_col_10": 30377,
      // Part V, row (iii), column 5 — Amount of contested tax provisionally claimed as credit
      "form-1118-schedule-l.3.part5.row_3_col_5": 18000,
      // Part V, row (iv), column 5 — Amount of contested tax provisionally claimed as credit
      "form-1118-schedule-l.3.part5.row_4_col_5": 7000,
      // Part V, row (iv), column 9 — Tax refunded, if any
      "form-1118-schedule-l.3.part5.row_4_col_9": 6710,
      // Part V, row (v), column 5 — Amount of contested tax provisionally claimed as credit
      "form-1118-schedule-l.3.part5.row_5_col_5": 22500,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 168000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 168000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 168000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 168000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 168000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 152250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 29387,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 29387,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 29387,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 29387,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 27500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 27500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 27500,
      // Line 37 — Amount you owe
      "form-1040.line.37": 1887,
    },
  },
};

export function somerynExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
