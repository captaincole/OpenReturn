/*
 * adeleas — LOCKED expected values, drafted from the engine's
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
  "form-8960": {
    engineFields: {
      // Line 1 — Taxable interest (see instructions)
      "form-8960.0.line.1": 14000,
      // Line 2 — Ordinary dividends (see instructions)
      "form-8960.0.line.2": 18000,
      // Line 3 — Annuities (see instructions)
      "form-8960.0.line.3": 9000,
      // Line 5a — Net gain or loss from disposition of property (see instructions)
      "form-8960.0.line.5a": 6000,
      // Line 5d — Combine lines 5a through 5c
      "form-8960.0.line.5d": 6000,
      // Line 7 — Other modifications to investment income (see instructions)
      "form-8960.0.line.7": 1500,
      // Line 8 — Total investment income. Combine lines 1, 2, 3, 4c, 5d, 6, and 7
      "form-8960.0.line.8": 48500,
      // Line 12 — Net investment income. Subtract Part II, line 11, from Part I, line 8. If zero o
      "form-8960.0.line.12": 48500,
      // Line 13 — Modified adjusted gross income (see instructions)
      "form-8960.0.line.13": 310500,
      // Line 14 — Threshold based on filing status (see instructions)
      "form-8960.0.line.14": 250000,
      // Line 15 — Subtract line 14 from line 13. If zero or less, enter -0-
      "form-8960.0.line.15": 60500,
      // Line 16 — Enter the smaller of line 12 or line 15
      "form-8960.0.line.16": 48500,
      // Line 17 — Net investment income tax for individuals. Multiply line 16 by 3.8% (0.038)
      "form-8960.0.line.17": 1843,
    },
    // Both names on the joint return; the section 6013(g) box, applied for the NIIT.
    renderedText: { "form-8960.0.header.taxpayer_name": "Adeleas Mardell & Henrik Mardell" },
    renderedChecked: ["form-8960.0.header.election_6013g"],
    renderedBlank: ["form-8960.0.header.election_6013h", "form-8960.0.header.election_1411_10g"],
  },
  "form-8959": {
    engineFields: {
      // Line 1 — Medicare wages and tips from Form W-2, box 5
      "form-8959.0.line.1_medicare_wages_tips": 262000,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 262000,
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 250000,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-8959.0.line.6_excess_medicare_wages": 12000,
      // Line 7 — Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9% (0.009)
      "form-8959.0.line.7_additional_medicare_tax_wages": 108,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 108,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 4357,
      // Line 20 — Enter the amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 262000,
      // Line 21 — Multiply line 20 by 1.45% (0.0145). Regular Medicare tax withholding on Medicare
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 3799,
      // Line 22 — Subtract line 21 from line 19. If zero or less, enter -0-. Additional Medicare T
      "form-8959.0.line.22_additional_medicare_tax_withholding_wages": 558,
      // Line 24 — Total Additional Medicare Tax withholding. Add lines 22 and 23
      "form-8959.0.line.24_total_additional_medicare_tax_withholding": 558,
    },
  },
  "schedule-b": {
    engineFields: {
      // Line 1 — Amount (row 1)
      "schedule-b.0.line.1_amount_1": 12000,
      // Line 1 — Amount (row 2)
      "schedule-b.0.line.1_amount_2": 2000,
      // Line 2 — Add the amounts on line 1
      "schedule-b.0.line.2_total_interest": 14000,
      // Line 4 — Subtract line 3 from line 2. Enter the result here and on Form 1040 or 1040-SR, l
      "schedule-b.0.line.4_taxable_interest": 14000,
      // Line 5 — Amount (row 1)
      "schedule-b.0.line.5_amount_1": 18000,
      // Line 6 — Add the amounts on line 5. Enter the total here and on Form 1040 or 1040-SR, line
      "schedule-b.0.line.6_total_ordinary_dividends": 18000,
    },
  },
  // Adeleas is 65: the senior deduction phases out to 0 at this MAGI (6% of 159,000 is over $6,000).
  "schedule-1-a": {
    engineFields: {
      // Line 1 — Enter the amount from Form 1040, 1040-SR, or 1040-NR, line 11b
      "schedule-1-a.0.line.1_agi_form_1040": 309000,
      // Line 3 — Add lines 1 and 2e
      "schedule-1-a.0.line.3_modified_agi": 309000,
      // Line 31 — Enter the amount from line 3
      "schedule-1-a.1.line.31_magi_from_line_3": 309000,
      // Line 32 — Enter $75,000 ($150,000 if married filing jointly)
      "schedule-1-a.1.line.32_senior_threshold": 150000,
      // Line 33 — Subtract line 32 from line 31
      "schedule-1-a.1.line.33_magi_over_threshold": 159000,
      // Line 34 — Multiply line 33 by 6% (0.06)
      "schedule-1-a.1.line.34_senior_phaseout": 9540,
      // Line 35 — Subtract line 34 from $6,000. If zero or less, enter -0-
      "schedule-1-a.1.line.35_senior_amount_per_person": 0,
      // Line 36a — born before January 2, 1961: the amount from line 35
      "schedule-1-a.1.line.36a_senior_deduction_you": 0,
      // Line 37 — Add lines 36a and 36b
      "schedule-1-a.1.line.37_enhanced_senior_deduction": 0,
      // Line 38 — Add lines 13, 21, 30, and 37
      "schedule-1-a.1.line.38_total_additional_deductions": 0,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 108,
      // Line 12 — Net investment income tax. Attach Form 8960
      "schedule-2.0.line.12_net_investment_income_tax": 1843,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 1951,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 262000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 262000,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 14000,
      // Line 3a — Qualified dividends
      "form-1040.line.3a": 15000,
      // Line 3b — Ordinary dividends
      "form-1040.line.3b": 18000,
      // Line 5a — Pensions and annuities
      "form-1040.line.5a": 24000,
      // Line 5b — Taxable amount
      "form-1040.line.5b": 9000,
      // Line 7a — Capital gain or (loss). Attach Schedule D if required
      "form-1040.line.7a": 6000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 309000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 309000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 309000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 33100,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 33100,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 275900,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 50020,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 50020,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 50020,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 1951,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 51971,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 52000,
      // Line 25c — Federal income tax withheld from other forms (see instructions)
      "form-1040.line.25c": 558,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 52558,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 52558,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 587,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 587,
    },
    // The section 6013(g) election treats Henrik as a U.S. resident (irs-1040-inst-2025::sec::married-filing-jointly::b03).
    renderedText: { "form-1040.header.nonresident_alien_spouse_name": "Henrik Mardell" },
    renderedChecked: ["form-1040.header.nonresident_alien_spouse_checkbox"],
  },
};

export function adeleasExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
