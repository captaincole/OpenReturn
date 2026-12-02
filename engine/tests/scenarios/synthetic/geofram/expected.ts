/*
 * geofram — LOCKED expected values, drafted from the engine's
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
  "schedule-h": {
    engineFields: {
      // Line 1 — Total cash wages subject to social security tax
      "schedule-h.0.line.1": 200100,
      // Line 2 — Social security tax. Multiply line 1 by 12.4% (0.124)
      "schedule-h.0.line.2": 24812,
      // Line 3 — Total cash wages subject to Medicare tax
      "schedule-h.0.line.3": 239000,
      // Line 4 — Medicare tax. Multiply line 3 by 2.9% (0.029)
      "schedule-h.0.line.4": 6931,
      // Line 5 — Total cash wages subject to Additional Medicare Tax withholding
      "schedule-h.0.line.5": 15000,
      // Line 6 — Additional Medicare Tax withholding. Multiply line 5 by 0.9% (0.009)
      "schedule-h.0.line.6": 135,
      // Line 7 — Federal income tax withheld, if any
      "schedule-h.0.line.7": 38000,
      // Line 8 — Total social security, Medicare, and federal income taxes. Add lines 2, 4, 6, and
      "schedule-h.0.line.8": 69878,
      // Line 17 Column (b) — Taxable wages (as defined in state act)
      "schedule-h.1.line.17.row1.taxable_wages": 43700,
      // Line 17 Column (e) — Multiply col. (b) by 0.054
      "schedule-h.1.line.17.row1.col_e_amount": 2360,
      // Line 17 Column (f) — Multiply col. (b) by col. (d)
      "schedule-h.1.line.17.row1.col_f_amount": 1289,
      // Line 17 Column (g) — Subtract col. (f) from col. (e)
      "schedule-h.1.line.17.row1.col_g_amount": 1071,
      // Line 17 Column (h) — Contributions paid to state unemployment fund
      "schedule-h.1.line.17.row1.contributions_paid": 900,
      // Line 17 (second row) Column (b) — Taxable wages (as defined in state act)
      "schedule-h.1.line.17.row2.taxable_wages": 7000,
      // Line 17 (second row) Column (e) — Multiply col. (b) by 0.054
      "schedule-h.1.line.17.row2.col_e_amount": 378,
      // Line 17 (second row) Column (f) — Multiply col. (b) by col. (d)
      "schedule-h.1.line.17.row2.col_f_amount": 238,
      // Line 17 (second row) Column (g) — Subtract col. (f) from col. (e)
      "schedule-h.1.line.17.row2.col_g_amount": 140,
      // Line 17 (second row) Column (h) — Contributions paid to state unemployment fund
      "schedule-h.1.line.17.row2.contributions_paid": 238,
      // Line 18 — Totals (column b)
      "schedule-h.1.line.18.taxable_wages_total": 1211,
      // Line 18 — Totals (column h)
      "schedule-h.1.line.18.contributions_total": 1138,
      // Line 19 — Add columns (g) and (h) of line 18
      "schedule-h.1.line.19": 2349,
      // Line 20 — Total cash wages subject to FUTA tax
      "schedule-h.1.line.20": 15900,
      // Line 21 — Multiply line 20 by 6.0% (0.06)
      "schedule-h.1.line.21": 954,
      // Line 22 — Multiply line 20 by 5.4% (0.054)
      "schedule-h.1.line.22": 859,
      // Line 23 — Enter the smaller of line 19 or line 22
      "schedule-h.1.line.23": 775,
      // Line 24 — FUTA tax. Subtract line 23 from line 21
      "schedule-h.1.line.24": 179,
      // Line 25 — Enter the amount from line 8
      "schedule-h.1.line.25": 69878,
      // Line 26 — Add line 16 (or line 24) and line 25
      "schedule-h.1.line.26": 70057,
    },
    renderedText: {
      // Line 17 columns (a), (c) and (d): Nevada, then California, each a full-year rate
      "schedule-h.1.line.17.row1.state_name": "NV",
      "schedule-h.1.line.17.row1.experience_period_from": "01/01/2025",
      "schedule-h.1.line.17.row1.experience_period_to": "12/31/2025",
      "schedule-h.1.line.17.row1.experience_rate": "2.95%",
      "schedule-h.1.line.17.row2.state_name": "CA",
      "schedule-h.1.line.17.row2.experience_period_from": "01/01/2025",
      "schedule-h.1.line.17.row2.experience_period_to": "12/31/2025",
      "schedule-h.1.line.17.row2.experience_rate": "3.4%",
    },
    renderedChecked: [
      // Line A Yes; line 9 Yes (a $1,000 quarter): Part II
      "schedule-h.0.line.A_yes",
      "schedule-h.0.line.9_yes",
      // Line 10 No (two states, one a credit reduction state), 11 No (late), 12 Yes
      "schedule-h.1.line.10_no",
      "schedule-h.1.line.11_no",
      "schedule-h.1.line.12_yes",
      // Line 23 box: late contributions and a credit reduction state
      "schedule-h.1.line.23.late_contributions_credit_reduction",
      // Line 27 Yes: the schedule is attached to Form 1040
      "schedule-h.1.line.27_yes",
    ],
    renderedBlank: [
      // Section A is skipped when a line 10–12 box is No
      "schedule-h.1.line.13_state_name",
      "schedule-h.1.line.14",
      "schedule-h.1.line.15",
      "schedule-h.1.line.16",
      // Part IV is not completed when the schedule is attached to Form 1040
      "schedule-h.1.header.employer_address",
      "schedule-h.1.signing.preparer_name",
    ],
  },
  "schedule-2": {
    engineFields: {
      // Line 9 — Household employment taxes. Attach Schedule H
      "schedule-2.0.line.9_household_employment_taxes": 70057,
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 1980,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 72037,
    },
  },
  "form-8959": {
    engineFields: {
      // Line 1 — Medicare wages and tips from Form W-2, box 5
      "form-8959.0.line.1_medicare_wages_tips": 420000,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 420000,
      // Line 5 — Single threshold
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 6 — Subtract line 5 from line 4
      "form-8959.0.line.6_excess_medicare_wages": 220000,
      // Line 7 — Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9%
      "form-8959.0.line.7_additional_medicare_tax_wages": 1980,
      // Line 18 — Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 1980,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 8070,
      // Line 20 — Enter the amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 420000,
      // Line 21 — Multiply line 20 by 1.45%
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 6090,
      // Line 22 — Subtract line 21 from line 19
      "form-8959.0.line.22_additional_medicare_tax_withholding_wages": 1980,
      // Line 24 — Add lines 22 and 23
      "form-8959.0.line.24_total_additional_medicare_tax_withholding": 1980,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 420000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 420000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 420000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 420000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 420000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 404250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 111035,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 111035,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 111035,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 72037,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 183072,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 190000,
      // Line 25c — Federal income tax withheld from other forms (see instructions)
      "form-1040.line.25c": 1980,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 191980,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 191980,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 8908,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 8908,
    },
  },
};

export function geoframExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
