/*
 * urien — LOCKED expected values, drafted from the engine's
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
  "schedule-b": {
    engineFields: {
      // Line 1 — Amount (row 1)
      "schedule-b.0.line.1_amount_1": 610,
      // Line 1 — Amount (row 2)
      "schedule-b.0.line.1_amount_2": 2150,
      // Line 2 — Add the amounts on line 1
      "schedule-b.0.line.2_total_interest": 2760,
      // Line 4 — Subtract line 3 from line 2. Enter the result here and on Form 1040 or 1040-SR, l
      "schedule-b.0.line.4_taxable_interest": 2760,
      // Line 5 — Amount (row 1)
      "schedule-b.0.line.5_amount_1": 1240,
      // Line 6 — Add the amounts on line 5. Enter the total here and on Form 1040 or 1040-SR, line
      "schedule-b.0.line.6_total_ordinary_dividends": 1240,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 28 row A — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_a_col_k_nonpassive_income": 18400,
      // Line 29a — Totals, column (k) nonpassive income
      "schedule-e.1.line.29a_totals_col_k": 18400,
      // Line 30 — Add columns (h) and (k) of line 29a
      "schedule-e.1.line.30_add_income_columns": 18400,
      // Line 32 — Total partnership and S corporation income or (loss). Combine lines 30 and 31
      "schedule-e.1.line.32_total_partnership_s_corp_income": 18400,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 18400,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 18400,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 18400,
    },
  },
  /*
   * Form 8082 has no tax. The first copy is the S corporation's notice: no
   * return filed and no K-1 by the due date, so both boxes of column (b) and 0 in column (c) on
   * each line, and column (d) is the estimate the return reports
   * (irs-8082-inst-2025::sec::lines-8-through-11-inconsistent-treatment::b02,
   * ::b03). Checked by hand against the rendered PDF (README.md). The golden
   * PDF holds this first copy only; the second copy, the estate's notice, is
   * checked in tests/unit/federal/8082/form.test.ts.
   */
  "form-8082": {
    renderedText: {
      "form-8082.0.header.taxpayer_name": "Urien Halvard",
      "form-8082.0.header.identifying_number": "400-00-8082",
      "form-8082.0.line.3_pass_through_entity_ein": "00-0008082",
      "form-8082.0.line.4_pass_through_entity_name_address":
        "Stedding Joinery, Inc.\n1420 Cedar Bend Drive\nAustin, TX 78758",
      "form-8082.0.line.6_entity_tax_year_begin_month": "01",
      "form-8082.0.line.6_entity_tax_year_begin_day": "01",
      "form-8082.0.line.6_entity_tax_year_begin_year": "2025",
      "form-8082.0.line.6_entity_tax_year_end_month": "12",
      "form-8082.0.line.6_entity_tax_year_end_day": "31",
      "form-8082.0.line.6_entity_tax_year_end_year": "2025",
      "form-8082.0.line.7_your_tax_year_begin_month": "01",
      "form-8082.0.line.7_your_tax_year_begin_day": "01",
      "form-8082.0.line.7_your_tax_year_begin_year": "2025",
      "form-8082.0.line.7_your_tax_year_end_month": "12",
      "form-8082.0.line.7_your_tax_year_end_day": "31",
      "form-8082.0.line.7_your_tax_year_end_year": "2025",
      "form-8082.0.line.8_item_description_col_a":
        "Box 1, ordinary business income\n(estimated): Schedule E, line 28",
      "form-8082.0.line.9_item_description_col_a":
        "Box 4, interest income (estimated):\nSchedule B, line 1",
      "form-8082.0.line.10_item_description_col_a":
        "Box 5a, ordinary dividends\n(estimated): Schedule B, line 5",
      "form-8082.0.line.11_item_description_col_a":
        "Box 5b, qualified dividends\n(estimated): Form 1040, line 3a",
      "form-8082.0.line.8_amount_as_shown_col_c": "0",
      "form-8082.0.line.8_amount_you_report_col_d": "18,400",
      "form-8082.0.line.8_amount_of_change_col_e": "18,400",
      "form-8082.1.part3.explanations":
        "Lines 8 through 11: S corporation return not filed.\nLine 8: Estimated from the corporation's 2025 profit and loss statement and its 40% allocation; the corporation extended\nits return.",
    },
    renderedChecked: [
      "form-8082.0.line.1a_notice_inconsistent_treatment",
      "form-8082.0.line.2a_s_corporation",
      ...[8, 9, 10, 11].flatMap((line) => [
        `form-8082.0.line.${line}_inconsistency_amount_col_b`,
        `form-8082.0.line.${line}_inconsistency_treatment_col_b`,
      ]),
    ],
    renderedBlank: [
      "form-8082.0.line.1b_bba_aar",
      // The corporation has not filed its return, so it has no service center yet.
      "form-8082.0.line.5_irs_center_entity_filed",
      "form-8082.0.line.1b_b_adjustments_result_in_iu_yes",
      "form-8082.0.line.1b_e_applying_modifications_to_iu_no",
      "form-8082.0.line.2b_estate",
      "form-8082.0.line.2e_bba_partnership",
    ],
    engineFields: {
      "form-8082.0.line.8_amount_as_shown_col_c": 0,
      "form-8082.0.line.9_amount_as_shown_col_c": 0,
      "form-8082.0.line.10_amount_as_shown_col_c": 0,
      "form-8082.0.line.11_amount_as_shown_col_c": 0,
      // Line 8 — (d) Amount you are reporting
      "form-8082.0.line.8_amount_you_report_col_d": 18400,
      // Line 8 — (e) Amount of change (column (d) less column (c))
      "form-8082.0.line.8_amount_of_change_col_e": 18400,
      // Line 9 — (d) Amount you are reporting
      "form-8082.0.line.9_amount_you_report_col_d": 610,
      // Line 9 — (e) Amount of change (column (d) less column (c))
      "form-8082.0.line.9_amount_of_change_col_e": 610,
      // Line 10 — (d) Amount you are reporting
      "form-8082.0.line.10_amount_you_report_col_d": 1240,
      // Line 10 — (e) Amount of change (column (d) less column (c))
      "form-8082.0.line.10_amount_of_change_col_e": 1240,
      // Line 11 — (d) Amount you are reporting
      "form-8082.0.line.11_amount_you_report_col_d": 980,
      // Line 11 — (e) Amount of change (column (d) less column (c))
      "form-8082.0.line.11_amount_of_change_col_e": 980,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 96000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 96000,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 2760,
      // Line 3a — Qualified dividends
      "form-1040.line.3a": 980,
      // Line 3b — Ordinary dividends
      "form-1040.line.3b": 1240,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 18400,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 118400,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 118400,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 118400,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 102650,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 17428,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 17428,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 17428,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 17428,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 18000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 18000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 18000,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 572,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 572,
    },
  },
};

export function urienExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
