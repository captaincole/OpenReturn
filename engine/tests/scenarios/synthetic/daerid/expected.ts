/*
 * daerid — LOCKED expected values, drafted from the engine's
 * output on 2026-12-10 (scripts/draftExpected.ts).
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
  "form-8949": {
    engineFields: {
      // Row 1 — (d) Proceeds (sales price)
      "form-8949.1.part2.row1_proceeds": 1520000,
      // Row 1 — (e) Cost or other basis
      "form-8949.1.part2.row1_cost_basis": 875000,
      // Row 1 — (g) Amount of adjustment
      "form-8949.1.part2.row1_adjustment_amount": -598400,
      // Row 1 — (h) Gain or (loss)
      "form-8949.1.part2.row1_gain_loss": 46600,
      // Line 2 Totals — (d) Proceeds (sales price)
      "form-8949.1.part2.totals_proceeds": 1520000,
      // Line 2 Totals — (e) Cost or other basis
      "form-8949.1.part2.totals_cost_basis": 875000,
      // Line 2 Totals — (g) Amount of adjustment
      "form-8949.1.part2.totals_adjustment_amount": -598400,
      // Line 2 Totals — (h) Gain or (loss)
      "form-8949.1.part2.totals_gain_loss": 46600,
    },
    /*
     * The home, box F: no Form 1099-B. Code E for the $98,400 of selling expenses
     * not on the Form 1099-S, code H for the $500,000 excluded: (g) is
     * -(98,400 + 500,000) (irs-8949-inst-2025::sec::part-ii::b29, b30, b33, b34).
     */
    renderedText: {
      "form-8949.1.part2.row1_description": "4417 Fremont Ave N, Seattle, WA",
      "form-8949.1.part2.row1_date_acquired": "06/16/2014",
      "form-8949.1.part2.row1_date_sold": "07/18/2025",
      "form-8949.1.part2.row1_adjustment_code": "EH",
    },
    renderedChecked: ["form-8949.1.part2.box_f_long_term_not_on_1099b"],
  },
  "schedule-d": {
    engineFields: {
      // Line 10 — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wi
      "schedule-d.0.line.10_proceeds": 1520000,
      // Line 10 — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.10_cost": 875000,
      // Line 10 — Adjustments to gain or loss from Form(s) 8949, Part II, line 2, column (g) — Tot
      "schedule-d.0.line.10_adjustments": -598400,
      // Line 10 — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box F
      "schedule-d.0.line.10_gain_loss": 46600,
      // Line 15 — Net long-term capital gain or (loss). Combine lines 8a through 14 in column (h)
      "schedule-d.0.line.15_net_long_term_gain_loss": 46600,
      // Line 16 — Combine lines 7 and 15 and enter the result
      "schedule-d.1.line.16_combined_gain_loss": 46600,
    },
    // Lines 15 and 16 are both gains, lines 18 and 19 have nothing: the Qualified Dividends and Capital Gain Tax Worksheet.
    renderedChecked: [
      "schedule-d.1.line.17_both_gains_yes",
      "schedule-d.1.line.20_use_qual_div_worksheet_yes",
    ],
  },
  "form-8959": {
    engineFields: {
      // Line 1 — Medicare wages and tips from Form W-2, box 5
      "form-8959.0.line.1_medicare_wages_tips": 427000,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 427000,
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 250000,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-8959.0.line.6_excess_medicare_wages": 177000,
      // Line 7 — Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9% (0.009)
      "form-8959.0.line.7_additional_medicare_tax_wages": 1593,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 1593,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 6597,
      // Line 20 — Enter the amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 427000,
      // Line 21 — Multiply line 20 by 1.45% (0.0145). Regular Medicare tax withholding on Medicare
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 6192,
      // Line 22 — Subtract line 21 from line 19. If zero or less, enter -0-. Additional Medicare T
      "form-8959.0.line.22_additional_medicare_tax_withholding_wages": 405,
      // Line 24 — Total Additional Medicare Tax withholding. Add lines 22 and 23
      "form-8959.0.line.24_total_additional_medicare_tax_withholding": 405,
    },
  },
  "form-8960": {
    engineFields: {
      // Line 5a — Net gain or loss from disposition of property (see instructions)
      "form-8960.0.line.5a": 46600,
      // Line 5d — Combine lines 5a through 5c
      "form-8960.0.line.5d": 46600,
      // Line 8 — Total investment income. Combine lines 1, 2, 3, 4c, 5d, 6, and 7
      "form-8960.0.line.8": 46600,
      // Line 12 — Net investment income. Subtract Part II, line 11, from Part I, line 8. If zero o
      "form-8960.0.line.12": 46600,
      // Line 13 — Modified adjusted gross income (see instructions)
      "form-8960.0.line.13": 473600,
      // Line 14 — Threshold based on filing status (see instructions)
      "form-8960.0.line.14": 250000,
      // Line 15 — Subtract line 14 from line 13. If zero or less, enter -0-
      "form-8960.0.line.15": 223600,
      // Line 16 — Enter the smaller of line 12 or line 15
      "form-8960.0.line.16": 46600,
      // Line 17 — Net investment income tax for individuals. Multiply line 16 by 3.8% (0.038)
      "form-8960.0.line.17": 1771,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 1593,
      // Line 12 — Net investment income tax. Attach Form 8960
      "schedule-2.0.line.12_net_investment_income_tax": 1771,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 3364,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 427000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 427000,
      // Line 7a — Capital gain or (loss). Attach Schedule D if required
      "form-1040.line.7a": 46600,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 473600,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 473600,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 473600,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 442100,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 87676,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 87676,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 87676,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 3364,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 91040,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 96000,
      // Line 25c — Federal income tax withheld from other forms (see instructions)
      "form-1040.line.25c": 405,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 96405,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 96405,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 5365,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 5365,
    },
  },
};

export function daeridExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
