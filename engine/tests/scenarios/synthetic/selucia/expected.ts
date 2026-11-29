/*
 * selucia — LOCKED expected values, drafted from the engine's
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
  "form-8992-schedule-a": {
    engineFields: {
      // Row 1, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_1_col_c": 420000,
      // Row 1, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_1_col_e": 420000,
      // Row 1, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_1_col_g": 1250000,
      // Row 1, column (i) — Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.row_1_col_i": 8000,
      // Row 1, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_1_col_j": 30000,
      // Row 1, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_1_col_l": 240930,
      // Row 2, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_2_col_c": 380500,
      // Row 2, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_2_col_e": 304400,
      // Row 2, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_2_col_g": 900000,
      // Row 2, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_2_col_j": 12500,
      // Row 2, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_2_col_l": 174622,
      // Row 3, column (d) — Tested Loss
      "form-8992-schedule-a.0.line.row_3_col_d": 150000,
      // Row 3, column (f) — Pro Rata Share of Tested Loss
      "form-8992-schedule-a.0.line.row_3_col_f": 150000,
      // Row 3, column (h) — Pro Rata Share of Tested Loss QBAI Amount
      "form-8992-schedule-a.0.line.row_3_col_h": 25000,
      // Row 3, column (i) — Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.row_3_col_i": 6000,
      // Row 4, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_4_col_c": 615250,
      // Row 4, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_4_col_e": 307625,
      // Row 4, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_4_col_g": 400000,
      // Row 4, column (i) — Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.row_4_col_i": 2000,
      // Row 4, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_4_col_j": 4000,
      // Row 4, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_4_col_l": 176422,
      // Row 5, column (d) — Tested Loss
      "form-8992-schedule-a.0.line.row_5_col_d": 60000,
      // Row 5, column (f) — Pro Rata Share of Tested Loss
      "form-8992-schedule-a.0.line.row_5_col_f": 36000,
      // Row 5, column (h) — Pro Rata Share of Tested Loss QBAI Amount
      "form-8992-schedule-a.0.line.row_5_col_h": 4800,
      // Row 5, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_5_col_j": 1200,
      // Row 6, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_6_col_c": 210000,
      // Row 6, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_6_col_e": 126000,
      // Row 6, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_6_col_g": 2100000,
      // Row 6, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_6_col_j": 45000,
      // Row 6, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_6_col_l": 72309,
      // Row 7, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_7_col_c": 95000,
      // Row 7, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_7_col_e": 95000,
      // Row 7, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_7_col_g": 150000,
      // Row 7, column (i) — Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.row_7_col_i": 1500,
      // Row 7, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_7_col_l": 54507,
      // Row 8, column (d) — Tested Loss
      "form-8992-schedule-a.0.line.row_8_col_d": 40001,
      // Row 8, column (f) — Pro Rata Share of Tested Loss
      "form-8992-schedule-a.0.line.row_8_col_f": 40001,
      // Row 8, column (h) — Pro Rata Share of Tested Loss QBAI Amount
      "form-8992-schedule-a.0.line.row_8_col_h": 3000,
      // Row 9, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_9_col_c": 512000,
      // Row 9, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_9_col_e": 256000,
      // Row 9, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_9_col_g": 600000,
      // Row 9, column (i) — Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.row_9_col_i": 10000,
      // Row 9, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_9_col_j": 22000,
      // Row 9, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_9_col_l": 146818,
      // Row 10, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_10_col_c": 88000,
      // Row 10, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_10_col_e": 70400,
      // Row 10, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_10_col_g": 300000,
      // Row 10, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_10_col_j": 5000,
      // Row 10, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, L
      "form-8992-schedule-a.0.line.row_10_col_l": 40405,
      // Line 1, column (c) — Totals: Tested Income
      "form-8992-schedule-a.0.line.total_col_c": 2484750,
      // Line 1, column (d) — Totals: Tested Loss
      "form-8992-schedule-a.0.line.total_col_d": 275001,
      // Line 1, column (e) — Totals: Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.total_col_e": 1743425,
      // Line 1, column (f) — Totals: Pro Rata Share of Tested Loss
      "form-8992-schedule-a.0.line.total_col_f": 251001,
      // Line 1, column (g) — Totals: Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.total_col_g": 5900000,
      // Line 1, column (h) — Totals: Pro Rata Share of Tested Loss QBAI Amount
      "form-8992-schedule-a.0.line.total_col_h": 34800,
      // Line 1, column (i) — Totals: Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.total_col_i": 31000,
      // Line 1, column (j) — Totals: Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.total_col_j": 128700,
      // Line 1, column (l) — Totals: GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Pa
      "form-8992-schedule-a.0.line.total_col_l": 1000124,
      // Row 1, column (c) — Tested Income
      "form-8992-schedule-a.1.line.row_1_col_c": 164000,
      // Row 1, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.1.line.row_1_col_e": 164000,
      // Row 1, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.1.line.row_1_col_g": 200000,
      // Row 1, column (i) — Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.1.line.row_1_col_i": 3000,
      // Row 1, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.1.line.row_1_col_j": 9000,
      // Row 1, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.1.line.row_1_col_l": 94112,
      // Row 2, column (d) — Tested Loss
      "form-8992-schedule-a.1.line.row_2_col_d": 25000,
      // Row 2, column (f) — Pro Rata Share of Tested Loss
      "form-8992-schedule-a.1.line.row_2_col_f": 25000,
      // Row 2, column (h) — Pro Rata Share of Tested Loss QBAI Amount
      "form-8992-schedule-a.1.line.row_2_col_h": 2000,
      // Row 2, column (i) — Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.1.line.row_2_col_i": 500,
      // Line 1, column (c) — Totals: Tested Income
      "form-8992-schedule-a.1.line.total_col_c": 164000,
      // Line 1, column (d) — Totals: Tested Loss
      "form-8992-schedule-a.1.line.total_col_d": 25000,
      // Line 1, column (e) — Totals: Pro Rata Share of Tested Income
      "form-8992-schedule-a.1.line.total_col_e": 164000,
      // Line 1, column (f) — Totals: Pro Rata Share of Tested Loss
      "form-8992-schedule-a.1.line.total_col_f": 25000,
      // Line 1, column (g) — Totals: Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.1.line.total_col_g": 200000,
      // Line 1, column (h) — Totals: Pro Rata Share of Tested Loss QBAI Amount
      "form-8992-schedule-a.1.line.total_col_h": 2000,
      // Line 1, column (i) — Totals: Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.1.line.total_col_i": 3500,
      // Line 1, column (j) — Totals: Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.1.line.total_col_j": 9000,
      // Line 1, column (l) — Totals: GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Pa
      "form-8992-schedule-a.1.line.total_col_l": 94112,
    },
    // Added by hand: the text boxes, as rendered.
    renderedText: {
      "form-8992-schedule-a.0.header.name_person_filing": "Selucia Marrowind & Davram Marrowind",
      "form-8992-schedule-a.0.header.a_identifying_number": "400-00-8992",
      "form-8992-schedule-a.0.header.name_us_shareholder": "Selucia Marrowind",
      "form-8992-schedule-a.0.header.b_identifying_number": "400-00-8992",
      "form-8992-schedule-a.0.line.row_1_col_a": "Harrowgate BV (Hargate BV)",
      "form-8992-schedule-a.0.line.row_1_col_b": "00-0089921",
      "form-8992-schedule-a.0.line.row_2_col_b": "SELM-CFC-02",
      // Column (k): row (e) / line 1 total (e), four places; 420,000 / 1,743,425 = 0.24090...
      "form-8992-schedule-a.0.line.row_1_col_k": "0.2409",
      "form-8992-schedule-a.0.line.row_2_col_k": "0.1746",
      "form-8992-schedule-a.0.line.row_4_col_k": "0.1764",
      "form-8992-schedule-a.0.line.row_6_col_k": "0.0723",
      "form-8992-schedule-a.0.line.row_7_col_k": "0.0545",
      "form-8992-schedule-a.0.line.row_9_col_k": "0.1468",
      "form-8992-schedule-a.0.line.row_10_col_k": "0.0404",
      "form-8992-schedule-a.0.line.total_col_k": "1.0000",
      "form-8992-schedule-a.1.line.row_1_col_a": "Vantage Retail GmbH",
      "form-8992-schedule-a.1.line.row_1_col_k": "0.0941",
      "form-8992-schedule-a.1.line.total_col_k": "0.0941",
    },
    // A tested loss CFC has no ratio and no allocation (schedule-a::b05).
    renderedBlank: [
      "form-8992-schedule-a.0.line.row_3_col_k",
      "form-8992-schedule-a.0.line.row_3_col_l",
      "form-8992-schedule-a.0.line.row_3_col_g",
      "form-8992-schedule-a.1.line.row_3_col_a",
    ],
  },
  /*
   * Form 8992: every line from Schedule A's line 1 totals (federal/8992).
   * Added when Form 8992 got its rules (2026-11-29); before, every line was blank.
   */
  "form-8992": {
    engineFields: {
      "form-8992.0.part1.1_sum_net_tested_income": 1743425,
      "form-8992.0.part1.2_sum_net_tested_loss": 251001,
      "form-8992.0.part1.3_net_cfc_tested_income": 1492424,
      "form-8992.0.part2.1_net_cfc_tested_income": 1492424,
      "form-8992.0.part2.2_deemed_tangible_income_return": 590000,
      "form-8992.0.part2.3a_sum_tested_interest_expense": 128700,
      "form-8992.0.part2.3b_sum_tested_interest_income": 31000,
      "form-8992.0.part2.3c_specified_interest_expense": 97700,
      "form-8992.0.part2.4_net_dtir": 492300,
      // Line 5 equals Schedule A, line 1, column (l).
      "form-8992.0.part2.5_gilti": 1000124,
    },
    renderedText: {
      "form-8992.0.header.filer_name": "Selucia Marrowind & Davram Marrowind",
      "form-8992.0.header.a_filer_identifying_number": "400-00-8992",
      "form-8992.0.header.us_shareholder_name": "Selucia Marrowind",
      "form-8992.0.header.b_us_shareholder_identifying_number": "400-00-8992",
    },
  },
  /* Schedule 1: line 8o is Form 8992, Part II, line 5 (irs-1040-inst-2025::sec::line-8o::b01). */
  "schedule-1": {
    engineFields: {
      "schedule-1.0.line.8o": 1000124,
      "schedule-1.0.line.9": 1000124,
      "schedule-1.0.line.10": 1000124,
    },
  },
  /*
   * Form 1040. Lines 8 to 37 were filled when Form 8992 got its rules: the
   * inclusion ($1,000,124) reaches line 8 through Schedule 1 line 10.
   */
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 240000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 240000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 1000124,
      // Line 9 — Total income
      "form-1040.line.9": 1240124,
      // Line 11a — Adjusted gross income
      "form-1040.line.11a": 1240124,
      "form-1040.line.11b": 1240124,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Taxable income
      "form-1040.line.15": 1208624,
      // Line 16 — Tax: 202,154.50 + 37% × (1,208,624 − 751,600)
      "form-1040.line.16": 371253,
      "form-1040.line.18": 371253,
      "form-1040.line.22": 371253,
      // Line 24 — Total tax
      "form-1040.line.24": 371253,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 38500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 38500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 38500,
      // Line 37 — Amount you owe: 371,253 − 38,500
      "form-1040.line.37": 332753,
    },
  },
};

export function seluciaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
