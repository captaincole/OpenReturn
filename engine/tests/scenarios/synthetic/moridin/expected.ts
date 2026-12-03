/*
 * moridin — LOCKED expected values, drafted from the engine's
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
   * Schedule K (general category), added with the Form 1118 link (2026-11-29).
   * Checked by hand: the excess limitation is line 13 172,518 less taxes of
   * 155,490 (lines 1a + 1b + 2 - 3 + 4), 17,028, so line 4 uses the whole
   * carryover of 4,000, the earliest year first; line 8 is 0.
   */
  "form-1118-schedule-k": {
    engineFields: {
      // Line 1, column (x) — 3rd Preceding Tax Year — Foreign tax carryover from the prior tax yea
      "form-1118-schedule-k.1.line.1_col_x": 2500,
      // Line 1, column (xii) — 1st Preceding Tax Year — Foreign tax carryover from the prior tax y
      "form-1118-schedule-k.1.line.1_col_xii": 1500,
      // Line 1, column (xiv) — Totals (add columns (viii) through (xiii)) — Foreign tax carryover
      "form-1118-schedule-k.1.line.1_col_xiv": 4000,
      // Line 3, column (x) — 3rd Preceding Tax Year — Adjusted foreign tax carryover from prior ta
      "form-1118-schedule-k.1.line.3_col_x": 2500,
      // Line 3, column (xii) — 1st Preceding Tax Year — Adjusted foreign tax carryover from prior
      "form-1118-schedule-k.1.line.3_col_xii": 1500,
      // Line 3, column (xiv) — Totals — Adjusted foreign tax carryover from prior tax year
      "form-1118-schedule-k.1.line.3_col_xiv": 4000,
      // Line 4, column (x) — 3rd Preceding Tax Year — Foreign tax carryover used in current tax ye
      "form-1118-schedule-k.1.line.4_col_x": -2500,
      // Line 4, column (xii) — 1st Preceding Tax Year — Foreign tax carryover used in current tax
      "form-1118-schedule-k.1.line.4_col_xii": -1500,
      // Line 4, column (xiv) — Totals — Foreign tax carryover used in current tax year (negative n
      "form-1118-schedule-k.1.line.4_col_xiv": -4000,
    },
  },
  "form-1118": {
    engineFields: {
      // Row A, column 3(a). Inclusions Under Sections 951(a)(1) and 951A — Exclude Gross-Up
      "form-1118.0.sched_a.a_col_3a": 564334,
      // Row A, column 3(b). Inclusions Under Sections 951(a)(1) and 951A — Gross-Up (section 78)
      "form-1118.0.sched_a.a_col_3b": 78030,
      // Row A, column 4. Dividends
      "form-1118.0.sched_a.a_col_4": 120000,
      // Row A, column 5. Interest
      "form-1118.0.sched_a.a_col_5": 15000,
      // Row C, column 5. Interest
      "form-1118.0.sched_a.c_col_5": 8000,
      // Totals, column 3(a). Inclusions Under Sections 951(a)(1) and 951A — Exclude Gross-Up
      "form-1118.0.sched_a.total_col_3a": 564334,
      // Totals, column 3(b). Inclusions Under Sections 951(a)(1) and 951A — Gross-Up (section 78)
      "form-1118.0.sched_a.total_col_3b": 78030,
      // Totals, column 4. Dividends
      "form-1118.0.sched_a.total_col_4": 120000,
      // Totals, column 5. Interest
      "form-1118.0.sched_a.total_col_5": 23000,
      // Row A, column 6. Gross Rents, Royalties, and License Fees
      "form-1118.0.sched_a.a_col_6": 40000,
      // Row A, column 9. Currency Gain
      "form-1118.0.sched_a.a_col_9": 3000,
      // Row A, column 11. Other (attach schedule)
      "form-1118.0.sched_a.a_col_11": 2500,
      // Row A, column 12. Total (add columns 3(a) through 9 and 11)
      "form-1118.0.sched_a.a_col_12": 822864,
      // Row B, column 7. Sales
      "form-1118.0.sched_a.b_col_7": 650000,
      // Row B, column 8. Gross Income From Performance of Services
      "form-1118.0.sched_a.b_col_8": 90000,
      // Row B, column 11. Other (attach schedule)
      "form-1118.0.sched_a.b_col_11": 7500,
      // Row B, column 12. Total (add columns 3(a) through 9 and 11)
      "form-1118.0.sched_a.b_col_12": 747500,
      // Row C, column 12. Total (add columns 3(a) through 9 and 11)
      "form-1118.0.sched_a.c_col_12": 8000,
      // Totals, column 6. Gross Rents, Royalties, and License Fees
      "form-1118.0.sched_a.total_col_6": 40000,
      // Totals, column 7. Sales
      "form-1118.0.sched_a.total_col_7": 650000,
      // Totals, column 8. Gross Income From Performance of Services
      "form-1118.0.sched_a.total_col_8": 90000,
      // Totals, column 9. Currency Gain
      "form-1118.0.sched_a.total_col_9": 3000,
      // Totals, column 11. Other (attach schedule)
      "form-1118.0.sched_a.total_col_11": 10000,
      // Totals, column 12. Total (add columns 3(a) through 9 and 11)
      "form-1118.0.sched_a.total_col_12": 1578364,
      // Row A, column 13(a). Dividends Received Deduction
      "form-1118.0.sched_a.a_col_13a": 120000,
      // Row A, column 13(d). Rental, Royalty, and Licensing Expenses — Depreciation, Depletion, an
      "form-1118.0.sched_a.a_col_13d": 6000,
      // Row A, column 13(e). Rental, Royalty, and Licensing Expenses — Other Allocable Expenses
      "form-1118.0.sched_a.a_col_13e": 4000,
      // Row B, column 13(b). Deduction Allowed Under Section 250(a)(1)(A) — Foreign Derived Intang
      "form-1118.0.sched_a.b_col_13b": 5000,
      // Row B, column 13(f). Expenses Allocable to Sales Income
      "form-1118.0.sched_a.b_col_13f": 110000,
      // Row B, column 13(g). Expenses Allocable to Gross Income From Performance of Services
      "form-1118.0.sched_a.b_col_13g": 40000,
      // Totals, column 13(a). Dividends Received Deduction
      "form-1118.0.sched_a.total_col_13a": 120000,
      // Totals, column 13(b). Deduction Allowed Under Section 250(a)(1)(A) — Foreign Derived Intan
      "form-1118.0.sched_a.total_col_13b": 5000,
      // Totals, column 13(d). Rental, Royalty, and Licensing Expenses — Depreciation, Depletion, a
      "form-1118.0.sched_a.total_col_13d": 6000,
      // Totals, column 13(e). Rental, Royalty, and Licensing Expenses — Other Allocable Expenses
      "form-1118.0.sched_a.total_col_13e": 4000,
      // Totals, column 13(f). Expenses Allocable to Sales Income
      "form-1118.0.sched_a.total_col_13f": 110000,
      // Totals, column 13(g). Expenses Allocable to Gross Income From Performance of Services
      "form-1118.0.sched_a.total_col_13g": 40000,
      // Row A, column 13(h). Currency Loss
      "form-1118.0.sched_a.a_col_13h": 1000,
      // Row A, column 13(j). Other Allocable Deductions (attach schedule)
      "form-1118.0.sched_a.a_col_13j": 2000,
      // Row A, column 13(k). Total Allocable Deductions (add columns 13(a) through 13(h) and 13(j)
      "form-1118.0.sched_a.a_col_13k": 133000,
      // Row A, column 16. Total Deductions (add columns 13(k) through 15)
      "form-1118.0.sched_a.a_col_16": 133000,
      // Row A, column 17. Total Income or (Loss) Before Adjustments (subtract column 16 from colum
      "form-1118.0.sched_a.a_col_17": 689864,
      // Row B, column 13(j). Other Allocable Deductions (attach schedule)
      "form-1118.0.sched_a.b_col_13j": 3500,
      // Row B, column 13(k). Total Allocable Deductions (add columns 13(a) through 13(h) and 13(j)
      "form-1118.0.sched_a.b_col_13k": 158500,
      // Row B, column 16. Total Deductions (add columns 13(k) through 15)
      "form-1118.0.sched_a.b_col_16": 158500,
      // Row B, column 17. Total Income or (Loss) Before Adjustments (subtract column 16 from colum
      "form-1118.0.sched_a.b_col_17": 589000,
      // Row C, column 13(j). Other Allocable Deductions (attach schedule)
      "form-1118.0.sched_a.c_col_13j": 500,
      // Row C, column 13(k). Total Allocable Deductions (add columns 13(a) through 13(h) and 13(j)
      "form-1118.0.sched_a.c_col_13k": 500,
      // Row C, column 16. Total Deductions (add columns 13(k) through 15)
      "form-1118.0.sched_a.c_col_16": 500,
      // Row C, column 17. Total Income or (Loss) Before Adjustments (subtract column 16 from colum
      "form-1118.0.sched_a.c_col_17": 7500,
      // Totals, column 13(h). Currency Loss
      "form-1118.0.sched_a.total_col_13h": 1000,
      // Totals, column 13(j). Other Allocable Deductions (attach schedule)
      "form-1118.0.sched_a.total_col_13j": 6000,
      // Totals, column 13(k). Total Allocable Deductions (add columns 13(a) through 13(h) and 13(j
      "form-1118.0.sched_a.total_col_13k": 292000,
      // Totals, column 14. Apportioned Share of Deductions
      "form-1118.0.sched_a.total_col_14": 431750,
      // Totals, column 15. Net Operating Loss Deduction
      "form-1118.0.sched_a.total_col_15": 20000,
      // Totals, column 16. Total Deductions (add columns 13(k) through 15)
      "form-1118.0.sched_a.total_col_16": 743750,
      // Totals, column 17. Total Income or (Loss) Before Adjustments (subtract column 16 from colu
      "form-1118.0.sched_a.total_col_17": 834614,
      // Row A, Column 2(a) — Foreign taxes paid or accrued, tax withheld at source on dividends
      "form-1118.1.sched_b_part1.a_col_2a": 18000,
      // Row A, Column 2(b)(1) — Foreign taxes paid or accrued, tax withheld at source on distribut
      "form-1118.1.sched_b_part1.a_col_2b1": 5000,
      // Row A, Column 2(d) — Foreign taxes paid or accrued, tax withheld at source on interest
      "form-1118.1.sched_b_part1.a_col_2d": 1500,
      // Row A, Column 2(e) — Foreign taxes paid or accrued, tax withheld at source on rents, royal
      "form-1118.1.sched_b_part1.a_col_2e": 6000,
      // Row A, Column 2(f) — Foreign taxes paid or accrued, tax withheld at source on other
      "form-1118.1.sched_b_part1.a_col_2f": 500,
      // Row B, Column 2(c) — Foreign taxes paid or accrued, tax withheld at source on branch remit
      "form-1118.1.sched_b_part1.b_col_2c": 2000,
      // Row C, Column 2(b)(1) — Foreign taxes paid or accrued, tax withheld at source on distribut
      "form-1118.1.sched_b_part1.c_col_2b1": 3000,
      // Row C, Column 2(d) — Foreign taxes paid or accrued, tax withheld at source on interest
      "form-1118.1.sched_b_part1.c_col_2d": 800,
      // Totals, Column 2(a) — Foreign taxes paid or accrued, tax withheld at source on dividends
      "form-1118.1.sched_b_part1.total_col_2a": 18000,
      // Totals, Column 2(b)(1) — Foreign taxes paid or accrued, tax withheld at source on distribu
      "form-1118.1.sched_b_part1.total_col_2b1": 8000,
      // Totals, Column 2(c) — Foreign taxes paid or accrued, tax withheld at source on branch remi
      "form-1118.1.sched_b_part1.total_col_2c": 2000,
      // Totals, Column 2(d) — Foreign taxes paid or accrued, tax withheld at source on interest
      "form-1118.1.sched_b_part1.total_col_2d": 2300,
      // Totals, Column 2(e) — Foreign taxes paid or accrued, tax withheld at source on rents, roya
      "form-1118.1.sched_b_part1.total_col_2e": 6000,
      // Totals, Column 2(f) — Foreign taxes paid or accrued, tax withheld at source on other
      "form-1118.1.sched_b_part1.total_col_2f": 500,
      // Row A, Column 2(j) — Total foreign taxes paid or accrued (add columns 2(a) through 2(i))
      "form-1118.1.sched_b_part1.a_col_2j": 31000,
      // Row A, Column 3 — Tax deemed paid
      "form-1118.1.sched_b_part1.a_col_3": 99030,
      // Row B, Column 2(g) — Other foreign taxes paid or accrued on sales
      "form-1118.1.sched_b_part1.b_col_2g": 30000,
      // Row B, Column 2(h) — Other foreign taxes paid or accrued on services income
      "form-1118.1.sched_b_part1.b_col_2h": 12000,
      // Row B, Column 2(i) — Other foreign taxes paid or accrued on other
      "form-1118.1.sched_b_part1.b_col_2i": 1000,
      // Row B, Column 2(j) — Total foreign taxes paid or accrued (add columns 2(a) through 2(i))
      "form-1118.1.sched_b_part1.b_col_2j": 45000,
      // Row C, Column 2(j) — Total foreign taxes paid or accrued (add columns 2(a) through 2(i))
      "form-1118.1.sched_b_part1.c_col_2j": 3800,
      // Row C, Column 3 — Tax deemed paid
      "form-1118.1.sched_b_part1.c_col_3": 8400,
      // Totals, Column 2(g) — Other foreign taxes paid or accrued on sales
      "form-1118.1.sched_b_part1.total_col_2g": 30000,
      // Totals, Column 2(h) — Other foreign taxes paid or accrued on services income
      "form-1118.1.sched_b_part1.total_col_2h": 12000,
      // Totals, Column 2(i) — Other foreign taxes paid or accrued on other
      "form-1118.1.sched_b_part1.total_col_2i": 1000,
      // Totals, Column 2(j) — Total foreign taxes paid or accrued (add columns 2(a) through 2(i))
      "form-1118.1.sched_b_part1.total_col_2j": 79800,
      // Totals, Column 3 — Tax deemed paid
      "form-1118.1.sched_b_part1.total_col_3": 107430,
      // Line 1a — Total foreign taxes paid or accrued (total from Part I, column 2(j))
      "form-1118.1.sched_b_part2.1a_total_foreign_taxes": 79800,
      // Line 1b — Foreign taxes paid or accrued in prior tax years that were suspended due to sect
      "form-1118.1.sched_b_part2.1b_suspended_section_909_taxes": 2500,
      // Line 2 — Total taxes deemed paid (total from Part I, column 3)
      "form-1118.1.sched_b_part2.2_total_taxes_deemed_paid": 107430,
      // Line 3 — Reductions of taxes paid, accrued, or deemed paid (enter total from Schedule G, P
      "form-1118.1.sched_b_part2.3_reductions_of_taxes": 35740,
      // Line 4 — Taxes reclassified under high-tax kickout
      "form-1118.1.sched_b_part2.4_taxes_reclassified_high_tax": 1500,
      // Line 5 — Sum of any carryover of foreign taxes (from Schedule K, line 3, column (xiv), and
      "form-1118.1.sched_b_part2.5_carryover_of_foreign_taxes": 4000,
      // Line 6 — Total foreign taxes (combine lines 1a through 5)
      "form-1118.1.sched_b_part2.6_total_foreign_taxes": 159490,
      // Line 7 — Amount from the applicable column of Schedule J, Part I, line 11 (or the "Totals"
      "form-1118.1.sched_b_part2.7_schedule_j_or_a_income": 834614,
      // Line 8a — Total taxable income from all sources (enter taxable income from the corporation
      "form-1118.1.sched_b_part2.8a_total_taxable_income": 4200000,
      // Line 8b — Adjustments to line 8a
      "form-1118.1.sched_b_part2.8b_adjustments_to_8a": -91850,
      // Line 8c — Subtract line 8b from line 8a
      "form-1118.1.sched_b_part2.8c_line_8a_minus_8b": 4291850,
      // Line 10 — Total U.S. income tax against which credit is allowed (regular tax liability min
      "form-1118.1.sched_b_part2.10_total_us_tax_liability": 882000,
      // Line 11 — Multiply line 9 by line 10
      "form-1118.1.sched_b_part2.11_line_9_times_10": 171518,
      // Line 12 — Increase in limitation (section 960(c))
      "form-1118.1.sched_b_part2.12_increase_in_limitation": 1000,
      // Line 13 — Credit limitation (add lines 11 and 12)
      "form-1118.1.sched_b_part2.13_credit_limitation": 172518,
      // Line 14 — Separate foreign tax credit (enter the smaller of line 6 or line 13)
      "form-1118.1.sched_b_part2.14_separate_foreign_tax_credit": 159490,
      // Line 1 — Credit for taxes on section 951A category income
      "form-1118.2.sched_b_part3.1_credit_951a_category_income": 112928,
      // Line 4 — Credit for taxes on general category income
      "form-1118.2.sched_b_part3.4_credit_general_income": 159490,
      // Line 7 — Total (add lines 1 through 6)
      "form-1118.2.sched_b_part3.7_total_credits": 272418,
      // Line 8 — Enter the smaller of Schedule B, Part II, line 10, or Schedule B, Part III, line
      "form-1118.2.sched_b_part3.8_smaller_of_part2_line10_or_part3_line7": 272418,
      // Line 10 — Total foreign tax credit (subtract line 9 from line 8)
      "form-1118.2.sched_b_part3.10_total_foreign_tax_credit": 272418,
      // Row 1, column 6 — Total Net Income in Subpart F Income Group (in functional currency of fo
      "form-1118.2.sched_c.row_1_col_6": 600000,
      // Row 1, column 7 — Total Eligible Current Year Taxes in Subpart F Income Group (in U.S. dol
      "form-1118.2.sched_c.row_1_col_7": 90000,
      // Row 1, column 8a — Section 951(a)(1) Inclusion Attributable to Subpart F Income Group, Fun
      "form-1118.2.sched_c.row_1_col_8a": 400000,
      // Row 1, column 8b — Section 951(a)(1) Inclusion Attributable to Subpart F Income Group, U.S
      "form-1118.2.sched_c.row_1_col_8b": 451467,
      // Row 1, column 10 — Tax Deemed Paid (multiply column 7 by column 9)
      "form-1118.2.sched_c.row_1_col_10": 60030,
      // Row 2, column 6 — Total Net Income in Subpart F Income Group (in functional currency of fo
      "form-1118.2.sched_c.row_2_col_6": 200000,
      // Row 2, column 7 — Total Eligible Current Year Taxes in Subpart F Income Group (in U.S. dol
      "form-1118.2.sched_c.row_2_col_7": 36000,
      // Row 2, column 8a — Section 951(a)(1) Inclusion Attributable to Subpart F Income Group, Fun
      "form-1118.2.sched_c.row_2_col_8a": 100000,
      // Row 2, column 8b — Section 951(a)(1) Inclusion Attributable to Subpart F Income Group, U.S
      "form-1118.2.sched_c.row_2_col_8b": 112867,
      // Row 2, column 10 — Tax Deemed Paid (multiply column 7 by column 9)
      "form-1118.2.sched_c.row_2_col_10": 18000,
      // Total, column 10 — Tax Deemed Paid (add amounts in column 10)
      "form-1118.2.sched_c.total_col_10": 78030,
      // Row 1, column 7 — Total Amount of PTEP in the PTEP Group Within an Annual PTEP Account
      "form-1118.4.sched_e_part1.row_1_col_7": 200000,
      // Row 1, column 8 — Total Amount of the PTEP Group Taxes With Respect to PTEP Group Within a
      "form-1118.4.sched_e_part1.row_1_col_8": 30000,
      // Row 1, column 9 — Distribution From the PTEP Group Within an Annual PTEP Account
      "form-1118.4.sched_e_part1.row_1_col_9": 100000,
      // Row 1, column 11 — Foreign Income Taxes Properly Attributable to PTEP Under Section 960(b)
      "form-1118.4.sched_e_part1.row_1_col_11": 15000,
      // Row 2, column 7 — Total Amount of PTEP in the PTEP Group Within an Annual PTEP Account
      "form-1118.4.sched_e_part1.row_2_col_7": 150000,
      // Row 2, column 8 — Total Amount of the PTEP Group Taxes With Respect to PTEP Group Within a
      "form-1118.4.sched_e_part1.row_2_col_8": 21000,
      // Row 2, column 9 — Distribution From the PTEP Group Within an Annual PTEP Account
      "form-1118.4.sched_e_part1.row_2_col_9": 60000,
      // Row 2, column 11 — Foreign Income Taxes Properly Attributable to PTEP Under Section 960(b)
      "form-1118.4.sched_e_part1.row_2_col_11": 8400,
      // Row 3, column 7 — Total Amount of PTEP in the PTEP Group Within an Annual PTEP Account
      "form-1118.4.sched_e_part1.row_3_col_7": 80000,
      // Row 3, column 8 — Total Amount of the PTEP Group Taxes With Respect to PTEP Group Within a
      "form-1118.4.sched_e_part1.row_3_col_8": 12000,
      // Row 3, column 9 — Distribution From the PTEP Group Within an Annual PTEP Account
      "form-1118.4.sched_e_part1.row_3_col_9": 40000,
      // Row 3, column 11 — Foreign Income Taxes Properly Attributable to PTEP Under Section 960(b)
      "form-1118.4.sched_e_part1.row_3_col_11": 6000,
      // Row 1, column 12 — Amount Disallowed under Section 965(g) with respect to taxes deemed pai
      "form-1118.4.sched_e_part1.row_1_col_12": 8355,
      // Row 1, column 14 — Section 901 Taxes Paid or Accrued
      "form-1118.4.sched_e_part1.row_1_col_14": 5000,
      // Row 1, column 15 — Amount Disallowed under Section 965(g) with respect to taxes paid or ac
      "form-1118.4.sched_e_part1.row_1_col_15": 2785,
      // Row 2, column 14 — Section 901 Taxes Paid or Accrued
      "form-1118.4.sched_e_part1.row_2_col_14": 3000,
      // Totals, column 12 — Amount Disallowed under Section 965(g) with respect to taxes deemed pa
      "form-1118.4.sched_e_part1.total_col_12": 8355,
      // Totals, column 14 — Section 901 Taxes Paid or Accrued
      "form-1118.4.sched_e_part1.total_col_14": 8000,
      // Totals, column 15 — Amount Disallowed under Section 965(g) with respect to taxes paid or a
      "form-1118.4.sched_e_part1.total_col_15": 2785,
      // Total — Add amounts in each of columns 11 through 16
      "form-1118.4.sched_e_part1.total_cols_11_through_16": 29400,
      // Row 1, column 10 — Total Amount of PTEP in the PTEP Group Within an Annual PTEP Account
      "form-1118.5.sched_e_part2.row_1_col_10": 90000,
      // Row 1, column 12 — PTEP Distributed
      "form-1118.5.sched_e_part2.row_1_col_12": 40000,
      // Row 2, column 10 — Total Amount of PTEP in the PTEP Group Within an Annual PTEP Account
      "form-1118.5.sched_e_part2.row_2_col_10": 100000,
      // Row 2, column 11 — Total Amount of the PTEP Group Taxes With Respect to PTEP Group Within
      "form-1118.5.sched_e_part2.row_2_col_11": 9000,
      // Row 2, column 12 — PTEP Distributed
      "form-1118.5.sched_e_part2.row_2_col_12": 60000,
      // Row 2, column 14 — Foreign Income Taxes Properly Attributable to PTEP Under Section 960(b)
      "form-1118.5.sched_e_part2.row_2_col_14": 5400,
      // Line A — Reduction of taxes under section 901(e)
      "form-1118.6.sched_g_part1.a_reduction_901e": 2000,
      // Line B — Reduction of foreign oil and gas taxes (amount from Schedule I, Part II, line 4)
      "form-1118.6.sched_g_part1.b_foreign_oil_gas_taxes": 1500,
      // Line C — Reduction of taxes due to international boycott provisions (specifically attribut
      "form-1118.6.sched_g_part1.c_boycott_reduction": 700,
      // Line D — Reduction of taxes for section 6038(c) penalty
      "form-1118.6.sched_g_part1.d_section_6038c_penalty": 900,
      // Line E — Taxes suspended under section 909
      "form-1118.6.sched_g_part1.e_section_909_suspended": 1200,
      // Line F — Reduction for disallowed taxes under section 965(g)
      "form-1118.6.sched_g_part1.f_section_965g_disallowed": 11140,
      // Line G — Reduction for disallowed taxes under section 245A
      "form-1118.6.sched_g_part1.g_section_245a_disallowed": 18000,
      // Line I — Other reductions in taxes
      "form-1118.6.sched_g_part1.i_other_reductions": 300,
      // Total — Add lines A through I; enter here and on Schedule B, Part II, line 3
      "form-1118.6.sched_g_part1.total_reductions": 35740,
      // Line 1, column (a)(i) — Gross Intangible Income (Product Line #1): Total
      "form-1118.7.sched_h_part1.1_col_a_i": 2000000,
      // Line 1, column (a)(ii) — Gross Receipts (Product Line #1): Total
      "form-1118.7.sched_h_part1.1_col_a_ii": 10000000,
      // Line 1, column (a)(iii) — R&E Deductions (Product Line #1): Total
      "form-1118.7.sched_h_part1.1_col_a_iii": 400000,
      // Line 1, column (a)(iv) — Gross Intangible Income (Product Line #2): Total
      "form-1118.7.sched_h_part1.1_col_a_iv": 800000,
      // Line 1, column (a)(v) — Gross Receipts (Product Line #2): Total
      "form-1118.7.sched_h_part1.1_col_a_v": 4000000,
      // Line 1, column (a)(vi) — R&E Deductions (Product Line #2): Total
      "form-1118.7.sched_h_part1.1_col_a_vi": 150000,
      // Line 1, column (b) — Total R&E Deductions: Total
      "form-1118.7.sched_h_part1.1_col_b": 550000,
      // Line 2a, column (a)(iii) — R&E Deductions (Product Line #1): U.S. source gross intangible
      "form-1118.7.sched_h_part1.2a_col_a_iii": 200000,
      // Line 2a, column (b) — Total R&E Deductions: U.S. source gross intangible income exclusive
      "form-1118.7.sched_h_part1.2a_col_b": 200000,
      // Line 2b, column (a)(vi) — R&E Deductions (Product Line #2): Foreign source gross intangibl
      "form-1118.7.sched_h_part1.2b_col_a_vi": 75000,
      // Line 3, column (a)(iii) — R&E Deductions (Product Line #1): Remaining R&E deductions to be
      "form-1118.7.sched_h_part1.3_col_a_iii": 200000,
      // Line 3, column (a)(vi) — R&E Deductions (Product Line #2): Remaining R&E deductions to be
      "form-1118.7.sched_h_part1.3_col_a_vi": 75000,
      // Line 4a, column (a)(i) — Gross Intangible Income (Product Line #1): U.S. source: gross int
      "form-1118.7.sched_h_part1.4a_col_a_i": 900000,
      // Line 4a, column (a)(ii) — Gross Receipts (Product Line #1): U.S. source: gross intangible
      "form-1118.7.sched_h_part1.4a_col_a_ii": 5000000,
      // Line 4a, column (a)(iv) — Gross Intangible Income (Product Line #2): U.S. source: gross in
      "form-1118.7.sched_h_part1.4a_col_a_iv": 200000,
      // Line 4a, column (a)(v) — Gross Receipts (Product Line #2): U.S. source: gross intangible i
      "form-1118.7.sched_h_part1.4a_col_a_v": 1000000,
      // Line 4b, column (a)(i) — Gross Intangible Income (Product Line #1): U.S. source: gross int
      "form-1118.7.sched_h_part1.4b_col_a_i": 100000,
      // Line 4b, column (a)(ii) — Gross Receipts (Product Line #1): U.S. source: gross intangible
      "form-1118.7.sched_h_part1.4b_col_a_ii": 1500000,
      // Line 4b, column (a)(iv) — Gross Intangible Income (Product Line #2): U.S. source: gross in
      "form-1118.7.sched_h_part1.4b_col_a_iv": 50000,
      // Line 4b, column (a)(v) — Gross Receipts (Product Line #2): U.S. source: gross intangible i
      "form-1118.7.sched_h_part1.4b_col_a_v": 400000,
      // Line 4c, column (a)(i) — Gross Intangible Income (Product Line #1): U.S. source: gross int
      "form-1118.7.sched_h_part1.4c_col_a_i": 50000,
      // Line 4c, column (a)(ii) — Gross Receipts (Product Line #1): U.S. source: gross intangible
      "form-1118.7.sched_h_part1.4c_col_a_ii": 500000,
      // Line 4c, column (a)(iv) — Gross Intangible Income (Product Line #2): U.S. source: gross in
      "form-1118.7.sched_h_part1.4c_col_a_iv": 30000,
      // Line 4c, column (a)(v) — Gross Receipts (Product Line #2): U.S. source: gross intangible i
      "form-1118.7.sched_h_part1.4c_col_a_v": 100000,
      // Line 4d, column (a)(i) — Gross Intangible Income (Product Line #1): Total line 4
      "form-1118.7.sched_h_part1.4d_col_a_i": 1050000,
      // Line 4d, column (a)(ii) — Gross Receipts (Product Line #1): Total line 4
      "form-1118.7.sched_h_part1.4d_col_a_ii": 7000000,
      // Line 4d, column (a)(iii) — R&E Deductions (Product Line #1): Total line 4
      "form-1118.7.sched_h_part1.4d_col_a_iii": 140000,
      // Line 4d, column (a)(iv) — Gross Intangible Income (Product Line #2): Total line 4
      "form-1118.7.sched_h_part1.4d_col_a_iv": 280000,
      // Line 4d, column (a)(v) — Gross Receipts (Product Line #2): Total line 4
      "form-1118.7.sched_h_part1.4d_col_a_v": 1500000,
      // Line 4d, column (a)(vi) — R&E Deductions (Product Line #2): Total line 4
      "form-1118.7.sched_h_part1.4d_col_a_vi": 28125,
      // Line 4d, column (b) — Total R&E Deductions: Total line 4
      "form-1118.7.sched_h_part1.4d_col_b": 168125,
      // Line 5a, column (a)(i) — Gross Intangible Income (Product Line #1): Foreign source: gross
      "form-1118.7.sched_h_part1.5a_col_a_i": 650000,
      // Line 5a, column (a)(ii) — Gross Receipts (Product Line #1): Foreign source: gross intangib
      "form-1118.7.sched_h_part1.5a_col_a_ii": 2100000,
      // Line 5a, column (a)(iv) — Gross Intangible Income (Product Line #2): Foreign source: gross
      "form-1118.7.sched_h_part1.5a_col_a_iv": 360000,
      // Line 5a, column (a)(v) — Gross Receipts (Product Line #2): Foreign source: gross intangibl
      "form-1118.7.sched_h_part1.5a_col_a_v": 1500000,
      // Line 5b, column (a)(i) — Gross Intangible Income (Product Line #1): Foreign source: gross
      "form-1118.7.sched_h_part1.5b_col_a_i": 240000,
      // Line 5b, column (a)(ii) — Gross Receipts (Product Line #1): Foreign source: gross intangib
      "form-1118.7.sched_h_part1.5b_col_a_ii": 680000,
      // Line 5b, column (a)(iv) — Gross Intangible Income (Product Line #2): Foreign source: gross
      "form-1118.7.sched_h_part1.5b_col_a_iv": 120000,
      // Line 5b, column (a)(v) — Gross Receipts (Product Line #2): Foreign source: gross intangibl
      "form-1118.7.sched_h_part1.5b_col_a_v": 750000,
      // Line 5c, column (a)(i) — Gross Intangible Income (Product Line #1): Foreign source: gross
      "form-1118.7.sched_h_part1.5c_col_a_i": 60000,
      // Line 5c, column (a)(ii) — Gross Receipts (Product Line #1): Foreign source: gross intangib
      "form-1118.7.sched_h_part1.5c_col_a_ii": 220000,
      // Line 5c, column (a)(iv) — Gross Intangible Income (Product Line #2): Foreign source: gross
      "form-1118.7.sched_h_part1.5c_col_a_iv": 30000,
      // Line 5c, column (a)(v) — Gross Receipts (Product Line #2): Foreign source: gross intangibl
      "form-1118.7.sched_h_part1.5c_col_a_v": 250000,
      // Line 5d, column (a)(i) — Gross Intangible Income (Product Line #1): Total line 5
      "form-1118.7.sched_h_part1.5d_col_a_i": 950000,
      // Line 5d, column (a)(ii) — Gross Receipts (Product Line #1): Total line 5
      "form-1118.7.sched_h_part1.5d_col_a_ii": 3000000,
      // Line 5d, column (a)(iii) — R&E Deductions (Product Line #1): Total line 5
      "form-1118.7.sched_h_part1.5d_col_a_iii": 60000,
      // Line 5d, column (a)(iv) — Gross Intangible Income (Product Line #2): Total line 5
      "form-1118.7.sched_h_part1.5d_col_a_iv": 510000,
      // Line 5d, column (a)(v) — Gross Receipts (Product Line #2): Total line 5
      "form-1118.7.sched_h_part1.5d_col_a_v": 2500000,
      // Line 5d, column (a)(vi) — R&E Deductions (Product Line #2): Total line 5
      "form-1118.7.sched_h_part1.5d_col_a_vi": 46875,
      // Line 6a(1), column (a)(i) — Gross Intangible Income (Product Line #1): Gross intangible in
      "form-1118.8.sched_h_part1.6a1_col_a_i": 500000,
      // Line 6a(1), column (a)(ii) — Gross Receipts (Product Line #1): Gross intangible income/Tax
      "form-1118.8.sched_h_part1.6a1_col_a_ii": 1800000,
      // Line 6a(1), column (a)(iv) — Gross Intangible Income (Product Line #2): Gross intangible i
      "form-1118.8.sched_h_part1.6a1_col_a_iv": 300000,
      // Line 6a(1), column (a)(v) — Gross Receipts (Product Line #2): Gross intangible income/Taxp
      "form-1118.8.sched_h_part1.6a1_col_a_v": 1200000,
      // Line 6a(2), column (a)(i) — Gross Intangible Income (Product Line #1): Gross intangible in
      "form-1118.8.sched_h_part1.6a2_col_a_i": 200000,
      // Line 6a(2), column (a)(ii) — Gross Receipts (Product Line #1): Gross intangible income/Con
      "form-1118.8.sched_h_part1.6a2_col_a_ii": 600000,
      // Line 6a(2), column (a)(iv) — Gross Intangible Income (Product Line #2): Gross intangible i
      "form-1118.8.sched_h_part1.6a2_col_a_iv": 100000,
      // Line 6a(2), column (a)(v) — Gross Receipts (Product Line #2): Gross intangible income/Cont
      "form-1118.8.sched_h_part1.6a2_col_a_v": 600000,
      // Line 6a(3), column (a)(i) — Gross Intangible Income (Product Line #1): Gross intangible in
      "form-1118.8.sched_h_part1.6a3_col_a_i": 50000,
      // Line 6a(3), column (a)(ii) — Gross Receipts (Product Line #1): Gross intangible income/Unc
      "form-1118.8.sched_h_part1.6a3_col_a_ii": 200000,
      // Line 6a(3), column (a)(iv) — Gross Intangible Income (Product Line #2): Gross intangible i
      "form-1118.8.sched_h_part1.6a3_col_a_iv": 20000,
      // Line 6a(3), column (a)(v) — Gross Receipts (Product Line #2): Gross intangible income/Unco
      "form-1118.8.sched_h_part1.6a3_col_a_v": 200000,
      // Line 6a(4), column (a)(i) — Gross Intangible Income (Product Line #1): Add lines 6a(1), 6a
      "form-1118.8.sched_h_part1.6a4_col_a_i": 750000,
      // Line 6a(4), column (a)(ii) — Gross Receipts (Product Line #1): Add lines 6a(1), 6a(2), and
      "form-1118.8.sched_h_part1.6a4_col_a_ii": 2600000,
      // Line 6a(4), column (a)(iv) — Gross Intangible Income (Product Line #2): Add lines 6a(1), 6
      "form-1118.8.sched_h_part1.6a4_col_a_iv": 420000,
      // Line 6a(4), column (a)(v) — Gross Receipts (Product Line #2): Add lines 6a(1), 6a(2), and
      "form-1118.8.sched_h_part1.6a4_col_a_v": 2000000,
      // Line 6a(5), column (a)(iii) — R&E Deductions (Product Line #1): Amount of line 3 R&E deduc
      "form-1118.8.sched_h_part1.6a5_col_a_iii": 52000,
      // Line 6a(5), column (a)(vi) — R&E Deductions (Product Line #2): Amount of line 3 R&E deduct
      "form-1118.8.sched_h_part1.6a5_col_a_vi": 37500,
      // Line 6a(6), column (a)(vi) — R&E Deductions (Product Line #2): Amount of line 2b R&E deduc
      "form-1118.8.sched_h_part1.6a6_col_a_vi": 60000,
      // Line 6a(7), column (a)(iii) — R&E Deductions (Product Line #1): Total R&E deductions for t
      "form-1118.8.sched_h_part1.6a7_col_a_iii": 52000,
      // Line 6a(7), column (a)(vi) — R&E Deductions (Product Line #2): Total R&E deductions for th
      "form-1118.8.sched_h_part1.6a7_col_a_vi": 97500,
      // Line 6a(7), column (b) — Total R&E Deductions: Total R&E deductions for this separate cate
      "form-1118.8.sched_h_part1.6a7_col_b": 149500,
      // Line 6b(1), column (a)(i) — Gross Intangible Income (Product Line #1): Gross intangible in
      "form-1118.8.sched_h_part1.6b1_col_a_i": 150000,
      // Line 6b(1), column (a)(ii) — Gross Receipts (Product Line #1): Gross intangible income/Tax
      "form-1118.8.sched_h_part1.6b1_col_a_ii": 300000,
      // Line 6b(1), column (a)(iv) — Gross Intangible Income (Product Line #2): Gross intangible i
      "form-1118.8.sched_h_part1.6b1_col_a_iv": 60000,
      // Line 6b(1), column (a)(v) — Gross Receipts (Product Line #2): Gross intangible income/Taxp
      "form-1118.8.sched_h_part1.6b1_col_a_v": 300000,
      // Line 6b(2), column (a)(i) — Gross Intangible Income (Product Line #1): Gross intangible in
      "form-1118.8.sched_h_part1.6b2_col_a_i": 40000,
      // Line 6b(2), column (a)(ii) — Gross Receipts (Product Line #1): Gross intangible income/Con
      "form-1118.8.sched_h_part1.6b2_col_a_ii": 80000,
      // Line 6b(2), column (a)(iv) — Gross Intangible Income (Product Line #2): Gross intangible i
      "form-1118.8.sched_h_part1.6b2_col_a_iv": 20000,
      // Line 6b(2), column (a)(v) — Gross Receipts (Product Line #2): Gross intangible income/Cont
      "form-1118.8.sched_h_part1.6b2_col_a_v": 150000,
      // Line 6b(3), column (a)(i) — Gross Intangible Income (Product Line #1): Gross intangible in
      "form-1118.8.sched_h_part1.6b3_col_a_i": 10000,
      // Line 6b(3), column (a)(ii) — Gross Receipts (Product Line #1): Gross intangible income/Unc
      "form-1118.8.sched_h_part1.6b3_col_a_ii": 20000,
      // Line 6b(3), column (a)(iv) — Gross Intangible Income (Product Line #2): Gross intangible i
      "form-1118.8.sched_h_part1.6b3_col_a_iv": 10000,
      // Line 6b(3), column (a)(v) — Gross Receipts (Product Line #2): Gross intangible income/Unco
      "form-1118.8.sched_h_part1.6b3_col_a_v": 50000,
      // Line 6b(4), column (a)(i) — Gross Intangible Income (Product Line #1): Add lines 6b(1), 6b
      "form-1118.8.sched_h_part1.6b4_col_a_i": 200000,
      // Line 6b(4), column (a)(ii) — Gross Receipts (Product Line #1): Add lines 6b(1), 6b(2), and
      "form-1118.8.sched_h_part1.6b4_col_a_ii": 400000,
      // Line 6b(4), column (a)(iv) — Gross Intangible Income (Product Line #2): Add lines 6b(1), 6
      "form-1118.8.sched_h_part1.6b4_col_a_iv": 90000,
      // Line 6b(4), column (a)(v) — Gross Receipts (Product Line #2): Add lines 6b(1), 6b(2), and
      "form-1118.8.sched_h_part1.6b4_col_a_v": 500000,
      // Line 6b(5), column (a)(iii) — R&E Deductions (Product Line #1): Amount of line 3 R&E deduc
      "form-1118.8.sched_h_part1.6b5_col_a_iii": 8000,
      // Line 6b(5), column (a)(vi) — R&E Deductions (Product Line #2): Amount of line 3 R&E deduct
      "form-1118.8.sched_h_part1.6b5_col_a_vi": 9375,
      // Line 6b(6), column (a)(vi) — R&E Deductions (Product Line #2): Amount of line 2b R&E deduc
      "form-1118.8.sched_h_part1.6b6_col_a_vi": 15000,
      // Line 6b(7), column (a)(iii) — R&E Deductions (Product Line #1): Total R&E deductions for t
      "form-1118.8.sched_h_part1.6b7_col_a_iii": 8000,
      // Line 6b(7), column (a)(vi) — R&E Deductions (Product Line #2): Total R&E deductions for th
      "form-1118.8.sched_h_part1.6b7_col_a_vi": 24375,
      // Line 6b(7), column (b) — Total R&E Deductions: Total R&E deductions for this separate cate
      "form-1118.8.sched_h_part1.6b7_col_b": 32375,
      // Line 7, column (a)(iii) — R&E Deductions (Product Line #1): Total foreign-source apportion
      "form-1118.9.sched_h_part1.7_col_a_iii": 60000,
      // Line 7, column (a)(vi) — R&E Deductions (Product Line #2): Total foreign-source apportione
      "form-1118.9.sched_h_part1.7_col_a_vi": 121875,
      // Line 1a, column (a)(i) Nonfinancial Corporations average value of assets — Totals
      "form-1118.10.sched_h_part2.1a_col_a_i": 50000000,
      // Line 1a, column (a)(ii) Financial Corporations average value of assets — Totals
      "form-1118.10.sched_h_part2.1a_col_a_ii": 10000000,
      // Line 1a, column (b)(iii) Interest Deductions, Nonfinancial Corporations — Totals
      "form-1118.10.sched_h_part2.1a_col_b_iii": 600000,
      // Line 1a, column (b)(iv) Interest Deductions, Financial Corporations — Totals
      "form-1118.10.sched_h_part2.1a_col_b_iv": 150000,
      // Line 1a, column (c) Stewardship Deductions — Totals
      "form-1118.10.sched_h_part2.1a_col_c": 40000,
      // Line 1a, column (d) Certain Industrial/Investor Damages — Totals
      "form-1118.10.sched_h_part2.1a_col_d": 25000,
      // Line 1a, column (e) Other Deductions — Totals
      "form-1118.10.sched_h_part2.1a_col_e": 60000,
      // Line 1b, column (a)(i) Nonfinancial Corporations average value of assets — Amounts specifi
      "form-1118.10.sched_h_part2.1b_col_a_i": 2000000,
      // Line 1b, column (a)(ii) Financial Corporations average value of assets — Amounts specifica
      "form-1118.10.sched_h_part2.1b_col_a_ii": 500000,
      // Line 1b, column (b)(iii) Interest Deductions, Nonfinancial Corporations — Amounts specific
      "form-1118.10.sched_h_part2.1b_col_b_iii": 30000,
      // Line 1b, column (b)(iv) Interest Deductions, Financial Corporations — Amounts specifically
      "form-1118.10.sched_h_part2.1b_col_b_iv": 10000,
      // Line 1c, column (a)(i) Nonfinancial Corporations average value of assets — Other specific
      "form-1118.10.sched_h_part2.1c_col_a_i": 1000000,
      // Line 1c, column (a)(ii) Financial Corporations average value of assets — Other specific al
      "form-1118.10.sched_h_part2.1c_col_a_ii": 300000,
      // Line 1c, column (b)(iii) Interest Deductions, Nonfinancial Corporations — Other specific a
      "form-1118.10.sched_h_part2.1c_col_b_iii": 15000,
      // Line 1c, column (b)(iv) Interest Deductions, Financial Corporations — Other specific alloc
      "form-1118.10.sched_h_part2.1c_col_b_iv": 6000,
      // Line 1d, column (a)(i) Nonfinancial Corporations average value of assets — Assets excluded
      "form-1118.10.sched_h_part2.1d_col_a_i": 7000000,
      // Line 1d, column (a)(ii) Financial Corporations average value of assets — Assets excluded f
      "form-1118.10.sched_h_part2.1d_col_a_ii": 1200000,
      // Line 2, column (a)(i) Nonfinancial Corporations average value of assets — Total to be appo
      "form-1118.10.sched_h_part2.2_col_a_i": 40000000,
      // Line 2, column (a)(ii) Financial Corporations average value of assets — Total to be apport
      "form-1118.10.sched_h_part2.2_col_a_ii": 8000000,
      // Line 2, column (b)(iii) Interest Deductions, Nonfinancial Corporations — Total to be appor
      "form-1118.10.sched_h_part2.2_col_b_iii": 555000,
      // Line 2, column (b)(iv) Interest Deductions, Financial Corporations — Total to be apportion
      "form-1118.10.sched_h_part2.2_col_b_iv": 134000,
      // Line 2, column (c) Stewardship Deductions — Total to be apportioned (subtract the sum of l
      "form-1118.10.sched_h_part2.2_col_c": 40000,
      // Line 2, column (d) Certain Industrial/Investor Damages — Total to be apportioned (subtract
      "form-1118.10.sched_h_part2.2_col_d": 25000,
      // Line 2, column (e) Other Deductions — Total to be apportioned (subtract the sum of lines 1
      "form-1118.10.sched_h_part2.2_col_e": 60000,
      // Line 3a(1), column (a)(i) Nonfinancial Corporations average value of assets — Section 245A
      "form-1118.10.sched_h_part2.3a1_col_a_i": 4000000,
      // Line 3a(1), column (a)(ii) Financial Corporations average value of assets — Section 245A d
      "form-1118.10.sched_h_part2.3a1_col_a_ii": 800000,
      // Line 3a(1), column (b)(iii) Interest Deductions, Nonfinancial Corporations — Section 245A
      "form-1118.10.sched_h_part2.3a1_col_b_iii": 55500,
      // Line 3a(1), column (b)(iv) Interest Deductions, Financial Corporations — Section 245A divi
      "form-1118.10.sched_h_part2.3a1_col_b_iv": 13400,
      // Line 3a(1), column (c) Stewardship Deductions — Section 245A dividend
      "form-1118.10.sched_h_part2.3a1_col_c": 3000,
      // Line 3a(1), column (d) Certain Industrial/Investor Damages — Section 245A dividend
      "form-1118.10.sched_h_part2.3a1_col_d": 1000,
      // Line 3a(1), column (e) Other Deductions — Section 245A dividend
      "form-1118.10.sched_h_part2.3a1_col_e": 2000,
      // Line 3a(1), column (f) Totals — Section 245A dividend
      "form-1118.10.sched_h_part2.3a1_col_f": 74900,
      // Line 3a(2), column (a)(i) Nonfinancial Corporations average value of assets — Other
      "form-1118.10.sched_h_part2.3a2_col_a_i": 10000000,
      // Line 3a(2), column (a)(ii) Financial Corporations average value of assets — Other
      "form-1118.10.sched_h_part2.3a2_col_a_ii": 2000000,
      // Line 3a(2), column (b)(iii) Interest Deductions, Nonfinancial Corporations — Other
      "form-1118.10.sched_h_part2.3a2_col_b_iii": 138750,
      // Line 3a(2), column (b)(iv) Interest Deductions, Financial Corporations — Other
      "form-1118.10.sched_h_part2.3a2_col_b_iv": 33500,
      // Line 3a(2), column (c) Stewardship Deductions — Other
      "form-1118.10.sched_h_part2.3a2_col_c": 9000,
      // Line 3a(2), column (d) Certain Industrial/Investor Damages — Other
      "form-1118.10.sched_h_part2.3a2_col_d": 5000,
      // Line 3a(2), column (e) Other Deductions — Other
      "form-1118.10.sched_h_part2.3a2_col_e": 12000,
      // Line 3a(2), column (f) Totals — Other
      "form-1118.10.sched_h_part2.3a2_col_f": 198250,
      // Line 3a(3), column (a)(i) Nonfinancial Corporations average value of assets — Total line a
      "form-1118.10.sched_h_part2.3a3_col_a_i": 14000000,
      // Line 3a(3), column (a)(ii) Financial Corporations average value of assets — Total line a
      "form-1118.10.sched_h_part2.3a3_col_a_ii": 2800000,
      // Line 3a(3), column (b)(iii) Interest Deductions, Nonfinancial Corporations — Total line a
      "form-1118.10.sched_h_part2.3a3_col_b_iii": 194250,
      // Line 3a(3), column (b)(iv) Interest Deductions, Financial Corporations — Total line a
      "form-1118.10.sched_h_part2.3a3_col_b_iv": 46900,
      // Line 3a(3), column (c) Stewardship Deductions — Total line a
      "form-1118.10.sched_h_part2.3a3_col_c": 12000,
      // Line 3a(3), column (d) Certain Industrial/Investor Damages — Total line a
      "form-1118.10.sched_h_part2.3a3_col_d": 6000,
      // Line 3a(3), column (e) Other Deductions — Total line a
      "form-1118.10.sched_h_part2.3a3_col_e": 14000,
      // Line 3a(3), column (f) Totals — Total line a
      "form-1118.10.sched_h_part2.3a3_col_f": 273150,
      // Line 3b(2), column (a)(i) Nonfinancial Corporations average value of assets — Other
      "form-1118.10.sched_h_part2.3b2_col_a_i": 6000000,
      // Line 3b(2), column (a)(ii) Financial Corporations average value of assets — Other
      "form-1118.10.sched_h_part2.3b2_col_a_ii": 1200000,
      // Line 3b(2), column (b)(iii) Interest Deductions, Nonfinancial Corporations — Other
      "form-1118.10.sched_h_part2.3b2_col_b_iii": 83250,
      // Line 3b(2), column (b)(iv) Interest Deductions, Financial Corporations — Other
      "form-1118.10.sched_h_part2.3b2_col_b_iv": 20100,
      // Line 3b(2), column (c) Stewardship Deductions — Other
      "form-1118.10.sched_h_part2.3b2_col_c": 6000,
      // Line 3b(2), column (d) Certain Industrial/Investor Damages — Other
      "form-1118.10.sched_h_part2.3b2_col_d": 4000,
      // Line 3b(2), column (e) Other Deductions — Other
      "form-1118.10.sched_h_part2.3b2_col_e": 8000,
      // Line 3b(2), column (f) Totals — Other
      "form-1118.10.sched_h_part2.3b2_col_f": 121350,
      // Line 3b(3), column (a)(i) Nonfinancial Corporations average value of assets — Total line b
      "form-1118.10.sched_h_part2.3b3_col_a_i": 6000000,
      // Line 3b(3), column (a)(ii) Financial Corporations average value of assets — Total line b
      "form-1118.10.sched_h_part2.3b3_col_a_ii": 1200000,
      // Line 3b(3), column (b)(iii) Interest Deductions, Nonfinancial Corporations — Total line b
      "form-1118.10.sched_h_part2.3b3_col_b_iii": 83250,
      // Line 3b(3), column (b)(iv) Interest Deductions, Financial Corporations — Total line b
      "form-1118.10.sched_h_part2.3b3_col_b_iv": 20100,
      // Line 3b(3), column (c) Stewardship Deductions — Total line b
      "form-1118.10.sched_h_part2.3b3_col_c": 6000,
      // Line 3b(3), column (d) Certain Industrial/Investor Damages — Total line b
      "form-1118.10.sched_h_part2.3b3_col_d": 4000,
      // Line 3b(3), column (e) Other Deductions — Total line b
      "form-1118.10.sched_h_part2.3b3_col_e": 8000,
      // Line 3b(3), column (f) Totals — Total line b
      "form-1118.10.sched_h_part2.3b3_col_f": 121350,
      // Line 3f(1), column (a)(i) Nonfinancial Corporations average value of assets — U.S. source,
      "form-1118.10.sched_h_part2.3f1_col_a_i": 2000000,
      // Line 3f(1), column (a)(ii) Financial Corporations average value of assets — U.S. source, S
      "form-1118.10.sched_h_part2.3f1_col_a_ii": 400000,
      // Line 3f(1), column (b)(iii) Interest Deductions, Nonfinancial Corporations — U.S. source,
      "form-1118.10.sched_h_part2.3f1_col_b_iii": 27750,
      // Line 3f(1), column (b)(iv) Interest Deductions, Financial Corporations — U.S. source, Sect
      "form-1118.10.sched_h_part2.3f1_col_b_iv": 6700,
      // Line 3f(1), column (c) Stewardship Deductions — U.S. source, Section 245A dividend
      "form-1118.10.sched_h_part2.3f1_col_c": 2000,
      // Line 3f(1), column (d) Certain Industrial/Investor Damages — U.S. source, Section 245A div
      "form-1118.10.sched_h_part2.3f1_col_d": 1000,
      // Line 3f(1), column (e) Other Deductions — U.S. source, Section 245A dividend
      "form-1118.10.sched_h_part2.3f1_col_e": 3000,
      // Line 3f(1), column (f) Totals — U.S. source, Section 245A dividend
      "form-1118.10.sched_h_part2.3f1_col_f": 40450,
      // Line 3f(2), column (a)(i) Nonfinancial Corporations average value of assets — U.S. source,
      "form-1118.10.sched_h_part2.3f2_col_a_i": 18000000,
      // Line 3f(2), column (a)(ii) Financial Corporations average value of assets — U.S. source, O
      "form-1118.10.sched_h_part2.3f2_col_a_ii": 3600000,
      // Line 3f(2), column (b)(iii) Interest Deductions, Nonfinancial Corporations — U.S. source,
      "form-1118.10.sched_h_part2.3f2_col_b_iii": 249750,
      // Line 3f(2), column (b)(iv) Interest Deductions, Financial Corporations — U.S. source, Othe
      "form-1118.10.sched_h_part2.3f2_col_b_iv": 60300,
      // Line 3f(2), column (c) Stewardship Deductions — U.S. source, Other
      "form-1118.10.sched_h_part2.3f2_col_c": 20000,
      // Line 3f(2), column (d) Certain Industrial/Investor Damages — U.S. source, Other
      "form-1118.10.sched_h_part2.3f2_col_d": 14000,
      // Line 3f(2), column (e) Other Deductions — U.S. source, Other
      "form-1118.10.sched_h_part2.3f2_col_e": 35000,
      // Line 3f(2), column (f) Totals — U.S. source, Other
      "form-1118.10.sched_h_part2.3f2_col_f": 379050,
      // Line 3f(3), column (a)(i) Nonfinancial Corporations average value of assets — U.S. source,
      "form-1118.10.sched_h_part2.3f3_col_a_i": 20000000,
      // Line 3f(3), column (a)(ii) Financial Corporations average value of assets — U.S. source, T
      "form-1118.10.sched_h_part2.3f3_col_a_ii": 4000000,
      // Line 3f(3), column (b)(iii) Interest Deductions, Nonfinancial Corporations — U.S. source,
      "form-1118.10.sched_h_part2.3f3_col_b_iii": 277500,
      // Line 3f(3), column (b)(iv) Interest Deductions, Financial Corporations — U.S. source, Tota
      "form-1118.10.sched_h_part2.3f3_col_b_iv": 67000,
      // Line 3f(3), column (c) Stewardship Deductions — U.S. source, Total line f
      "form-1118.10.sched_h_part2.3f3_col_c": 22000,
      // Line 3f(3), column (d) Certain Industrial/Investor Damages — U.S. source, Total line f
      "form-1118.10.sched_h_part2.3f3_col_d": 15000,
      // Line 3f(3), column (e) Other Deductions — U.S. source, Total line f
      "form-1118.10.sched_h_part2.3f3_col_e": 38000,
      // Line 3f(3), column (f) Totals — U.S. source, Total line f
      "form-1118.10.sched_h_part2.3f3_col_f": 419500,
      // Line 4 — Expenses Allocated and Apportioned to Section 245A Dividends (sum of column (f) o
      "form-1118.10.sched_h_part2.4_expenses_245a_dividends": 115350,
      // Line 1, column (a) — Total to be apportioned: Officers' Compensation Expense
      "form-1118.11.sched_h_part3.1_col_a": 300000,
      // Line 1, column (b) — Total to be apportioned: Amortization Deductions
      "form-1118.11.sched_h_part3.1_col_b": 80000,
      // Line 1, column (c) — Total to be apportioned: Depletion Deductions
      "form-1118.11.sched_h_part3.1_col_c": 20000,
      // Line 1, column (d) — Total to be apportioned: Product Liability Damages
      "form-1118.11.sched_h_part3.1_col_d": 50000,
      // Line 1, column (e) — Total to be apportioned: Other Deductions
      "form-1118.11.sched_h_part3.1_col_e": 100000,
      // Line 2a(1), column (a) — Section 245A dividend: Officers' Compensation Expense
      "form-1118.11.sched_h_part3.2a1_col_a": 10000,
      // Line 2a(1), column (b) — Section 245A dividend: Amortization Deductions
      "form-1118.11.sched_h_part3.2a1_col_b": 2000,
      // Line 2a(1), column (c) — Section 245A dividend: Depletion Deductions
      "form-1118.11.sched_h_part3.2a1_col_c": 1000,
      // Line 2a(1), column (d) — Section 245A dividend: Product Liability Damages
      "form-1118.11.sched_h_part3.2a1_col_d": 1500,
      // Line 2a(1), column (e) — Section 245A dividend: Other Deductions
      "form-1118.11.sched_h_part3.2a1_col_e": 3000,
      // Line 2a(1), column (f) — Section 245A dividend: Total Deductions Allocated and Apportioned
      "form-1118.11.sched_h_part3.2a1_col_f": 17500,
      // Line 2a(2), column (a) — Other: Officers' Compensation Expense
      "form-1118.11.sched_h_part3.2a2_col_a": 45000,
      // Line 2a(2), column (b) — Other: Amortization Deductions
      "form-1118.11.sched_h_part3.2a2_col_b": 12000,
      // Line 2a(2), column (c) — Other: Depletion Deductions
      "form-1118.11.sched_h_part3.2a2_col_c": 4000,
      // Line 2a(2), column (d) — Other: Product Liability Damages
      "form-1118.11.sched_h_part3.2a2_col_d": 8000,
      // Line 2a(2), column (e) — Other: Other Deductions
      "form-1118.11.sched_h_part3.2a2_col_e": 15000,
      // Line 2a(2), column (g) — Other: Totals
      "form-1118.11.sched_h_part3.2a2_col_g": 84000,
      // Line 2a(3), column (a) — Total line a: Officers' Compensation Expense
      "form-1118.11.sched_h_part3.2a3_col_a": 55000,
      // Line 2a(3), column (b) — Total line a: Amortization Deductions
      "form-1118.11.sched_h_part3.2a3_col_b": 14000,
      // Line 2a(3), column (c) — Total line a: Depletion Deductions
      "form-1118.11.sched_h_part3.2a3_col_c": 5000,
      // Line 2a(3), column (d) — Total line a: Product Liability Damages
      "form-1118.11.sched_h_part3.2a3_col_d": 9500,
      // Line 2a(3), column (e) — Total line a: Other Deductions
      "form-1118.11.sched_h_part3.2a3_col_e": 18000,
      // Line 2b(2), column (a) — Other: Officers' Compensation Expense
      "form-1118.11.sched_h_part3.2b2_col_a": 30000,
      // Line 2b(2), column (b) — Other: Amortization Deductions
      "form-1118.11.sched_h_part3.2b2_col_b": 8000,
      // Line 2b(2), column (c) — Other: Depletion Deductions
      "form-1118.11.sched_h_part3.2b2_col_c": 2000,
      // Line 2b(2), column (d) — Other: Product Liability Damages
      "form-1118.11.sched_h_part3.2b2_col_d": 5000,
      // Line 2b(2), column (e) — Other: Other Deductions
      "form-1118.11.sched_h_part3.2b2_col_e": 10000,
      // Line 2b(2), column (g) — Other: Totals
      "form-1118.11.sched_h_part3.2b2_col_g": 55000,
      // Line 2b(3), column (a) — Total line b: Officers' Compensation Expense
      "form-1118.11.sched_h_part3.2b3_col_a": 30000,
      // Line 2b(3), column (b) — Total line b: Amortization Deductions
      "form-1118.11.sched_h_part3.2b3_col_b": 8000,
      // Line 2b(3), column (c) — Total line b: Depletion Deductions
      "form-1118.11.sched_h_part3.2b3_col_c": 2000,
      // Line 2b(3), column (d) — Total line b: Product Liability Damages
      "form-1118.11.sched_h_part3.2b3_col_d": 5000,
      // Line 2b(3), column (e) — Total line b: Other Deductions
      "form-1118.11.sched_h_part3.2b3_col_e": 10000,
      // Line 2f(1), column (a) — U.S. source, Section 245A dividend: Officers' Compensation Expens
      "form-1118.11.sched_h_part3.2f1_col_a": 5000,
      // Line 2f(1), column (b) — U.S. source, Section 245A dividend: Amortization Deductions
      "form-1118.11.sched_h_part3.2f1_col_b": 1000,
      // Line 2f(1), column (c) — U.S. source, Section 245A dividend: Depletion Deductions
      "form-1118.11.sched_h_part3.2f1_col_c": 500,
      // Line 2f(1), column (d) — U.S. source, Section 245A dividend: Product Liability Damages
      "form-1118.11.sched_h_part3.2f1_col_d": 500,
      // Line 2f(1), column (e) — U.S. source, Section 245A dividend: Other Deductions
      "form-1118.11.sched_h_part3.2f1_col_e": 2000,
      // Line 2f(1), column (f) — U.S. source, Section 245A dividend: Total Deductions Allocated an
      "form-1118.11.sched_h_part3.2f1_col_f": 9000,
      // Line 2f(2), column (a) — U.S. source, Other: Officers' Compensation Expense
      "form-1118.11.sched_h_part3.2f2_col_a": 210000,
      // Line 2f(2), column (b) — U.S. source, Other: Amortization Deductions
      "form-1118.11.sched_h_part3.2f2_col_b": 57000,
      // Line 2f(2), column (c) — U.S. source, Other: Depletion Deductions
      "form-1118.11.sched_h_part3.2f2_col_c": 12500,
      // Line 2f(2), column (d) — U.S. source, Other: Product Liability Damages
      "form-1118.11.sched_h_part3.2f2_col_d": 35000,
      // Line 2f(2), column (e) — U.S. source, Other: Other Deductions
      "form-1118.11.sched_h_part3.2f2_col_e": 70000,
      // Line 2f(3), column (a) — U.S. source, Total line f: Officers' Compensation Expense
      "form-1118.11.sched_h_part3.2f3_col_a": 215000,
      // Line 2f(3), column (b) — U.S. source, Total line f: Amortization Deductions
      "form-1118.11.sched_h_part3.2f3_col_b": 58000,
      // Line 2f(3), column (c) — U.S. source, Total line f: Depletion Deductions
      "form-1118.11.sched_h_part3.2f3_col_c": 13000,
      // Line 2f(3), column (d) — U.S. source, Total line f: Product Liability Damages
      "form-1118.11.sched_h_part3.2f3_col_d": 35500,
      // Line 2f(3), column (e) — U.S. source, Total line f: Other Deductions
      "form-1118.11.sched_h_part3.2f3_col_e": 72000,
      // Line 3, column (f) — Expenses allocated and apportioned to section 245A dividends (enter a
      "form-1118.11.sched_h_part3.3_col_f": 26500,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 185000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 185000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 185000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 185000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 185000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 169250,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 32000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 32000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 32000,
      // Line 16 — Tax (the tax on line 15, plus the section 962 tax: box 3, "962")
      "form-1040.line.16": 33467,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 33467,
      // Line 22 — Subtract line 21 from line 18
      "form-1040.line.22": 33467,
      // Line 24 — Add lines 22 and 23. This is your total tax
      "form-1040.line.24": 33467,
      // Line 37 — Subtract line 33 from line 24. Amount you owe
      "form-1040.line.37": 1467,
    },
    // A section 962 election (Form 1118 files): line 16 adds its tax with box 3 and "962" (federal/section962Tax.ts).
    renderedText: { "form-1040.line.16_other_form_number": "962 0" },
    renderedChecked: ["form-1040.line.16_from_other_form"],
    renderedBlank: ["form-1040.line.34", "form-1040.line.35a"],
  },
};

export function moridinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
