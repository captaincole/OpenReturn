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
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 248000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 248000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 248000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 248000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 248000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 232250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 51383,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 51383,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 51383,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 432,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 51815,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 47100,
      // Line 25c — Federal income tax withheld from other forms (see instructions)
      "form-1040.line.25c": 432,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 47532,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 47532,
      // Line 37 — Amount you owe
      "form-1040.line.37": 4283,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 432,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 432,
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
