/*
 * aginor — LOCKED expected values, drafted from the engine's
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
  "form-5471-schedule-j": {
    engineFields: {
      // Line 1a, column (a) Post-2017 E&P Not Previously Taxed — Balance at beginning of year (as
      "form-5471-schedule-j.0.part1.1a_col_a": 1200000,
      // Line 1a, column (b) Post-1986 Undistributed Earnings — Balance at beginning of year (as re
      "form-5471-schedule-j.0.part1.1a_col_b": 300000,
      // Line 1a, column (c) Pre-1987 E&P Not Previously Taxed — Balance at beginning of year (as r
      "form-5471-schedule-j.0.part1.1a_col_c": 50000,
      // Line 1a, column (d) Hovering Deficit and Deduction for Suspended Taxes — Balance at beginn
      "form-5471-schedule-j.0.part1.1a_col_d": -9000,
      // Line 1a, column (e)(i) Previously Taxed E&P, Reclassified 965(a) PTEP — Balance at beginni
      "form-5471-schedule-j.0.part1.1a_col_e_i": 10000,
      // Line 1a, column (e)(ii) Previously Taxed E&P, Reclassified 965(b) PTEP — Balance at beginn
      "form-5471-schedule-j.0.part1.1a_col_e_ii": 5000,
      // Line 1b, column (b) Post-1986 Undistributed Earnings — Beginning balance adjustments (atta
      "form-5471-schedule-j.0.part1.1b_col_b": -10000,
      // Line 1c, column (a) Post-2017 E&P Not Previously Taxed — Adjusted beginning balance (combi
      "form-5471-schedule-j.0.part1.1c_col_a": 1200000,
      // Line 1c, column (b) Post-1986 Undistributed Earnings — Adjusted beginning balance (combine
      "form-5471-schedule-j.0.part1.1c_col_b": 290000,
      // Line 1c, column (c) Pre-1987 E&P Not Previously Taxed — Adjusted beginning balance (combin
      "form-5471-schedule-j.0.part1.1c_col_c": 50000,
      // Line 1c, column (d) Hovering Deficit and Deduction for Suspended Taxes — Adjusted beginnin
      "form-5471-schedule-j.0.part1.1c_col_d": -9000,
      // Line 1c, column (e)(i) Previously Taxed E&P, Reclassified 965(a) PTEP — Adjusted beginning
      "form-5471-schedule-j.0.part1.1c_col_e_i": 10000,
      // Line 1c, column (e)(ii) Previously Taxed E&P, Reclassified 965(b) PTEP — Adjusted beginnin
      "form-5471-schedule-j.0.part1.1c_col_e_ii": 5000,
      // Line 2a, column (b) Post-1986 Undistributed Earnings — Reduction for taxes unsuspended und
      "form-5471-schedule-j.0.part1.2a_col_b": -1500,
      // Line 2a, column (d) Hovering Deficit and Deduction for Suspended Taxes — Reduction for tax
      "form-5471-schedule-j.0.part1.2a_col_d": 1500,
      // Line 2b, column (b) Post-1986 Undistributed Earnings — Disallowed deduction for taxes susp
      "form-5471-schedule-j.0.part1.2b_col_b": 1000,
      // Line 2b, column (d) Hovering Deficit and Deduction for Suspended Taxes — Disallowed deduct
      "form-5471-schedule-j.0.part1.2b_col_d": -1000,
      // Line 3, column (a) Post-2017 E&P Not Previously Taxed — Current year E&P (or deficit in E&
      "form-5471-schedule-j.0.part1.3_col_a": 410000,
      // Line 5a, column (a) Post-2017 E&P Not Previously Taxed — E&P carried over in nonrecognitio
      "form-5471-schedule-j.0.part1.5a_col_a": 4000,
      // Line 5a, column (c) Pre-1987 E&P Not Previously Taxed — E&P carried over in nonrecognition
      "form-5471-schedule-j.0.part1.5a_col_c": -2000,
      // Line 5b, column (c) Pre-1987 E&P Not Previously Taxed — Reclassify deficit in E&P as hover
      "form-5471-schedule-j.0.part1.5b_col_c": 2000,
      // Line 5b, column (d) Hovering Deficit and Deduction for Suspended Taxes — Reclassify defici
      "form-5471-schedule-j.0.part1.5b_col_d": -2000,
      // Line 6, column (a) Post-2017 E&P Not Previously Taxed — Other adjustments (attach statemen
      "form-5471-schedule-j.0.part1.6_col_a": -2000,
      // Line 7, column (a) Post-2017 E&P Not Previously Taxed — Total current and accumulated E&P
      "form-5471-schedule-j.0.part1.7_col_a": 1612000,
      // Line 7, column (b) Post-1986 Undistributed Earnings — Total current and accumulated E&P (c
      "form-5471-schedule-j.0.part1.7_col_b": 289500,
      // Line 7, column (c) Pre-1987 E&P Not Previously Taxed — Total current and accumulated E&P (
      "form-5471-schedule-j.0.part1.7_col_c": 50000,
      // Line 7, column (d) Hovering Deficit and Deduction for Suspended Taxes — Total current and
      "form-5471-schedule-j.0.part1.7_col_d": -10500,
      // Line 7, column (e)(i) Previously Taxed E&P, Reclassified 965(a) PTEP — Total current and a
      "form-5471-schedule-j.0.part1.7_col_e_i": 10000,
      // Line 7, column (e)(ii) Previously Taxed E&P, Reclassified 965(b) PTEP — Total current and
      "form-5471-schedule-j.0.part1.7_col_e_ii": 5000,
      // Line 8, column (a) Post-2017 E&P Not Previously Taxed — Amounts reclassified to section 95
      "form-5471-schedule-j.0.part1.8_col_a": -120000,
      // Line 9, column (a) Post-2017 E&P Not Previously Taxed — Actual distributions
      "form-5471-schedule-j.0.part1.9_col_a": -60000,
      // Line 10, column (e)(i) Previously Taxed E&P, Reclassified 965(a) PTEP — Amounts reclassifi
      "form-5471-schedule-j.0.part1.10_col_e_i": 5000,
      // Line 10, column (e)(ii) Previously Taxed E&P, Reclassified 965(b) PTEP — Amounts reclassif
      "form-5471-schedule-j.0.part1.10_col_e_ii": 1000,
      // Line 11, column (b) Post-1986 Undistributed Earnings — Amounts included as earnings invest
      "form-5471-schedule-j.0.part1.11_col_b": -12000,
      // Line 12, column (c) Pre-1987 E&P Not Previously Taxed — Other adjustments (attach statemen
      "form-5471-schedule-j.0.part1.12_col_c": -500,
      // Line 13, column (b) Post-1986 Undistributed Earnings — Hovering deficit offset of undistri
      "form-5471-schedule-j.0.part1.13_col_b": -3000,
      // Line 13, column (d) Hovering Deficit and Deduction for Suspended Taxes — Hovering deficit
      "form-5471-schedule-j.0.part1.13_col_d": 3000,
      // Line 14, column (a) Post-2017 E&P Not Previously Taxed — Balance at beginning of next year
      "form-5471-schedule-j.0.part1.14_col_a": 1432000,
      // Line 14, column (b) Post-1986 Undistributed Earnings — Balance at beginning of next year (
      "form-5471-schedule-j.0.part1.14_col_b": 274500,
      // Line 14, column (c) Pre-1987 E&P Not Previously Taxed — Balance at beginning of next year
      "form-5471-schedule-j.0.part1.14_col_c": 49500,
      // Line 14, column (d) Hovering Deficit and Deduction for Suspended Taxes — Balance at beginn
      "form-5471-schedule-j.0.part1.14_col_d": -7500,
      // Line 14, column (e)(i) Previously Taxed E&P, Reclassified 965(a) PTEP — Balance at beginni
      "form-5471-schedule-j.0.part1.14_col_e_i": 15000,
      // Line 14, column (e)(ii) Previously Taxed E&P, Reclassified 965(b) PTEP — Balance at beginn
      "form-5471-schedule-j.0.part1.14_col_e_ii": 6000,
      // Line 1a, column (e)(iii) General section 959(c)(1) PTEP — Balance at beginning of year (as
      "form-5471-schedule-j.1.part1.1a_col_e_iii": 15000,
      // Line 1a, column (e)(iv) Reclassified section 951A PTEP — Balance at beginning of year (as
      "form-5471-schedule-j.1.part1.1a_col_e_iv": 7000,
      // Line 1a, column (e)(v) Reclassified section 245A(d) PTEP — Balance at beginning of year (a
      "form-5471-schedule-j.1.part1.1a_col_e_v": 3000,
      // Line 1a, column (e)(vi) Section 965(a) PTEP — Balance at beginning of year (as reported on
      "form-5471-schedule-j.1.part1.1a_col_e_vi": 40000,
      // Line 1a, column (e)(vii) Section 965(b) PTEP — Balance at beginning of year (as reported o
      "form-5471-schedule-j.1.part1.1a_col_e_vii": 20000,
      // Line 1c, column (e)(iii) General section 959(c)(1) PTEP — Adjusted beginning balance (comb
      "form-5471-schedule-j.1.part1.1c_col_e_iii": 15000,
      // Line 1c, column (e)(iv) Reclassified section 951A PTEP — Adjusted beginning balance (combi
      "form-5471-schedule-j.1.part1.1c_col_e_iv": 7000,
      // Line 1c, column (e)(v) Reclassified section 245A(d) PTEP — Adjusted beginning balance (com
      "form-5471-schedule-j.1.part1.1c_col_e_v": 3000,
      // Line 1c, column (e)(vi) Section 965(a) PTEP — Adjusted beginning balance (combine lines 1a
      "form-5471-schedule-j.1.part1.1c_col_e_vi": 40000,
      // Line 1c, column (e)(vii) Section 965(b) PTEP — Adjusted beginning balance (combine lines 1
      "form-5471-schedule-j.1.part1.1c_col_e_vii": 20000,
      // Line 7, column (e)(iii) General section 959(c)(1) PTEP — Total current and accumulated E&P
      "form-5471-schedule-j.1.part1.7_col_e_iii": 15000,
      // Line 7, column (e)(iv) Reclassified section 951A PTEP — Total current and accumulated E&P
      "form-5471-schedule-j.1.part1.7_col_e_iv": 7000,
      // Line 7, column (e)(v) Reclassified section 245A(d) PTEP — Total current and accumulated E&
      "form-5471-schedule-j.1.part1.7_col_e_v": 3000,
      // Line 7, column (e)(vi) Section 965(a) PTEP — Total current and accumulated E&P (combine li
      "form-5471-schedule-j.1.part1.7_col_e_vi": 40000,
      // Line 7, column (e)(vii) Section 965(b) PTEP — Total current and accumulated E&P (combine l
      "form-5471-schedule-j.1.part1.7_col_e_vii": 20000,
      // Line 9, column (e)(vi) Section 965(a) PTEP — Actual distributions
      "form-5471-schedule-j.1.part1.9_col_e_vi": -10000,
      // Line 10, column (e)(iv) Reclassified section 951A PTEP — Amounts reclassified to section 9
      "form-5471-schedule-j.1.part1.10_col_e_iv": 4000,
      // Line 10, column (e)(v) Reclassified section 245A(d) PTEP — Amounts reclassified to section
      "form-5471-schedule-j.1.part1.10_col_e_v": 2000,
      // Line 10, column (e)(vi) Section 965(a) PTEP — Amounts reclassified to section 959(c)(1) E&
      "form-5471-schedule-j.1.part1.10_col_e_vi": -5000,
      // Line 10, column (e)(vii) Section 965(b) PTEP — Amounts reclassified to section 959(c)(1) E
      "form-5471-schedule-j.1.part1.10_col_e_vii": -1000,
      // Line 11, column (e)(iii) General section 959(c)(1) PTEP — Amounts included as earnings inv
      "form-5471-schedule-j.1.part1.11_col_e_iii": 12000,
      // Line 14, column (e)(iii) General section 959(c)(1) PTEP — Balance at beginning of next yea
      "form-5471-schedule-j.1.part1.14_col_e_iii": 27000,
      // Line 14, column (e)(iv) Reclassified section 951A PTEP — Balance at beginning of next year
      "form-5471-schedule-j.1.part1.14_col_e_iv": 11000,
      // Line 14, column (e)(v) Reclassified section 245A(d) PTEP — Balance at beginning of next ye
      "form-5471-schedule-j.1.part1.14_col_e_v": 5000,
      // Line 14, column (e)(vi) Section 965(a) PTEP — Balance at beginning of next year (combine l
      "form-5471-schedule-j.1.part1.14_col_e_vi": 25000,
      // Line 14, column (e)(vii) Section 965(b) PTEP — Balance at beginning of next year (combine
      "form-5471-schedule-j.1.part1.14_col_e_vii": 19000,
      // Line 1a, column (e)(viii) Section 951A PTEP — Balance at beginning of year (as reported on
      "form-5471-schedule-j.1.part1.1a_col_e_viii": 60000,
      // Line 1a, column (e)(ix) Section 245A(d) PTEP — Balance at beginning of year (as reported o
      "form-5471-schedule-j.1.part1.1a_col_e_ix": 8000,
      // Line 1a, column (e)(x) Section 951(a)(1)(A) PTEP — Balance at beginning of year (as report
      "form-5471-schedule-j.1.part1.1a_col_e_x": 25000,
      // Line 1a, column (f) Total Section 964(a) E&P — Balance at beginning of year (as reported o
      "form-5471-schedule-j.1.part1.1a_col_f": 1743000,
      // Line 1b, column (f) Total Section 964(a) E&P — Beginning balance adjustments (attach state
      "form-5471-schedule-j.1.part1.1b_col_f": -10000,
      // Line 1c, column (e)(viii) Section 951A PTEP — Adjusted beginning balance (combine lines 1a
      "form-5471-schedule-j.1.part1.1c_col_e_viii": 60000,
      // Line 1c, column (e)(ix) Section 245A(d) PTEP — Adjusted beginning balance (combine lines 1
      "form-5471-schedule-j.1.part1.1c_col_e_ix": 8000,
      // Line 1c, column (e)(x) Section 951(a)(1)(A) PTEP — Adjusted beginning balance (combine lin
      "form-5471-schedule-j.1.part1.1c_col_e_x": 25000,
      // Line 1c, column (f) Total Section 964(a) E&P — Adjusted beginning balance (combine lines 1
      "form-5471-schedule-j.1.part1.1c_col_f": 1733000,
      // Line 2a, column (f) Total Section 964(a) E&P — Reduction for taxes unsuspended under anti-
      "form-5471-schedule-j.1.part1.2a_col_f": -1500,
      // Line 2b, column (f) Total Section 964(a) E&P — Disallowed deduction for taxes suspended un
      "form-5471-schedule-j.1.part1.2b_col_f": 1000,
      // Line 3, column (f) Total Section 964(a) E&P — Current year E&P (or deficit in E&P)
      "form-5471-schedule-j.1.part1.3_col_f": 410000,
      // Line 4, column (e)(viii) Section 951A PTEP — E&P attributable to distributions of previous
      "form-5471-schedule-j.1.part1.4_col_e_viii": 9000,
      // Line 4, column (e)(x) Section 951(a)(1)(A) PTEP — E&P attributable to distributions of pre
      "form-5471-schedule-j.1.part1.4_col_e_x": 3000,
      // Line 4, column (f) Total Section 964(a) E&P — E&P attributable to distributions of previou
      "form-5471-schedule-j.1.part1.4_col_f": 12000,
      // Line 5a, column (f) Total Section 964(a) E&P — E&P carried over in nonrecognition transact
      "form-5471-schedule-j.1.part1.5a_col_f": 2000,
      // Line 5b, column (f) Total Section 964(a) E&P — Reclassify deficit in E&P as hovering defic
      "form-5471-schedule-j.1.part1.5b_col_f": 2000,
      // Line 6, column (e)(x) Section 951(a)(1)(A) PTEP — Other adjustments (attach statement)
      "form-5471-schedule-j.1.part1.6_col_e_x": -300,
      // Line 6, column (f) Total Section 964(a) E&P — Other adjustments (attach statement)
      "form-5471-schedule-j.1.part1.6_col_f": -2300,
      // Line 7, column (e)(viii) Section 951A PTEP — Total current and accumulated E&P (combine li
      "form-5471-schedule-j.1.part1.7_col_e_viii": 69000,
      // Line 7, column (e)(ix) Section 245A(d) PTEP — Total current and accumulated E&P (combine l
      "form-5471-schedule-j.1.part1.7_col_e_ix": 8000,
      // Line 7, column (e)(x) Section 951(a)(1)(A) PTEP — Total current and accumulated E&P (combi
      "form-5471-schedule-j.1.part1.7_col_e_x": 27700,
      // Line 7, column (f) Total Section 964(a) E&P — Total current and accumulated E&P (combine l
      "form-5471-schedule-j.1.part1.7_col_f": 2156200,
      // Line 8, column (e)(viii) Section 951A PTEP — Amounts reclassified to section 959(c)(2) E&P
      "form-5471-schedule-j.1.part1.8_col_e_viii": 120000,
      // Line 9, column (e)(viii) Section 951A PTEP — Actual distributions
      "form-5471-schedule-j.1.part1.9_col_e_viii": -30000,
      // Line 9, column (f) Total Section 964(a) E&P — Actual distributions
      "form-5471-schedule-j.1.part1.9_col_f": -100000,
      // Lines 8, 10 and 11, column (f): the reclassifications net to zero (checked by hand).
      "form-5471-schedule-j.1.part1.8_col_f": 0,
      "form-5471-schedule-j.1.part1.10_col_f": 0,
      "form-5471-schedule-j.1.part1.11_col_f": 0,
      // Line 10, column (e)(viii) Section 951A PTEP — Amounts reclassified to section 959(c)(1) E&
      "form-5471-schedule-j.1.part1.10_col_e_viii": -4000,
      // Line 10, column (e)(ix) Section 245A(d) PTEP — Amounts reclassified to section 959(c)(1) E
      "form-5471-schedule-j.1.part1.10_col_e_ix": -2000,
      // Line 12, column (f) Total Section 964(a) E&P — Other adjustments (attach statement)
      "form-5471-schedule-j.1.part1.12_col_f": -500,
      // Line 13, column (f) Total Section 964(a) E&P — Hovering deficit offset of undistributed po
      "form-5471-schedule-j.1.part1.13_col_f": -3000,
      // Line 14, column (e)(viii) Section 951A PTEP — Balance at beginning of next year (combine l
      "form-5471-schedule-j.1.part1.14_col_e_viii": 155000,
      // Line 14, column (e)(ix) Section 245A(d) PTEP — Balance at beginning of next year (combine
      "form-5471-schedule-j.1.part1.14_col_e_ix": 6000,
      // Line 14, column (e)(x) Section 951(a)(1)(A) PTEP — Balance at beginning of next year (comb
      "form-5471-schedule-j.1.part1.14_col_e_x": 27700,
      // Line 14, column (f) Total Section 964(a) E&P — Balance at beginning of next year (combine
      "form-5471-schedule-j.1.part1.14_col_f": 2052700,
      // Line 1 — Balance at beginning of year
      "form-5471-schedule-j.2.part2.1_balance_beginning_year": 30000,
      // Line 2 — Additions (amounts subject to future recapture)
      "form-5471-schedule-j.2.part2.2_additions_future_recapture": 5000,
      // Line 3 — Subtractions (amounts recaptured in current year)
      "form-5471-schedule-j.2.part2.3_subtractions_recaptured": -12000,
      // Line 4 — Balance at end of year (combine lines 1 through 3)
      "form-5471-schedule-j.2.part2.4_balance_end_year": 23000,
    },
  },
  "form-5471": {
    engineFields: {
      // Schedule B, Part II, shareholder 1, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_c": 40000,
      // Schedule B, Part II, shareholder 1, stock class 1 — (d) Number of shares held at end of an
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_d": 40000,
      // Schedule B, Part II, shareholder 2, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part2.row2_shareholder_class1_col_c": 60000,
      // Schedule B, Part II, shareholder 2, stock class 1 — (d) Number of shares held at end of an
      "form-5471.1.sch_b_part2.row2_shareholder_class1_col_d": 60000,
      // Line 1e — Section 954(c) Subpart F Foreign Personal Holding Company Income (enter result f
      "form-5471.5.schedule_i.1e_foreign_personal_holding_income": 6800,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 8n — Section 951(a) inclusion (see instructions)
      "schedule-1.0.line.8n": 6800,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 6800,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 6800,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 138000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 138000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 6800,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 144800,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 144800,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 144800,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 129050,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 23819,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 23819,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 23819,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 23819,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 21400,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 21400,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 21400,
      // Line 37 — Amount you owe
      "form-1040.line.37": 2419,
    },
  },
};

export function aginorExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
