/*
 * mellar — LOCKED expected values, drafted from the engine's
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
  "form-5713-schedule-b": {
    engineFields: {
      // Line a, column (4) — Foreign taxes attributable to boycott operations (foreign tax credit)
      "form-5713-schedule-b.0.line.a_col_4": 4200,
      // Line b, column (5) — Prorated share of international boycott income (Subpart F income)
      "form-5713-schedule-b.0.line.b_col_5": 23500,
      // Line c, column (6) — Taxable income attributable to boycott operations (IC-DISC income)
      "form-5713-schedule-b.0.line.c_col_6": 10400,
      // Line d, column (4) — Foreign taxes attributable to boycott operations (foreign tax credit)
      "form-5713-schedule-b.0.line.d_col_4": 1275,
      // Line o, Total, column (4) — Foreign taxes attributable to boycott operations (foreign tax
      "form-5713-schedule-b.0.line.o_col_4": 5475,
      // Line o, Total, column (5) — Prorated share of international boycott income (Subpart F inco
      "form-5713-schedule-b.0.line.o_col_5": 23500,
      // Line o, Total, column (6) — Taxable income attributable to boycott operations (IC-DISC inc
      "form-5713-schedule-b.0.line.o_col_6": 10400,
    },
    // The first copy, the boycott of Israel; the second (Armenia) is locked by the golden PDF.
    renderedText: {
      "form-5713-schedule-b.0.header.name": "Mellar Ostrander",
      "form-5713-schedule-b.0.line.a_col_1": "Kuwait",
      "form-5713-schedule-b.0.line.a_col_2": "541330",
      "form-5713-schedule-b.0.line.c_col_1": "Iraq",
      "form-5713-schedule-b.0.line.d_col_1": "Oman",
    },
    renderedChecked: ["form-5713-schedule-b.0.header.boycott_country_israel"],
    renderedBlank: [
      "form-5713-schedule-b.0.header.boycott_country_other",
      "form-5713-schedule-b.0.line.e_col_1",
      "form-5713-schedule-b.0.line.o_col_7",
    ],
  },
  /* Schedule C (Form 5713): the attributable method; no foreign tax credit (Form 5713 line 7d No), so line 2b is blank. */
  "form-5713-schedule-c": {
    engineFields: {
      // Line 3b — line o, column (5), both schedules: 23,500 + 6,821
      "form-5713-schedule-c.0.line.3b_specifically_attributable_amount": 30321,
      // Line 4b — line o, column (6)
      "form-5713-schedule-c.0.line.4b_specifically_attributable_amount": 10400,
    },
    renderedChecked: ["form-5713-schedule-c.0.line.1b_specifically_attributable_method"],
    renderedBlank: [
      "form-5713-schedule-c.0.line.1a_boycott_factor_method",
      "form-5713-schedule-c.0.line.2a1_foreign_tax_credit_before_adjustment",
      "form-5713-schedule-c.0.line.2b_specifically_attributable_amount",
      "form-5713-schedule-c.0.line.5b_specifically_attributable_amount",
    ],
  },
  "form-5713": {
    engineFields: {
      // Line 1 — Individuals: Enter adjusted gross income from your tax return
      "form-5713.0.line.1_individual_agi": 186000,
      // Line 6b — Deferral of earnings of controlled foreign corporations
      "form-5713.0.line.6b_cfc_deferral": 61250,
      // Line 6c — Deferral of IC-DISC income
      "form-5713.0.line.6c_ic_disc_deferral": 12400,
      // Line 13b, row a, column (6) — Number of requests — Total
      "form-5713.3.part2.13b_a_col_6": 2,
      // Line 13b, row a, column (8) — Number of agreements — Total
      "form-5713.3.part2.13b_a_col_8": 1,
      // Line 13b, row b, column (6) — Number of requests — Total
      "form-5713.3.part2.13b_b_col_6": 1,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 186000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 186000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 186000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 186000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 186000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 170250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 33707,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 33707,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 33707,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 33707,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 32500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 32500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 32500,
      // Line 37 — Amount you owe
      "form-1040.line.37": 1207,
    },
  },
};

export function mellarExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
