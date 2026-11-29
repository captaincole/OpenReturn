/*
 * kaisel — LOCKED expected values, drafted from the engine's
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
  "form-1116-schedule-c": {
    engineFields: {
      // Part I, relation back year A, row (1) — 6. Payor's income subject to tax in the foreign ju
      "form-1116-schedule-c.0.part1.a1_col_6_payor_income": 118400,
      // Part I, relation back year A, row (1) — 7. Additional tax accrued in local currency in whi
      "form-1116-schedule-c.0.part1.a1_col_7_tax_local_currency": 3150,
      // Part I, relation back year A, row (1) — 8. Additional tax accrued in functional currency o
      "form-1116-schedule-c.0.part1.a1_col_8_tax_functional_currency": 3408,
      // Part I, relation back year A, row (1) — 10. Additional tax accrued in U.S. dollars (divide
      "form-1116-schedule-c.0.part1.a1_col_10_tax_usd": 3408,
      // Part I, relation back year A, row (1) — 11. U.S. dollar tax of payor reported on original/
      "form-1116-schedule-c.0.part1.a1_col_11_payor_tax_reported": 27860,
      // Part I, relation back year A, row (1) — 12. Revised tax accrued (add column 10 and column
      "form-1116-schedule-c.0.part1.a1_col_12_revised_tax_accrued": 31268,
      // Part I, relation back year A, row (2) — 6. Payor's income subject to tax in the foreign ju
      "form-1116-schedule-c.0.part1.a2_col_6_payor_income": 42000,
      // Part I, relation back year A, row (2) — 7. Additional tax accrued in local currency in whi
      "form-1116-schedule-c.0.part1.a2_col_7_tax_local_currency": 880,
      // Part I, relation back year A, row (2) — 8. Additional tax accrued in functional currency o
      "form-1116-schedule-c.0.part1.a2_col_8_tax_functional_currency": 880,
      // Part I, relation back year A, row (2) — 10. Additional tax accrued in U.S. dollars (divide
      "form-1116-schedule-c.0.part1.a2_col_10_tax_usd": 1124,
      // Part I, relation back year A, row (2) — 11. U.S. dollar tax of payor reported on original/
      "form-1116-schedule-c.0.part1.a2_col_11_payor_tax_reported": 6210,
      // Part I, relation back year A, row (2) — 12. Revised tax accrued (add column 10 and column
      "form-1116-schedule-c.0.part1.a2_col_12_revised_tax_accrued": 7334,
      // Part I, relation back year A, row (3) — 6. Payor's income subject to tax in the foreign ju
      "form-1116-schedule-c.0.part1.a3_col_6_payor_income": 6800000,
      // Part I, relation back year A, row (3) — 7. Additional tax accrued in local currency in whi
      "form-1116-schedule-c.0.part1.a3_col_7_tax_local_currency": 270000,
      // Part I, relation back year A, row (3) — 8. Additional tax accrued in functional currency o
      "form-1116-schedule-c.0.part1.a3_col_8_tax_functional_currency": 1783,
      // Part I, relation back year A, row (3) — 10. Additional tax accrued in U.S. dollars (divide
      "form-1116-schedule-c.0.part1.a3_col_10_tax_usd": 1783,
      // Part I, relation back year A, row (3) — 11. U.S. dollar tax of payor reported on original/
      "form-1116-schedule-c.0.part1.a3_col_11_payor_tax_reported": 3950,
      // Part I, relation back year A, row (3) — 12. Revised tax accrued (add column 10 and column
      "form-1116-schedule-c.0.part1.a3_col_12_revised_tax_accrued": 5733,
      // Part I, relation back year A — Subtotal by relation back year of taxpayer, column 10, addi
      "form-1116-schedule-c.0.part1.a_subtotal_col_10_tax_usd": 6315,
      // Part I, relation back year A — Subtotal by relation back year of taxpayer, column 11, U.S.
      "form-1116-schedule-c.0.part1.a_subtotal_col_11_payor_tax_reported": 38020,
      // Part I, relation back year A — Subtotal by relation back year of taxpayer, column 12, revi
      "form-1116-schedule-c.0.part1.a_subtotal_col_12_revised_tax_accrued": 44335,
      // Part I, relation back year B, row (1) — 6. Payor's income subject to tax in the foreign ju
      "form-1116-schedule-c.0.part1.b1_col_6_payor_income": 109000,
      // Part I, relation back year B, row (1) — 7. Additional tax accrued in local currency in whi
      "form-1116-schedule-c.0.part1.b1_col_7_tax_local_currency": 1640,
      // Part I, relation back year B, row (1) — 8. Additional tax accrued in functional currency o
      "form-1116-schedule-c.0.part1.b1_col_8_tax_functional_currency": 1773,
      // Part I, relation back year B, row (1) — 10. Additional tax accrued in U.S. dollars (divide
      "form-1116-schedule-c.0.part1.b1_col_10_tax_usd": 1773,
      // Part I, relation back year B, row (1) — 11. U.S. dollar tax of payor reported on original/
      "form-1116-schedule-c.0.part1.b1_col_11_payor_tax_reported": 24920,
      // Part I, relation back year B, row (1) — 12. Revised tax accrued (add column 10 and column
      "form-1116-schedule-c.0.part1.b1_col_12_revised_tax_accrued": 26693,
      // Part I, relation back year B, row (2) — 6. Payor's income subject to tax in the foreign ju
      "form-1116-schedule-c.0.part1.b2_col_6_payor_income": 39500,
      // Part I, relation back year B, row (2) — 7. Additional tax accrued in local currency in whi
      "form-1116-schedule-c.0.part1.b2_col_7_tax_local_currency": 410,
      // Part I, relation back year B, row (2) — 8. Additional tax accrued in functional currency o
      "form-1116-schedule-c.0.part1.b2_col_8_tax_functional_currency": 410,
      // Part I, relation back year B, row (2) — 10. Additional tax accrued in U.S. dollars (divide
      "form-1116-schedule-c.0.part1.b2_col_10_tax_usd": 510,
      // Part I, relation back year B, row (2) — 11. U.S. dollar tax of payor reported on original/
      "form-1116-schedule-c.0.part1.b2_col_11_payor_tax_reported": 5480,
      // Part I, relation back year B, row (2) — 12. Revised tax accrued (add column 10 and column
      "form-1116-schedule-c.0.part1.b2_col_12_revised_tax_accrued": 5990,
      // Part I, relation back year B — Subtotal by relation back year of taxpayer, column 10, addi
      "form-1116-schedule-c.0.part1.b_subtotal_col_10_tax_usd": 2283,
      // Part I, relation back year B — Subtotal by relation back year of taxpayer, column 11, U.S.
      "form-1116-schedule-c.0.part1.b_subtotal_col_11_payor_tax_reported": 30400,
      // Part I, relation back year B — Subtotal by relation back year of taxpayer, column 12, revi
      "form-1116-schedule-c.0.part1.b_subtotal_col_12_revised_tax_accrued": 32683,
      // Row A(1) — Column 6 — Payor's income subject to tax in the foreign jurisdiction
      "form-1116-schedule-c.1.part2.row_a1_6_payor_income_subject_to_tax": 42000,
      // Row A(1) — Column 7 — Tax refunded or deemed refunded in local currency in which the tax i
      "form-1116-schedule-c.1.part2.row_a1_7_tax_refunded_local_currency": 300,
      // Row A(1) — Column 8 — Refunded amount in functional currency of payor
      "form-1116-schedule-c.1.part2.row_a1_8_refund_functional_currency": 300,
      // Row A(1) — Column 10 — Refunded amount in U.S. dollars (divide column 7 by column 9)
      "form-1116-schedule-c.1.part2.row_a1_10_refund_us_dollars": 383,
      // Row A(1) — Column 11 — U.S. dollar tax of payor reported on original/amended return
      "form-1116-schedule-c.1.part2.row_a1_11_tax_reported_original_return": 6210,
      // Row A(1) — Column 12 — Revised tax paid or accrued (subtract column 10 from column 11)
      "form-1116-schedule-c.1.part2.row_a1_12_revised_tax_paid": 5827,
      // Row A — Subtotal by relation back year of taxpayer, column 10
      "form-1116-schedule-c.1.part2.row_a_subtotal_col_10_refund_us_dollars": 383,
      // Row A — Subtotal by relation back year of taxpayer, column 11
      "form-1116-schedule-c.1.part2.row_a_subtotal_col_11_tax_reported_original_return": 6210,
      // Row A — Subtotal by relation back year of taxpayer, column 12
      "form-1116-schedule-c.1.part2.row_a_subtotal_col_12_revised_tax_paid": 5827,
      // Row B(1) — Column 6 — Payor's income subject to tax in the foreign jurisdiction
      "form-1116-schedule-c.1.part2.row_b1_6_payor_income_subject_to_tax": 109000,
      // Row B(1) — Column 7 — Tax refunded or deemed refunded in local currency in which the tax i
      "form-1116-schedule-c.1.part2.row_b1_7_tax_refunded_local_currency": 520,
      // Row B(1) — Column 8 — Refunded amount in functional currency of payor
      "form-1116-schedule-c.1.part2.row_b1_8_refund_functional_currency": 562,
      // Row B(1) — Column 10 — Refunded amount in U.S. dollars (divide column 7 by column 9)
      "form-1116-schedule-c.1.part2.row_b1_10_refund_us_dollars": 562,
      // Row B(1) — Column 11 — U.S. dollar tax of payor reported on original/amended return
      "form-1116-schedule-c.1.part2.row_b1_11_tax_reported_original_return": 24920,
      // Row B(1) — Column 12 — Revised tax paid or accrued (subtract column 10 from column 11)
      "form-1116-schedule-c.1.part2.row_b1_12_revised_tax_paid": 24358,
      // Row B — Subtotal by relation back year of taxpayer, column 10
      "form-1116-schedule-c.1.part2.row_b_subtotal_col_10_refund_us_dollars": 562,
      // Row B — Subtotal by relation back year of taxpayer, column 11
      "form-1116-schedule-c.1.part2.row_b_subtotal_col_11_tax_reported_original_return": 24920,
      // Row B — Subtotal by relation back year of taxpayer, column 12
      "form-1116-schedule-c.1.part2.row_b_subtotal_col_12_revised_tax_paid": 24358,
      // Row A — Column 2 — Redetermined foreign taxes paid or accrued
      "form-1116-schedule-c.1.part3.row_a_2_redetermined_foreign_taxes": 43952,
      // Row A — Column 3 — Foreign taxes paid or accrued per original/amended return
      "form-1116-schedule-c.1.part3.row_a_3_foreign_taxes_original_return": 38020,
      // Row A — Column 4 — Amount of FTC claimed per original/amended return
      "form-1116-schedule-c.1.part3.row_a_4_ftc_claimed_original_return": 35400,
      // Row B — Column 2 — Redetermined foreign taxes paid or accrued
      "form-1116-schedule-c.1.part3.row_b_2_redetermined_foreign_taxes": 32121,
      // Row B — Column 3 — Foreign taxes paid or accrued per original/amended return
      "form-1116-schedule-c.1.part3.row_b_3_foreign_taxes_original_return": 30400,
      // Row B — Column 4 — Amount of FTC claimed per original/amended return
      "form-1116-schedule-c.1.part3.row_b_4_ftc_claimed_original_return": 30400,
      // Row A — Column 3 — Total U.S. tax liability per original/amended return
      "form-1116-schedule-c.1.part4.row_a_3_us_tax_original_return": 41250,
      // Row B — Column 3 — Total U.S. tax liability per original/amended return
      "form-1116-schedule-c.1.part4.row_b_3_us_tax_original_return": 36780,
      // Row 1 — 5. Amount of Contested Tax Provisionally Claimed as Credit
      "form-1116-schedule-c.2.part5.row1_provisional_credit_amount": 1750,
      // Row 1 — 10. Additional Tax Paid, if Any
      "form-1116-schedule-c.2.part5.row1_additional_tax_paid": 1783,
      // Row 2 — 5. Amount of Contested Tax Provisionally Claimed as Credit
      "form-1116-schedule-c.2.part5.row2_provisional_credit_amount": 940,
      // Row 2 — 9. Tax Refunded, if Any
      "form-1116-schedule-c.2.part5.row2_tax_refunded": 383,
      // Row 3 — 5. Amount of Contested Tax Provisionally Claimed as Credit
      "form-1116-schedule-c.2.part5.row3_provisional_credit_amount": 2150,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 182000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 182000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 182000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 182000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 182000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 166250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 32747,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 32747,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 32747,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 32747,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 31500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 31500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 31500,
      // Line 37 — Amount you owe
      "form-1040.line.37": 1247,
    },
  },
};

export function kaiselExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
