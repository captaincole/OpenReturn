/*
 * bruan — LOCKED expected values, drafted from the engine's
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
  /*
   * Schedule G from his answers (scheduleG.ts); added after the schedule was
   * joined to Schedule H. Sixteen properties in descending value: lines 1 to
   * 4 print, lines 5 to 16 are line 4a. Part VI row 1 is a gap: the engine
   * writes no attached statement. Column (b): (a) less book over tax
   * recovery, less (d) and (e) (decision 8865-schedule-g-1); 80% kept on the
   * lines with 7(d) (12 of his 60 points sold).
   */
  "form-8865-schedule-k-1": {
    /*
     * His own Schedule K-1 (Form 8865), the first copy, with no amounts on
     * purpose (facts.ts). The second copy is Kaelen's, a related foreign
     * partner's (schedule-k-1::b03), also with no amounts.
     */
    engineFields: {},
    renderedText: {
      // A1 — Partnership's EIN
      "form-8865-schedule-k-1.0.part1.a1_ein": "00-0008875",
      // A2 — the reference ID of Form 8865 item G2(b) (item-a2::b01)
      "form-8865-schedule-k-1.0.part1.a2_reference_id": "HALVREN2023",
      // B — Partnership's name and address
      "form-8865-schedule-k-1.0.part1.b_name_address":
        "Halvren Optics KG, Carl-Zeiss-Ring 12, Jena, Thuringia, Germany",
      // C — Partner's SSN
      "form-8865-schedule-k-1.0.part2.c_partner_tin": "400008873",
      // D1 — Partner's name and address
      "form-8865-schedule-k-1.0.part2.d1_name_address":
        "Bruan Vessant, 77 Juniper Ridge Court, Reno, NV 89511",
    },
  },
  "form-8865-schedule-g": {
    engineFields: {
      // Line 1, column (6)(a) — Fair market value on the date of contribution
      "form-8865-schedule-g.0.part1.1_col_6a": 1500000,
      // Line 1, column (6)(c) — 1,500,000 − 500,000
      "form-8865-schedule-g.0.part1.1_col_6c": 1000000,
      // Line 2, column (6)(c) — 1,200,000 − 780,000
      "form-8865-schedule-g.0.part1.2_col_6c": 420000,
      // Part II line 2, column (a) — contributed this year: column 6(c)
      "form-8865-schedule-g.0.part2.2_col_a": 420000,
      // Line 4, column (6)(a) — Fair market value on the date of contribution
      "form-8865-schedule-g.0.part1.4_col_6a": 900000,
      // Line 4a, column (6)(a) — lines 5 to 16: 800,000 + 700,000 + … + 250,000
      "form-8865-schedule-g.0.part1.4a_col_6a": 5890000,
      // Line 4a, column (6)(b) — Basis on the date of contribution
      "form-8865-schedule-g.0.part1.4a_col_6b": 3700000,
      // Line 4a, column (6)(c) — 5,890,000 − 3,700,000
      "form-8865-schedule-g.0.part1.4a_col_6c": 2190000,
      // Part II line 1, column (a) — stated start of the year
      "form-8865-schedule-g.0.part2.1_col_a": 905000,
      // Part II line 1, column (b) — (905,000 − (100,000 − 25,000)) × 80%
      "form-8865-schedule-g.0.part2.1_col_b": 664000,
      // Part II line 1, column (c) — Remedial income allocated to U.S. transferor
      "form-8865-schedule-g.0.part2.1_col_c": 30000,
      // Part II line 2, column (b) — the full acceleration event ends the method
      "form-8865-schedule-g.0.part2.2_col_b": 0,
      // Part II line 2, column (d) — 412,350.40, as Schedule H Part I row 1
      "form-8865-schedule-g.0.part2.2_col_d": 412350,
      // Part II line 3, column (b) — (452,000 − 22,000) × 80%
      "form-8865-schedule-g.0.part2.3_col_b": 344000,
      // Part II line 4, column (b) — 290,000 − 20,000 − 95,500 (section 734(b) basis adjustment, 1.721(c)-5(d)(3))
      "form-8865-schedule-g.0.part2.4_col_b": 174500,
      // Part II line 4, column (d) — as Schedule H Part I row 2
      "form-8865-schedule-g.0.part2.4_col_d": 83250,
      // Total row, column (a) — all sixteen properties
      "form-8865-schedule-g.0.part2.total_col_a": 4103700,
      // Total row, column (b) — all sixteen properties
      "form-8865-schedule-g.0.part2.total_col_b": 2096169,
      // Total row, column (c) — Remedial income allocated to U.S. transferor
      "form-8865-schedule-g.0.part2.total_col_c": 118838,
      // Total row, column (d) — 412,350 + 83,250 + 18,726 (Schedule H Part I)
      "form-8865-schedule-g.0.part2.total_col_d": 514326,
      // Total row, column (e) — 120,000 + 30,000 + 20,938 (Schedule H Part V)
      "form-8865-schedule-g.0.part2.total_col_e": 170938,
      // Part IV line 1, column 3(a) — 60% of the book recovery of 100,000
      "form-8865-schedule-g.1.part4.1_col_3a": 60000,
      // Part IV line 2, column 3(b) — 60% of the tax recovery of 52,000
      "form-8865-schedule-g.1.part4.2_col_3b": 31200,
    },
    renderedText: {
      "form-8865-schedule-g.0.header.name_of_filer": "Bruan Vessant",
      "form-8865-schedule-g.0.header.partnership_name": "Halvren Optics KG",
      "form-8865-schedule-g.0.header.reference_id_number": "HALVREN2023",
      "form-8865-schedule-g.0.part1.1_col_2": "Optical-design patent portfolio",
      "form-8865-schedule-g.0.part1.4_col_2": "Thin-film deposition process know-how",
      "form-8865-schedule-g.0.part1.4a_col_2": "12 properties (lines 5 to 16)",
      "form-8865-schedule-g.1.part3.1_col_1a": "60",
      "form-8865-schedule-g.1.part3.1_col_1c": "40",
    },
    renderedBlank: ["form-8865-schedule-g.0.part2.1_col_d", "form-8865-schedule-g.0.part2.3_col_e"],
    renderedChecked: [
      "form-8865-schedule-g.0.header.successor_partnership",
      "form-8865-schedule-g.0.header.filing_year_tax_year_of_contribution",
      "form-8865-schedule-g.0.header.filing_year_annual_reporting",
      "form-8865-schedule-g.0.part1.1_col_7d",
      "form-8865-schedule-g.0.part1.2_col_7a",
      "form-8865-schedule-g.0.part1.4a_col_7b",
      "form-8865-schedule-g.0.part1.4a_col_7e",
      "form-8865-schedule-g.0.part1.tiered_partnership_rules_yes",
      "form-8865-schedule-g.1.part5.2_termination_event_yes",
      "form-8865-schedule-g.1.part5.3_successor_event_yes",
      "form-8865-schedule-g.1.part5.6a_additional_721c_property_yes",
    ],
  },
  /*
   * Schedule O from his answers (scheduleO.ts): the three properties of his
   * January 10, 2025 contribution, lines 2, 5 and 12 of his Schedule G.
   * Section 721(c) property under the gain deferral method: column (g) is 0.
   */
  "form-8865-schedule-o": {
    engineFields: {
      // Row 10 (Tangible property used in trade or business), column (c) — the polishing machine
      "form-8865-schedule-o.0.part1.row_10_col_c": 800000,
      // Row 10, column (g) — gain deferral method applied
      "form-8865-schedule-o.0.part1.row_10_col_g": 0,
      // Row 18 (Intangible property, other than section 197(f)(9)), column (c) — the lens-coating patent
      "form-8865-schedule-o.0.part1.row_18_col_c": 1200000,
      // Row 19, column (d) — the anti-glare trademark's basis
      "form-8865-schedule-o.0.part1.row_19_col_d": 220000,
      // Totals, column (c) — 800,000 + 1,200,000 + 400,000: his Form 8865 contribution
      "form-8865-schedule-o.0.part1.total_col_c": 2400000,
      // Totals, column (d) — 640,000 + 780,000 + 220,000
      "form-8865-schedule-o.0.part1.total_col_d": 1640000,
      // Totals, column (g) — Gain recognized on transfer
      "form-8865-schedule-o.0.part1.total_col_g": 0,
    },
    renderedText: {
      "form-8865-schedule-o.0.header.name_of_transferor": "Bruan Vessant",
      "form-8865-schedule-o.0.part1.row_10_col_a": "01/10/2025",
      "form-8865-schedule-o.0.part1.row_18_col_b": "Lens-coating patent",
      "form-8865-schedule-o.0.part1.row_18_col_f": "Remedial",
      "form-8865-schedule-o.0.part1.3a_percent_before_transfer": "50",
      "form-8865-schedule-o.0.part1.3b_percent_after_transfer": "60",
      "form-8865-schedule-o.0.part1.supplemental_info_line_4":
        "Section 721(c) property: row 10, row 18, row 19; the gain deferral method is applied",
    },
    renderedChecked: [
      "form-8865-schedule-o.0.header.1a_section_721c_partnership_yes",
      "form-8865-schedule-o.0.header.1b_gain_deferral_method_yes",
      "form-8865-schedule-o.0.header.2_platform_contribution_no",
      "form-8865-schedule-o.0.part3.904f3_gain_recognition_no",
    ],
  },
  "form-8865-schedule-h": {
    engineFields: {
      // Row 1, column (d) — Gain recognized
      "form-8865-schedule-h.0.part1.row_1_col_d": 412350,
      // Row 1, column (e) — Partnership's adjustment to section 721(c) property tax basis
      "form-8865-schedule-h.0.part1.row_1_col_e": 412350,
      // Row 2, column (d) — Gain recognized
      "form-8865-schedule-h.0.part1.row_2_col_d": 83250,
      // Row 2, column (e) — Partnership's adjustment to section 721(c) property tax basis
      "form-8865-schedule-h.0.part1.row_2_col_e": 95500,
      // Row 3, column (d) — Gain recognized
      "form-8865-schedule-h.0.part1.row_3_col_d": 18726,
      // Row 3, column (e) — Partnership's adjustment to section 721(c) property tax basis
      "form-8865-schedule-h.0.part1.row_3_col_e": 18726,
      // Row 1, column (e) — Aggregate remaining built-in gain attributed to partnership interest r
      "form-8865-schedule-h.0.part4.row_1_col_e": 1323000,
      // Row 2, column (e) — Aggregate remaining built-in gain attributed to partnership interest r
      "form-8865-schedule-h.0.part4.row_2_col_e": 1191435,
      // Row 3, column (e) — Aggregate remaining built-in gain attributed to partnership interest r
      "form-8865-schedule-h.0.part4.row_3_col_e": 1092480,
      // Row 1, column (d) — Gain recognized
      "form-8865-schedule-h.0.part5.row_1_col_d": 120000,
      // Row 2, column (d) — Gain recognized
      "form-8865-schedule-h.0.part5.row_2_col_d": 30000,
      // Row 3, column (d) — Gain recognized
      "form-8865-schedule-h.0.part5.row_3_col_d": 20938,
    },
    renderedText: {
      "form-8865-schedule-h.0.header.name_of_filer": "Bruan Vessant",
      "form-8865-schedule-h.0.header.partnership_name": "Halvren Optics KG",
      "form-8865-schedule-h.0.header.partnership_ein": "00-0008875",
      "form-8865-schedule-h.0.header.reference_id_number": "HALVREN2023",
      "form-8865-schedule-h.0.header.us_transferor_name": "Bruan Vessant",
      "form-8865-schedule-h.0.part1.row_2_col_b":
        "Cash distribution to Kaelen Vessant; section 754 election in effect (Regs. sec. 1.721(c)-5(d)(3))",
      "form-8865-schedule-h.0.part2.row_1_col_b":
        "Sale of the optical-sensor patent for cash (Regs. sec. 1.721(c)-5(b)(6))",
      "form-8865-schedule-h.0.part2.row_1_col_c": "02/20/2025",
      "form-8865-schedule-h.0.part3.row_3_col_d":
        "Halvren Lens Labs LP, 2200 Kietzke Lane, Reno, NV 89502, U.S. TIN 00-0008872",
      "form-8865-schedule-h.0.part4.row_1_col_c": "6%",
      "form-8865-schedule-h.0.part4.row_1_col_d": "54%",
      "form-8865-schedule-h.0.part6.row_2_supplemental_information":
        "Part IV, row 2, column (e) by property: Schedule G, Part I, line 1 $731,481; Schedule G, Part I, line 3 $366,204; Schedule G, Part I, line 6 $93,750",
    },
    renderedBlank: [
      "form-8865-schedule-h.0.header.successor_us_transferor",
      "form-8865-schedule-h.0.part1.row_1_col_f",
    ],
    renderedChecked: [
      "form-8865-schedule-h.0.header.successor_partnership",
      "form-8865-schedule-h.0.header.filing_year_tax_year_of_contribution",
      "form-8865-schedule-h.0.header.filing_year_annual_reporting",
      "form-8865-schedule-h.0.part1.row_2_col_f",
      "form-8865-schedule-h.0.part1.row_3_col_f",
    ],
  },
  /*
   * Form 8865 from Halvren's fact and its statement in euros, at the engine's
   * 2025 rate of 0.8860 euro per dollar: 3,600,000 / 0.886 = 4,063,205;
   * 1,450,000 / 0.886 = 1,636,569; 820,000 / 0.886 = 925,508; 210,000 / 0.886 = 237,020.
   * Category 1 (60% at the start of the year) and Category 3 (the 2025 contribution).
   */
  "form-8865": {
    engineFields: {
      // Line H8a — Number of Forms 8858 attached
      "form-8865.0.line.h8a_forms_8858_count": 0,
      // Line 13 — Number of foreign partners subject to section 864(c)(8)
      "form-8865.1.line.13_foreign_partners_864c8": 0,
      // Schedule B, line 1a — Gross receipts or sales
      "form-8865.2.sched_b.1a_gross_receipts_sales": 4063205,
      // Schedule B, line 1c — Gross receipts or sales less returns and allowances
      "form-8865.2.sched_b.1c_net_receipts": 4063205,
      // Schedule B, line 2 — Cost of goods sold
      "form-8865.2.sched_b.2_cost_of_goods_sold": 1636569,
      // Schedule B, line 3 — Gross profit. Subtract line 2 from line 1c
      "form-8865.2.sched_b.3_gross_profit": 2426636,
      // Schedule B, line 8 — Total income (loss). Combine lines 3 through 7
      "form-8865.2.sched_b.8_total_income": 2426636,
      // Schedule B, line 9 — Salaries and wages (other than to partners)
      "form-8865.2.sched_b.9_salaries_wages": 925508,
      // Schedule B, line 20 — Other deductions
      "form-8865.2.sched_b.20_other_deductions": 237020,
      // Schedule B, line 21 — Total deductions
      "form-8865.2.sched_b.21_total_deductions": 1162528,
      // Schedule B, line 22 — Ordinary business income (loss)
      "form-8865.2.sched_b.22_ordinary_business_income": 1264108,
      // Schedule K, line 1 — Ordinary business income (loss) (Schedule B, line 22)
      "form-8865.2.sched_k.1_ordinary_business_income": 1264108,
    },
    renderedText: {
      "form-8865.0.header.filer_name": "Bruan Vessant",
      "form-8865.0.line.g1_partnership_name_address":
        "Halvren Optics KG, Carl-Zeiss-Ring 12, Jena, Thuringia, Germany",
      "form-8865.0.line.g2a_partnership_ein": "00-0008875",
      "form-8865.0.line.g2b_partnership_reference_id": "HALVREN2023",
      "form-8865.0.line.g8a_functional_currency": "Euro (EUR)",
      "form-8865.0.line.g8b_exchange_rate": "0.8860",
      "form-8865.1.sched_a2.row_1_col_foreign_partner_name": "Kaelen Vessant",
    },
    renderedBlank: ["form-8865.0.header.filer_address_street", "form-8865.0.line.a_category_2"],
    renderedChecked: [
      "form-8865.0.line.a_category_1",
      "form-8865.0.line.a_category_3",
      "form-8865.0.line.h6_721c_partnership_yes",
      "form-8865.1.sched_a2.row_1_col_related_transferor",
    ],
  },
  /*
   * His Schedule K-1 (Form 8865) with no amounts (facts.ts): the partnership's
   * row prints, and no amount reaches Form 1040.
   */
  "schedule-e": {
    engineFields: {
      // Line 32 — Total partnership and S corporation income or (loss)
      "schedule-e.1.line.32_total_partnership_s_corp_income": 0,
      // Line 41 — Total income or (loss)
      "schedule-e.1.line.41_total_income_or_loss": 0,
    },
    renderedText: {
      "schedule-e.1.line.28_row_a_col_a_name": "Halvren Optics KG",
      "schedule-e.1.line.28_row_a_col_b_entity_type": "P",
      "schedule-e.1.line.28_row_a_col_d_ein": "00-0008875",
    },
    renderedChecked: [
      "schedule-e.1.line.27_no",
      // (c) the partnership is a foreign partnership
      "schedule-e.1.line.28_row_a_col_c_foreign_partnership",
    ],
  },
  "form-4797": {
    engineFields: {
      // Line 10, row 1 — (d) Gross sales price: basis 780,000 + Schedule H Part I row 1 gain
      "form-4797.0.line.10_row1_col_d": 1192350,
      // Line 10, row 1 — (f) Cost or other basis, plus improvements and expense of sale
      "form-4797.0.line.10_row1_col_f": 780000,
      // Line 10, row 1 — (g) Gain or (loss). Subtract (f) from the sum of (d) and (e)
      "form-4797.0.line.10_row1_col_g": 412350,
      // Line 10, row 2 — (d) Gross sales price: basis 600,000 + Part I row 2 gain
      "form-4797.0.line.10_row2_col_d": 683250,
      // Line 10, row 2 — (f) Cost or other basis, plus improvements and expense of sale
      "form-4797.0.line.10_row2_col_f": 600000,
      // Line 10, row 2 — (g) Gain or (loss). Subtract (f) from the sum of (d) and (e)
      "form-4797.0.line.10_row2_col_g": 83250,
      // Line 10, row 3 — (d) Gross sales price: basis 20,000 + Part V row 1 gain
      "form-4797.0.line.10_row3_col_d": 140000,
      // Line 10, row 3 — (f) Cost or other basis, plus improvements and expense of sale
      "form-4797.0.line.10_row3_col_f": 20000,
      // Line 10, row 3 — (g) Gain or (loss). Subtract (f) from the sum of (d) and (e)
      "form-4797.0.line.10_row3_col_g": 120000,
      // Line 10, row 4 — (d) Gross sales price: basis 210,000 + Part V row 2 gain
      "form-4797.0.line.10_row4_col_d": 240000,
      // Line 10, row 4 — (f) Cost or other basis, plus improvements and expense of sale
      "form-4797.0.line.10_row4_col_f": 210000,
      // Line 10, row 4 — (g) Gain or (loss). Subtract (f) from the sum of (d) and (e)
      "form-4797.0.line.10_row4_col_g": 30000,
      // Line 13 — Gain, if any, from line 31
      "form-4797.0.line.13_gain_from_line_31": 18726,
      /*
       * Line 17 — Combine lines 10 through 16: the four rows above, the lens-tinting patent's
       * row on a second copy (20,938) and line 13: 412,350.40 + 83,250 + 120,000 + 30,000.20
       * + 20,938 + 18,725.60 = 685,264.20.
       */
      "form-4797.0.line.17_ordinary_gain_loss_total": 685264,
      // Line 18b — Redetermine the gain or (loss) on line 17 excluding the loss, if any, on line 1
      "form-4797.0.line.18b_redetermined_ordinary_gain_loss": 685264,
      // Line 20 — Gross sales price — Property A: basis 640,000 + Part I row 3 gain
      "form-4797.1.line.20_gross_sales_price_col_a": 658726,
      // Line 21 — Cost or other basis plus expense of sale — Property A
      "form-4797.1.line.21_cost_basis_plus_expense_col_a": 900000,
      // Line 22 — Depreciation (or depletion) allowed or allowable — Property A
      "form-4797.1.line.22_depreciation_allowed_col_a": 260000,
      // Line 23 — Adjusted basis. Subtract line 22 from line 21 — Property A
      "form-4797.1.line.23_adjusted_basis_col_a": 640000,
      // Line 24 — Total gain. Subtract line 23 from line 20 — Property A
      "form-4797.1.line.24_total_gain_col_a": 18726,
      // Line 25a — If section 1245 property: Depreciation allowed or allowable from line 22 — Prop
      "form-4797.1.line.25a_sec_1245_depreciation_col_a": 260000,
      // Line 25b — If section 1245 property: Enter the smaller of line 24 or 25a — Property A
      "form-4797.1.line.25b_sec_1245_smaller_amount_col_a": 18726,
      // Line 30 — Total gains for all properties. Add property columns A through D, line 24
      "form-4797.1.line.30_total_gains_all_properties": 18726,
      // Line 31 — Add property columns A through D, lines 25b, 26g, 27c, 28b, and 29b
      "form-4797.1.line.31_total_recapture_amounts": 18726,
      // Line 32 — Subtract line 31 from line 30: all of the machine's gain is recapture
      "form-4797.1.line.32_gain_less_recapture": 0,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 4 — Other gains or (losses)
      "schedule-1.0.line.4": 685264,
      // Line 5 — Schedule E, line 41
      "schedule-1.0.line.5": 0,
      // Line 10 — Combine lines 1 through 7 and 9
      "schedule-1.0.line.10": 685264,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 248000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 248000,
      // Line 8 — Additional income from Schedule 1, line 10 (the Form 4797 gains)
      "form-1040.line.8": 685264,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 933264,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 933264,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 933264,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 917514,
      // Line 16 — Tax (see instructions): 188,769.75 + (917,514 − 626,350) × 37%
      "form-1040.line.16": 296500,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 296500,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 296500,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 26472,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 322972,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 47100,
      // Line 25c — Federal income tax withheld from other forms (see instructions)
      "form-1040.line.25c": 432,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 47532,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 47532,
      // Line 37 — Amount you owe
      "form-1040.line.37": 275440,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 432,
      // Line 12 — Net investment income tax. Attach Form 8960
      "schedule-2.0.line.12_net_investment_income_tax": 26040,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 26472,
    },
  },
  "form-8959": {
    engineFields: {
      // Line 1 — Medicare wages and tips from Form W-2, box 5
      "form-8959.0.line.1_medicare_wages_tips": 248000,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 248000,
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-8959.0.line.6_excess_medicare_wages": 48000,
      // Line 7 — Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9% (0.009)
      "form-8959.0.line.7_additional_medicare_tax_wages": 432,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 432,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 4028,
      // Line 20 — Enter the amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 248000,
      // Line 21 — Multiply line 20 by 1.45% (0.0145). Regular Medicare tax withholding on Medicare
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 3596,
      // Line 22 — Subtract line 21 from line 19. If zero or less, enter -0-. Additional Medicare T
      "form-8959.0.line.22_additional_medicare_tax_withholding_wages": 432,
      // Line 24 — Total Additional Medicare Tax withholding. Add lines 22 and 23
      "form-8959.0.line.24_total_additional_medicare_tax_withholding": 432,
    },
  },
  "form-8960": {
    engineFields: {
      // Line 5a — Net gain or loss from disposition of property (see instructions)
      "form-8960.0.line.5a": 685264,
      // Line 5d — Combine lines 5a through 5c
      "form-8960.0.line.5d": 685264,
      // Line 8 — Total investment income. Combine lines 1, 2, 3, 4c, 5d, 6, and 7
      "form-8960.0.line.8": 685264,
      // Line 12 — Net investment income. Subtract Part II, line 11, from Part I, line 8. If zero o
      "form-8960.0.line.12": 685264,
      // Line 13 — Modified adjusted gross income (see instructions)
      "form-8960.0.line.13": 933264,
      // Line 14 — Threshold based on filing status (see instructions)
      "form-8960.0.line.14": 200000,
      // Line 15 — Subtract line 14 from line 13. If zero or less, enter -0-
      "form-8960.0.line.15": 733264,
      // Line 16 — Enter the smaller of line 12 or line 15
      "form-8960.0.line.16": 685264,
      // Line 17 — Net investment income tax for individuals. Multiply line 16 by 3.8% (0.038)
      "form-8960.0.line.17": 26040,
    },
  },
};

export function bruanExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
