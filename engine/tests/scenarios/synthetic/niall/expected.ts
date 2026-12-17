/*
 * niall — LOCKED expected values, drafted from the engine's
 * output on 2026-11-28 (scripts/draftExpected.ts).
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
  "form-7220": {
    engineFields: {
      // Part II row 1 — (d) laborers and mechanics, (e) hours, (f) wages, (g) fringe benefits, (h) (f) + (g)
      "form-7220.1.part2.row1_col_d": 4,
      "form-7220.1.part2.row1_col_e": 1600,
      "form-7220.1.part2.row1_col_f": 72000,
      "form-7220.1.part2.row1_col_g": 16000,
      "form-7220.1.part2.row1_col_h": 88000,
      // Part II line 20 — the totals of the one row
      "form-7220.1.part2.line20_col_d": 4,
      "form-7220.1.part2.line20_col_e": 1600,
      "form-7220.1.part2.line20_col_f": 72000,
      "form-7220.1.part2.line20_col_g": 16000,
      "form-7220.1.part2.line20_col_h": 88000,
      // Part III row 1 — (d) apprentices, (e) hours, (f) wages, (g) fringe benefits
      "form-7220.2.part3.row1_col_d": 1,
      "form-7220.2.part3.row1_col_e": 260,
      "form-7220.2.part3.row1_col_f": 7800,
      "form-7220.2.part3.row1_col_g": 1560,
      // Part III line 18 — the totals of the one row
      "form-7220.2.part3.line18_col_d": 1,
      "form-7220.2.part3.line18_col_e": 260,
      "form-7220.2.part3.line18_col_f": 7800,
      "form-7220.2.part3.line18_col_g": 1560,
    },
  },
  "form-7205": {
    engineFields: {
      // Line 1 row A — (f) Potential amount per square foot
      "form-7205.0.line.1_row_a_amount_per_sq_ft_col_f": 4.82,
      // Line 1 row A — (g) Building square footage
      "form-7205.0.line.1_row_a_square_footage_col_g": 12000,
      // Line 1 row A — (h) Potential section 179D deduction amount (multiply column 1(f) by column
      "form-7205.0.line.1_row_a_potential_deduction_col_h": 57840,
      // Line 1 row B — (f) Potential amount per square foot
      "form-7205.0.line.1_row_b_amount_per_sq_ft_col_f": 0.68,
      // Line 1 row B — (g) Building square footage
      "form-7205.0.line.1_row_b_square_footage_col_g": 20000,
      // Line 1 row B — (h) Potential section 179D deduction amount (multiply column 1(f) by column
      "form-7205.0.line.1_row_b_potential_deduction_col_h": 13600,
      // Line 1 row C — (f) Potential amount per square foot
      "form-7205.0.line.1_row_c_amount_per_sq_ft_col_f": 0.74,
      // Line 1 row C — (g) Building square footage
      "form-7205.0.line.1_row_c_square_footage_col_g": 5000,
      // Line 1 row C — (h) Potential section 179D deduction amount (multiply column 1(f) by column
      "form-7205.0.line.1_row_c_potential_deduction_col_h": 3700,
      // Line 2 row A — (b) Subtract column 2(a) from the maximum amount allowed
      "form-7205.0.line.2_row_a_max_less_prior_col_b": 5.81,
      // Line 2 row A — (d) If column 2(c) is checked, enter amount from column 1(h), skip column 2
      "form-7205.0.line.2_row_a_amount_from_1h_col_d": 57840,
      // Line 2 row B — (a) Total per square foot amount claimed in prior years
      "form-7205.0.line.2_row_b_prior_years_claimed_col_a": 0.6,
      // Line 2 row B — (b) Subtract column 2(a) from the maximum amount allowed
      "form-7205.0.line.2_row_b_max_less_prior_col_b": 0.56,
      // Line 2 row B — (f) If column 2(e) is checked, multiply column 2(b) by column 1(g)
      "form-7205.0.line.2_row_b_2b_times_1g_col_f": 11200,
      // Line 2 row C — (b) Subtract column 2(a) from the maximum amount allowed
      "form-7205.0.line.2_row_c_max_less_prior_col_b": 1.16,
      // Line 2 row C — (d) If column 2(c) is checked, enter amount from column 1(h), skip column 2
      "form-7205.0.line.2_row_c_amount_from_1h_col_d": 3700,
      // Line 2 row A — (g) Cost of EEP placed in service during the tax year
      "form-7205.0.line.2_row_a_eep_cost_col_g": 180000,
      // Line 2 row A — (h) Enter the greater of column 2(d) or column 2(f)
      "form-7205.0.line.2_row_a_greater_of_d_or_f_col_h": 57840,
      // Line 2 row A — (i) Enter the lesser of column 2(g) or column 2(h)
      "form-7205.0.line.2_row_a_lesser_of_g_or_h_col_i": 57840,
      // Line 2 row A — (k) Section 179D deduction for the building (designers, enter the lesser of
      "form-7205.0.line.2_row_a_section_179d_deduction_col_k": 57840,
      // Line 2 row B — (g) Cost of EEP placed in service during the tax year
      "form-7205.0.line.2_row_b_eep_cost_col_g": 9000,
      // Line 2 row B — (h) Enter the greater of column 2(d) or column 2(f)
      "form-7205.0.line.2_row_b_greater_of_d_or_f_col_h": 5600,
      // Line 2 row B — (i) Enter the lesser of column 2(g) or column 2(h)
      "form-7205.0.line.2_row_b_lesser_of_g_or_h_col_i": 5600,
      // Line 2 row B — (k) Section 179D deduction for the building (designers, enter the lesser of
      "form-7205.0.line.2_row_b_section_179d_deduction_col_k": 5600,
      // Line 2 row C — (g) Cost of EEP placed in service during the tax year
      "form-7205.0.line.2_row_c_eep_cost_col_g": 2500,
      // Line 2 row C — (h) Enter the greater of column 2(d) or column 2(f)
      "form-7205.0.line.2_row_c_greater_of_d_or_f_col_h": 3700,
      // Line 2 row C — (i) Enter the lesser of column 2(g) or column 2(h)
      "form-7205.0.line.2_row_c_lesser_of_g_or_h_col_i": 2500,
      // Line 2 row C — (k) Section 179D deduction for the building (designers, enter the lesser of
      "form-7205.0.line.2_row_c_section_179d_deduction_col_k": 2500,
      // Line 3 — Total section 179D deduction. Add amounts from column 2(k)
      "form-7205.0.line.3_total_section_179d_deduction": 65940,
    },
  },
  "form-4562": {
    engineFields: {
      // Line 17 — MACRS deductions for assets placed in service in tax years beginning before 2025
      "form-4562.0.line.17_macrs_prior_years": 14500,
      // Line 19j (Nonresidential real property, row 1) — (c) Basis for depreciation (business/inve
      "form-4562.0.line.19j_row1_basis": 122160,
      // Line 19j (Nonresidential real property, row 1) — (g) Depreciation deduction
      "form-4562.0.line.19j_row1_deduction": 1958,
      // Line 22 — Total. Add amounts from line 12, lines 14 through 17, lines 19 and 20 in column
      "form-4562.1.line.22_total": 16458,
    },
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 520000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 520000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 520000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 520000,
      // Line 21 — Repairs and maintenance
      "schedule-c.0.line.21": 8000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 60000,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 12000,
      // Line 13 — Depreciation and section 179 expense deduction (not included in Part III)
      "schedule-c.0.line.13": 16458,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 9000,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 18000,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 210000,
      // Line 27a — Energy efficient commercial bldgs deduction (attach Form 7205)
      "schedule-c.0.line.27a": 60340,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 393798,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 126202,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 126202,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 2 — Fair Rental Days (Property A)
      "schedule-e.0.line.2_fair_rental_days_a": 365,
      // Line 3 — Rents received (Property A)
      "schedule-e.0.line.3_rents_received_a": 48000,
      // Line 9 — Insurance (Property A)
      "schedule-e.0.line.9_insurance_a": 2400,
      // Line 16 — Taxes (Property A)
      "schedule-e.0.line.16_taxes_a": 6000,
      // Line 18 — Depreciation expense or depletion (Property A)
      "schedule-e.0.line.18_depreciation_or_depletion_a": 7233,
      // Line 19 — Other (list) (Property A)
      "schedule-e.0.line.19_other_a": 5600,
      // Line 20 — Total expenses. Add lines 5 through 19 (Property A)
      "schedule-e.0.line.20_total_expenses_a": 21233,
      // Line 21 — Subtract line 20 from line 3 (rents) and/or 4 (royalties) (Property A)
      "schedule-e.0.line.21_income_or_loss_a": 26767,
      // Line 23a — Total of all amounts reported on line 3 for all rental properties
      "schedule-e.0.line.23a_total_rents": 48000,
      // Line 23d — Total of all amounts reported on line 18 for all properties
      "schedule-e.0.line.23d_total_depreciation": 7233,
      // Line 23e — Total of all amounts reported on line 20 for all properties
      "schedule-e.0.line.23e_total_expenses": 21233,
      // Line 24 — Income. Add positive amounts shown on line 21. Do not include any losses
      "schedule-e.0.line.24_income": 26767,
      // Line 26 — Total rental real estate and royalty income or (loss). Combine lines 24 and 25
      "schedule-e.0.line.26_total_income_or_loss": 26767,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 26767,
    },
  },
  "form-8582": {
    engineFields: {
      // Line 1a — Rental real estate activities with active participation: activities with net inc
      "form-8582.0.line.1a_rental_net_income": 26767,
      // Line 1d — Combine lines 1a, 1b, and 1c
      "form-8582.0.line.1d_rental_combined": 26767,
      // Line 3 — Combine lines 1d and 2d and subtract any prior year unallowed CRD
      "form-8582.0.line.3_combined": 26767,
      // Part IV Row 1 — (a) Current year net income (line 1a)
      "form-8582.0.part4.row_1_col_a_net_income": 26767,
      // Part IV Row 1 — (d) Overall gain
      "form-8582.0.part4.row_1_col_d_gain": 26767,
      // Part IV Total — (a) Current year net income (line 1a)
      "form-8582.0.part4.total_col_a_net_income": 26767,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 126202,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 126202,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 116548,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 116548,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 116548,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 14452,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 3380,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 17832,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 8916,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 117286,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 117286,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 117286,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 23457,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 23457,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 128303,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 128303,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 25661,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 23457,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 126202,
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 26767,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 152969,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 8916,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 8916,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 17832,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 17832,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 152969,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 152969,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 8916,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 144053,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 144053,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 23457,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 39207,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 104846,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 18010,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 18010,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 18010,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 17832,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 35842,
      // Line 26 — 2025 estimated tax payments and amount applied from 2024 return
      "form-1040.line.26": 24000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 24000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 11842,
    },
  },
};

export function niallExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
