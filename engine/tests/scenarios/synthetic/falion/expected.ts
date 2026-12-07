/*
 * falion — LOCKED expected values, drafted from the engine's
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
  /* One schedule, the boycott of Israel: Qatar and Kuwait (Form 5713 line 8). */
  "form-5713-schedule-a": {
    engineFields: {
      // Row a, columns (2) to (4) — Qatar: boycott purchases, sales and payroll
      "form-5713-schedule-a.0.line.a_col_2": 2000,
      "form-5713-schedule-a.0.line.a_col_3": 12000,
      "form-5713-schedule-a.0.line.a_col_4": 1250,
      // Row b, column (3) — Kuwait: boycott sales
      "form-5713-schedule-a.0.line.b_col_3": 6000,
      // Total row, columns (2) to (4)
      "form-5713-schedule-a.0.line.total_col_2": 2000,
      "form-5713-schedule-a.0.line.total_col_3": 18000,
      "form-5713-schedule-a.0.line.total_col_4": 1250,
      // Line 1 — 2,000 + 18,000 + 1,250
      "form-5713-schedule-a.0.line.1_numerator_boycott_factor": 21250,
      // Lines 2a to 2d — stated; 10,000 + 80,000 + 10,000
      "form-5713-schedule-a.0.line.2a_total_purchases_non_us": 10000,
      "form-5713-schedule-a.0.line.2b_total_sales_non_us": 80000,
      "form-5713-schedule-a.0.line.2c_total_payroll_non_us": 10000,
      "form-5713-schedule-a.0.line.2d_total_lines_2a_2b_2c": 100000,
    },
    renderedText: {
      "form-5713-schedule-a.0.header.name": "Falion Teskar",
      "form-5713-schedule-a.0.line.a_col_1": "Qatar",
      "form-5713-schedule-a.0.line.b_col_1": "Kuwait",
      // Line 3 — 21,250 / 100,000
      "form-5713-schedule-a.0.line.3_international_boycott_factor": "0.2125",
    },
    renderedChecked: ["form-5713-schedule-a.0.header.country_israel"],
    renderedBlank: [
      "form-5713-schedule-a.0.header.country_other",
      "form-5713-schedule-a.0.line.c_col_1",
    ],
  },
  "form-5713-schedule-c": {
    /*
     * Lines 2a(1), 2a(3), and 2a(4) are blank behind Form 1040 line 3b and
     * Schedule 1 line 8n, which are guarded for the Schedule C lines 3a(5)
     * ($4,781 CFC subpart F) and 4a(3) ($774 IC-DISC) boycott inclusions
     * (5713-schedule-c-F3, 5713-schedule-c-F4).
     */
    engineFields: {
      // Line 3a(1) — Prorated share of total income of controlled foreign corporations
      "form-5713-schedule-c.0.line.3a1_prorated_cfc_total_income": 31800,
      // Line 3a(2) — Prorated share of income attributable to earnings and profits of controlled f
      "form-5713-schedule-c.0.line.3a2_prorated_cfc_included_income": 9300,
      // Line 3a(3) — Subtract line 3a(2) from line 3a(1)
      "form-5713-schedule-c.0.line.3a3_line_3a1_minus_3a2": 22500,
      // Line 3a(5) — Prorated share of subpart F international boycott income (line 3a(3) times li
      "form-5713-schedule-c.0.line.3a5_subpart_f_boycott_income": 4781,
      // Line 4a(1) — Prorated share of section 995(b)(1)(F)(i) amount
      "form-5713-schedule-c.0.line.4a1_prorated_section_995_amount": 3641,
      // Line 4a(3) — Prorated share of IC-DISC international boycott income (line 4a(1) times line
      "form-5713-schedule-c.0.line.4a3_ic_disc_boycott_income": 774,
    },
    renderedText: {
      // Lines 2a(2), 3a(4), 4a(2) — the factor of Schedule A line 3: 21,250 / 100,000
      "form-5713-schedule-c.0.line.2a2_boycott_factor": "0.2125",
      "form-5713-schedule-c.0.line.3a4_boycott_factor": "0.2125",
      "form-5713-schedule-c.0.line.4a2_boycott_factor": "0.2125",
    },
    // Line 1a — the factor method
    renderedChecked: ["form-5713-schedule-c.0.line.1a_boycott_factor_method"],
    renderedBlank: [
      "form-5713-schedule-c.0.line.1b_specifically_attributable_method",
      "form-5713-schedule-c.0.line.2b_specifically_attributable_amount",
      "form-5713-schedule-c.0.line.5a3_exempt_fsc_boycott_income",
      "form-5713-schedule-c.1.line.6c_qualifying_foreign_trade_income_reduction",
    ],
  },
  "form-1116": {
    /*
     * Every computed line of Form 1116 reads form1116Set (which reads Form 1040
     * via limitationOf), so all amount lines are blank behind Form 1040 line 3b
     * and Schedule 1 line 8n (guarded for Schedule C lines 3a(5) and 4a(3)).
     */
    engineFields: {},
  },
  "form-5713": {
    engineFields: {
      // Line 6b — Deferral of earnings of controlled foreign corporations
      "form-5713.0.line.6b_cfc_deferral": 22500,
      // Line 6c — Deferral of IC-DISC income
      "form-5713.0.line.6c_ic_disc_deferral": 3641,
      // Line 13b, row a, column (6) — Number of requests — Total
      "form-5713.3.part2.13b_a_col_6": 2,
      // Line 13b, row a, column (8) — Number of agreements — Total
      "form-5713.3.part2.13b_a_col_8": 1,
    },
  },
  "schedule-3": {
    engineFields: {},
    renderedBlank: ["schedule-3.0.line.1", "schedule-3.0.line.8"],
  },
  "form-1040": {
    /*
     * Line 3b and Schedule 1 line 8n are guarded for Schedule C (Form 5713)
     * lines 3a(5) and 4a(3) (5713-schedule-c-F3, 5713-schedule-c-F4), so
     * lines 9 through 24 and 33 through 35a are blank behind those gaps.
     */
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 172000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 172000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 31800,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 31800,
    },
  },
};

export function falionExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
