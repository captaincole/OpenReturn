/*
 * marillin — LOCKED expected values, drafted from the engine's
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
  /* One schedule, the boycott of Israel: his engineering work and Tigris's pump sales, both in Iraq. */
  "form-5713-schedule-b": {
    engineFields: {
      // Line a, column (4) — his Iraqi tax on the engineering work
      "form-5713-schedule-b.0.line.a_col_4": 2600,
      // Line b, column (5) — his share of Tigris's boycott income
      "form-5713-schedule-b.0.line.b_col_5": 7400,
      // Line b, column (6) — the IC-DISC: (5,000 − 397.60) × 0.25 = 1,150.60
      "form-5713-schedule-b.0.line.b_col_6": 1151,
      // Line o, columns (4) to (6) — Schedule C lines 2b, 3b and 4b
      "form-5713-schedule-b.0.line.o_col_4": 2600,
      "form-5713-schedule-b.0.line.o_col_5": 7400,
      "form-5713-schedule-b.0.line.o_col_6": 1151,
    },
    renderedText: {
      "form-5713-schedule-b.0.header.name": "Marillin Ostrava",
      "form-5713-schedule-b.0.line.a_col_1": "Iraq",
      "form-5713-schedule-b.0.line.a_col_2": "541330",
      "form-5713-schedule-b.0.line.b_col_2": "423830",
    },
    renderedChecked: ["form-5713-schedule-b.0.header.boycott_country_israel"],
    renderedBlank: [
      "form-5713-schedule-b.0.header.boycott_country_other",
      "form-5713-schedule-b.0.line.c_col_1",
      "form-5713-schedule-b.0.line.o_col_7",
    ],
  },
  "form-5713-schedule-c": {
    engineFields: {
      // Line 2b — Specifically attributable taxes and income: amount from line o, column (4), Sche
      "form-5713-schedule-c.0.line.2b_specifically_attributable_amount": 2600,
      // Line 3b — Specifically attributable taxes and income: amount from line o, column (5), Sche
      "form-5713-schedule-c.0.line.3b_specifically_attributable_amount": 7400,
      // Line 4b — Specifically attributable taxes and income: amount from line o, column (6), Sche
      "form-5713-schedule-c.0.line.4b_specifically_attributable_amount": 1151,
    },
    // Line 1b — specifically attributable taxes and income
    renderedChecked: ["form-5713-schedule-c.0.line.1b_specifically_attributable_method"],
    renderedBlank: [
      "form-5713-schedule-c.0.line.1a_boycott_factor_method",
      "form-5713-schedule-c.0.line.2a1_foreign_tax_credit_before_adjustment",
      "form-5713-schedule-c.0.line.2a2_boycott_factor",
      "form-5713-schedule-c.0.line.3a5_subpart_f_boycott_income",
      "form-5713-schedule-c.0.line.4a3_ic_disc_boycott_income",
    ],
  },
  "form-1116": {
    /*
     * Every computed line of Form 1116 reads form1116Set (which reads Form 1040
     * via limitationOf), so all amount lines are blank behind Form 1040 line 3b
     * and Schedule 1 line 8n (guarded for Schedule C (Form 5713) lines 3b and
     * 4b under 5713-schedule-c-F3 and 5713-schedule-c-F4).
     */
    engineFields: {},
  },
  "form-5713": {
    engineFields: {
      // Line 6b — Deferral of earnings of controlled foreign corporations
      "form-5713.0.line.6b_cfc_deferral": 15200,
      // Line 6c — Deferral of IC-DISC income
      "form-5713.0.line.6c_ic_disc_deferral": 2210,
      // Line 13b, row a, column (6) — Number of requests — Total
      "form-5713.3.part2.13b_a_col_6": 1,
      // Line 13b, row a, column (8) — Number of agreements — Total
      "form-5713.3.part2.13b_a_col_8": 1,
      // Line 13b, row b, column (6) — Number of requests — Total
      "form-5713.3.part2.13b_b_col_6": 1,
      // Line 13b, row b, column (8) — Number of agreements — Total
      "form-5713.3.part2.13b_b_col_8": 1,
    },
  },
  "schedule-3": {
    engineFields: {},
    renderedBlank: ["schedule-3.0.line.1", "schedule-3.0.line.8"],
  },
  "form-1040": {
    /*
     * Line 3b and Schedule 1 line 8n are guarded for Schedule C (Form 5713)
     * lines 3b and 4b (5713-schedule-c-F3, 5713-schedule-c-F4), so lines 9
     * through 24 and 33 through 35a are blank behind those gaps.
     */
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 138000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 138000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 22900,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 22900,
    },
  },
};

export function marillinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
