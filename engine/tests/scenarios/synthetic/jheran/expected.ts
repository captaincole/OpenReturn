/*
 * jheran — LOCKED expected values, drafted from the engine's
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
  "form-8865-schedule-k-1": {
    /*
     * His own Schedule K-1 (Form 8865), the first copy (facts.ts). The second
     * copy is Ilsabet's, a related foreign partner's (schedule-k-1::b03), with
     * no amounts on purpose.
     */
    engineFields: {
      // Box 1 — 229,688 of Schedule B line 22 by day, + 85,462 remedial income
      "form-8865-schedule-k-1.0.part3.box_1": 315150,
    },
    renderedText: {
      // A2 — the reference ID of Form 8865 item G2(b) (item-a2::b01); Tamarind has no EIN
      "form-8865-schedule-k-1.0.part1.a2_reference_id": "TAMARIND2023",
      // B — Partnership's name and address
      "form-8865-schedule-k-1.0.part1.b_name_address":
        "Tamarind Optics Partners LP, 80 Robinson Road, Singapore 068898, Singapore",
      // C — Partner's SSN
      "form-8865-schedule-k-1.0.part2.c_partner_tin": "400008872",
      // D1 — Partner's name and address
      "form-8865-schedule-k-1.0.part2.d1_name_address":
        "Jheran Balisande, 618 Live Oak Bend, Austin, TX 78704",
      // E — profit, loss and capital shares, 60% before his January 6 contribution, 70% after
      "form-8865-schedule-k-1.0.part2.e_profit_begin": "60",
      "form-8865-schedule-k-1.0.part2.e_profit_end": "70",
      "form-8865-schedule-k-1.0.part2.e_loss_begin": "60",
      "form-8865-schedule-k-1.0.part2.e_loss_end": "70",
      "form-8865-schedule-k-1.0.part2.e_capital_begin": "60",
      "form-8865-schedule-k-1.0.part2.e_capital_end": "70",
    },
  },
  "form-8865-schedule-g": {
    engineFields: {
      // Line 1, column (6)(a) — Fair market value on the date of contribution
      "form-8865-schedule-g.0.part1.1_col_6a": 2400000,
      // Line 1, column (6)(c) — Built-in gain on the date of contribution
      "form-8865-schedule-g.0.part1.1_col_6c": 2400000,
      // Line 2, column (6)(a) — Fair market value on the date of contribution
      "form-8865-schedule-g.0.part1.2_col_6a": 1500000,
      // Line 2, column (6)(b) — Basis on the date of contribution
      "form-8865-schedule-g.0.part1.2_col_6b": 300000,
      // Line 2, column (6)(c) — Built-in gain on the date of contribution
      "form-8865-schedule-g.0.part1.2_col_6c": 1200000,
      // Line 3, column (6)(a) — Fair market value on the date of contribution
      "form-8865-schedule-g.0.part1.3_col_6a": 900000,
      // Line 3, column (6)(b) — Basis on the date of contribution
      "form-8865-schedule-g.0.part1.3_col_6b": 450000,
      // Line 3, column (6)(c) — Built-in gain on the date of contribution
      "form-8865-schedule-g.0.part1.3_col_6c": 450000,
      // Line 4, column (6)(a) — Fair market value on the date of contribution
      "form-8865-schedule-g.0.part1.4_col_6a": 600000,
      // Line 4, column (6)(b) — Basis on the date of contribution
      "form-8865-schedule-g.0.part1.4_col_6b": 250000,
      // Line 4, column (6)(c) — Built-in gain on the date of contribution
      "form-8865-schedule-g.0.part1.4_col_6c": 350000,
      // Part I line 1, column (a) — Remaining built-in gain at beginning of tax year
      "form-8865-schedule-g.0.part2.1_col_a": 2080000,
      // Part I line 1, column (b) — Remaining built-in gain at end of tax year
      "form-8865-schedule-g.0.part2.1_col_b": 1728000,
      // Part I line 1, column (c) — Remedial income allocated to U.S. transferor
      "form-8865-schedule-g.0.part2.1_col_c": 64000,
      // Part I line 2, column (a) — Remaining built-in gain at beginning of tax year
      "form-8865-schedule-g.0.part2.2_col_a": 1200000,
      // Part I line 2, column (b) — Remaining built-in gain at end of tax year
      "form-8865-schedule-g.0.part2.2_col_b": 891000,
      // Part I line 2, column (c) — Remedial income allocated to U.S. transferor
      "form-8865-schedule-g.0.part2.2_col_c": 18000,
      // Part I line 2, column (d) — Gain recognized due to acceleration event
      "form-8865-schedule-g.0.part2.2_col_d": 150000,
      // Part I line 3, column (a) — Remaining built-in gain at beginning of tax year
      "form-8865-schedule-g.0.part2.3_col_a": 440385,
      // Part I line 3, column (b) — Remaining built-in gain at end of tax year
      "form-8865-schedule-g.0.part2.3_col_b": 385961,
      // Part I line 3, column (c) — Remedial income allocated to U.S. transferor
      "form-8865-schedule-g.0.part2.3_col_c": 3462,
      // Part I line 4, column (a) — Remaining built-in gain at beginning of tax year
      "form-8865-schedule-g.0.part2.4_col_a": 350000,
      // Part I line 4, column (e) — Gain recognized due to section 367 transfer
      "form-8865-schedule-g.0.part2.4_col_e": 87500,
      // Total row, column (a) — Remaining built-in gain at beginning of tax year
      "form-8865-schedule-g.0.part2.total_col_a": 4070385,
      // Total row, column (b) — Remaining built-in gain at end of tax year
      "form-8865-schedule-g.0.part2.total_col_b": 3004961,
      // Total row, column (c) — Remedial income allocated to U.S. transferor
      "form-8865-schedule-g.0.part2.total_col_c": 85462,
      // Total row, column (d) — Gain recognized due to acceleration event
      "form-8865-schedule-g.0.part2.total_col_d": 150000,
      // Total row, column (e) — Gain recognized due to section 367 transfer
      "form-8865-schedule-g.0.part2.total_col_e": 87500,
      // Part I line 1, column 1(b) — Income: Tax amount
      "form-8865-schedule-g.1.part4.1_col_1b": 64000,
      // Part I line 1, column 3(a) — Deduction: Book amount
      "form-8865-schedule-g.1.part4.1_col_3a": 112000,
      // Part I line 2, column 1(b) — Income: Tax amount
      "form-8865-schedule-g.1.part4.2_col_1b": 18000,
      // Part I line 2, column 3(a) — Deduction: Book amount
      "form-8865-schedule-g.1.part4.2_col_3a": 56000,
      // Part I line 2, column 3(b) — Deduction: Tax amount
      "form-8865-schedule-g.1.part4.2_col_3b": 14000,
      // Part I line 3, column 1(a) — Income: Book amount
      "form-8865-schedule-g.1.part4.3_col_1a": 63000,
      // Part I line 3, column 1(b) — Income: Tax amount
      "form-8865-schedule-g.1.part4.3_col_1b": 66462,
      // Part I line 3, column 3(a) — Deduction: Book amount
      "form-8865-schedule-g.1.part4.3_col_3a": 16154,
      // Part I line 3, column 3(b) — Deduction: Tax amount
      "form-8865-schedule-g.1.part4.3_col_3b": 8077,
    },
    renderedText: {
      "form-8865-schedule-g.0.header.name_of_filer": "Jheran Balisande",
      "form-8865-schedule-g.0.header.partnership_name": "Tamarind Optics Partners LP",
      "form-8865-schedule-g.0.header.reference_id_number": "TAMARIND2023",
      "form-8865-schedule-g.0.header.us_transferor_name": "Jheran Balisande",
      "form-8865-schedule-g.0.part1.1_col_1": "2023",
      "form-8865-schedule-g.0.part1.1_col_2":
        "Customer relationships and goodwill of Balisande Instruments",
      "form-8865-schedule-g.0.part1.1_col_3": "15 years",
      "form-8865-schedule-g.0.part1.4_col_1": "2025",
      "form-8865-schedule-g.1.part3.1_col_1a": "70",
      "form-8865-schedule-g.1.part3.3_col_2b": "5",
      "form-8865-schedule-g.1.part3.4_col_4c": "25",
    },
    renderedBlank: [
      "form-8865-schedule-g.0.part1.4_col_3",
      "form-8865-schedule-g.0.part1.4a_col_6a",
      "form-8865-schedule-g.0.part2.1_col_d",
      "form-8865-schedule-g.0.part2.1_col_e",
      "form-8865-schedule-g.0.header.successor_partnership",
    ],
    renderedChecked: [
      "form-8865-schedule-g.0.header.filing_year_tax_year_of_contribution",
      "form-8865-schedule-g.0.header.filing_year_annual_reporting",
      "form-8865-schedule-g.0.part1.1_col_4",
      "form-8865-schedule-g.0.part1.1_col_7d",
      "form-8865-schedule-g.0.part1.2_col_7a",
      "form-8865-schedule-g.0.part1.2_col_7d",
      "form-8865-schedule-g.0.part1.3_col_5",
      "form-8865-schedule-g.0.part1.3_col_7d",
      "form-8865-schedule-g.0.part1.4_col_7e",
      "form-8865-schedule-g.0.part1.tiered_partnership_rules_no",
      "form-8865-schedule-g.1.part5.1_acceleration_event_yes",
      "form-8865-schedule-g.1.part5.2_termination_event_no",
      "form-8865-schedule-g.1.part5.3_successor_event_no",
      "form-8865-schedule-g.1.part5.4_tax_disposition_yes",
      "form-8865-schedule-g.1.part5.5_section_367_transfer_yes",
      "form-8865-schedule-g.1.part5.6a_additional_721c_property_yes",
      "form-8865-schedule-g.1.part5.6b_gain_deferral_method_yes",
      "form-8865-schedule-g.1.part5.7a_treaty_waiver_filed_yes",
      "form-8865-schedule-g.1.part5.7b_effectively_connected_income_yes",
    ],
  },
  // Form 8865, from the partnership's statements (facts.ts), checked by hand on 2026-11-29.
  /*
   * Schedule H from his answers (events.ts); added after the schedule was
   * joined to Schedule G. Each row's column (a) is the property's Schedule G
   * line, and each amount matches Schedule G Part II.
   */
  "form-8865-schedule-h": {
    engineFields: {
      // Part I row 1, column (d) — 150,000 − 0, not more than 1,170,000 (1.721(c)-5(d)(3)); Schedule G line 2 (d)
      "form-8865-schedule-h.0.part1.row_1_col_d": 150000,
      // Part I row 1, column (e) — the section 734 adjustment (decision 8865-schedule-h-1)
      "form-8865-schedule-h.0.part1.row_1_col_e": 150000,
      // Part IV row 1, column (e) — (1,920,000 + 990,000 + 428,846) × 63 / 70; Schedule G total (b)
      "form-8865-schedule-h.0.part4.row_1_col_e": 3004961,
      // Part V row 1, column (d) — 350,000 × 25%; Schedule G line 4 (e)
      "form-8865-schedule-h.0.part5.row_1_col_d": 87500,
    },
    renderedText: {
      "form-8865-schedule-h.0.header.name_of_filer": "Jheran Balisande",
      "form-8865-schedule-h.0.header.partnership_name": "Tamarind Optics Partners LP",
      "form-8865-schedule-h.0.part1.row_1_col_a": "2",
      "form-8865-schedule-h.0.part1.row_1_col_c": "06/30/2025",
      "form-8865-schedule-h.0.part4.row_1_col_c": "7%",
      "form-8865-schedule-h.0.part4.row_1_col_d": "63%",
      "form-8865-schedule-h.0.part5.row_1_col_a": "4",
      "form-8865-schedule-h.0.part6.row_1_supplemental_information":
        "Part IV, row 1, column (e) by property: Schedule G, Part I, line 1 $1,728,000; Schedule G, Part I, line 2 $891,000; Schedule G, Part I, line 3 $385,961",
    },
    renderedBlank: [
      "form-8865-schedule-h.0.header.successor_partnership",
      "form-8865-schedule-h.0.part1.row_2_col_a",
      "form-8865-schedule-h.0.part2.row_1_col_a",
      "form-8865-schedule-h.0.part3.row_1_col_a",
    ],
    renderedChecked: [
      "form-8865-schedule-h.0.header.filing_year_tax_year_of_contribution",
      "form-8865-schedule-h.0.header.filing_year_annual_reporting",
      "form-8865-schedule-h.0.part1.row_1_col_f",
    ],
  },
  /*
   * Schedule O from his answers (facts.ts): the two properties of his
   * January 6, 2025 contribution, lines 2 and 4 of his Schedule G. Section
   * 721(c) property under the gain deferral method: column (g) is 0.
   */
  "form-8865-schedule-o": {
    engineFields: {
      // Row 10 (Tangible property used in trade or business), column (c) — the land
      "form-8865-schedule-o.0.part1.row_10_col_c": 600000,
      // Row 18 (Intangible property, other than section 197(f)(9)), column (d) — the trademarks' basis
      "form-8865-schedule-o.0.part1.row_18_col_d": 300000,
      // Totals, column (c) — 600,000 + 1,500,000: his Form 8865 contribution
      "form-8865-schedule-o.0.part1.total_col_c": 2100000,
      // Totals, column (d) — 250,000 + 300,000
      "form-8865-schedule-o.0.part1.total_col_d": 550000,
      // Totals, column (g) — Gain recognized on transfer
      "form-8865-schedule-o.0.part1.total_col_g": 0,
    },
    renderedText: {
      "form-8865-schedule-o.0.header.name_of_transferor": "Jheran Balisande",
      "form-8865-schedule-o.0.part1.row_18_col_a": "01/06/2025",
      "form-8865-schedule-o.0.part1.row_18_col_e": "15 years",
      "form-8865-schedule-o.0.part1.3a_percent_before_transfer": "60",
      "form-8865-schedule-o.0.part1.3b_percent_after_transfer": "70",
    },
    renderedBlank: ["form-8865-schedule-o.0.part1.row_10_col_e"],
    renderedChecked: [
      "form-8865-schedule-o.0.header.1a_section_721c_partnership_yes",
      "form-8865-schedule-o.0.header.1b_gain_deferral_method_yes",
      "form-8865-schedule-o.0.header.2_platform_contribution_no",
      "form-8865-schedule-o.0.part3.904f3_gain_recognition_no",
    ],
  },
  "form-8865": {
    engineFields: {
      // Schedule B, line 1a — Gross receipts or sales
      "form-8865.2.sched_b.1a_gross_receipts_sales": 1850000,
      // Schedule B, line 1c — 1a less returns and allowances (none)
      "form-8865.2.sched_b.1c_net_receipts": 1850000,
      // Schedule B, line 2 — Cost of goods sold
      "form-8865.2.sched_b.2_cost_of_goods_sold": 940000,
      // Schedule B, line 3 — 1,850,000 − 940,000
      "form-8865.2.sched_b.3_gross_profit": 910000,
      // Schedule B, line 8 — Total income (loss)
      "form-8865.2.sched_b.8_total_income": 910000,
      // Schedule B, line 9 — Salaries and wages
      "form-8865.2.sched_b.9_salaries_wages": 310000,
      // Schedule B, line 16a — Depreciation
      "form-8865.2.sched_b.16a_depreciation": 271231,
      // Schedule B, line 16c — Depreciation less depreciation reported elsewhere (none)
      "form-8865.2.sched_b.16c_net_depreciation": 271231,
      // Schedule B, line 21 — 310,000 + 271,231
      "form-8865.2.sched_b.21_total_deductions": 581231,
      // Schedule B, line 22 — 910,000 − 581,231
      "form-8865.2.sched_b.22_ordinary_business_income": 328769,
      // Schedule K, line 1 — Schedule B, line 22
      "form-8865.2.sched_k.1_ordinary_business_income": 328769,
      // Schedule L, line 1, column (d) — Cash, end of year
      "form-8865.3.sched_l.1_col_d": 420000,
      // Schedule L, line 14, column (d) — Total assets
      "form-8865.4.sched_l.14_col_d": 420000,
      // Schedule L, line 21, column (d) — Partners' capital accounts
      "form-8865.4.sched_l.21_col_d": 420000,
      // Schedule L, line 22, column (d) — Total liabilities and capital
      "form-8865.4.sched_l.22_col_d": 420000,
      // Schedule M, line 2b, column (b) — Total foreign assets, general category
      "form-8865.4.sched_m.2b_col_b": 420000,
      // Schedule M-1, line 1 — Net income (loss) per books
      "form-8865.4.sched_m1.1_net_income_per_books": 328769,
      // Schedule M-1, line 5 — Add lines 1 through 4
      "form-8865.4.sched_m1.5_add_lines_1_through_4": 328769,
      // Schedule M-1, line 9 — Line 5 less line 8
      "form-8865.4.sched_m1.9_income_loss": 328769,
    },
    renderedChecked: [
      // A U.S. transferor of section 721(c) property (Category 1) that contributed property this year (Category 3).
      "form-8865.0.line.a_category_1",
      "form-8865.0.line.a_category_3",
      "form-8865.0.line.h6_721c_partnership_yes",
    ],
  },
  /*
   * His Schedule K-1 (Form 8865) (facts.ts): box 1, $315,150, is nonpassive
   * (he materially participates) and reaches Form 1040 line 8.
   */
  "schedule-e": {
    engineFields: {
      // Line 32 — Total partnership and S corporation income or (loss)
      "schedule-e.1.line.32_total_partnership_s_corp_income": 315150,
      // Line 41 — Total income or (loss)
      "schedule-e.1.line.41_total_income_or_loss": 315150,
      // Line 28 row A, column (k) — Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_a_col_k_nonpassive_income": 315150,
      // Line 29a — Totals, column (k)
      "schedule-e.1.line.29a_totals_col_k": 315150,
      // Line 30 — Add columns (h) and (k) of line 29a
      "schedule-e.1.line.30_add_income_columns": 315150,
    },
    renderedText: {
      "schedule-e.1.line.28_row_a_col_a_name": "Tamarind Optics Partners LP",
      "schedule-e.1.line.28_row_a_col_b_entity_type": "P",
    },
    renderedChecked: [
      "schedule-e.1.line.27_no",
      // (c) the partnership is a foreign partnership
      "schedule-e.1.line.28_row_a_col_c_foreign_partnership",
    ],
  },
  "schedule-1": {
    engineFields: {
      // Line 5 — Schedule E, line 41
      "schedule-1.0.line.5": 315150,
      // Line 10 — Combine lines 1 through 7 and 9
      "schedule-1.0.line.10": 315150,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 192000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 192000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 315150,
      /*
       * Line 9 and downstream totals wait: Schedule H reports $237,500 of recognized gain whose
       * events name no Form 4797 or Form 8949 fact, so Schedule H asks for its fact again
       * (8865-schedule-h-F1; README.md says why the scenario waits on purpose).
       */
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 36000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 36000,
    },
  },
};

export function jheranExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
