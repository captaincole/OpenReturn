/*
 * aeron — LOCKED expected values, drafted from the engine's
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
  "form-8606": {
    engineFields: {
      // Line 1 — Enter your nondeductible contributions to traditional IRAs for 2025, including th
      "form-8606.0.line.1_nondeductible_traditional_contributions": 8000,
      // Line 2 — Enter your total basis in traditional IRAs
      "form-8606.0.line.2_total_traditional_basis": 18000,
      // Line 3 — Add lines 1 and 2
      "form-8606.0.line.3_total_contributions_and_basis": 26000,
      // Line 4 — Enter those contributions included on line 1 that were made from January 1, 2026,
      "form-8606.0.line.4_contributions_made_in_2026": 3000,
      // Line 5 — Subtract line 4 from line 3
      "form-8606.0.line.5_basis_less_2026_contributions": 23000,
      // Line 6 — Enter the value of all your traditional IRAs as of December 31, 2025, plus any ou
      "form-8606.0.line.6_traditional_ira_year_end_value": 150000,
      // Line 7 — Enter your distributions from traditional IRAs in 2025
      "form-8606.0.line.7_traditional_ira_distributions": 17000,
      // Line 8 — Enter the net amount you converted from traditional IRAs to Roth IRAs in 2025
      "form-8606.0.line.8_net_roth_conversion_amount": 20000,
      // Line 9 — Add lines 6, 7, and 8
      "form-8606.0.line.9_total_value_distributions_conversions": 187000,
      // Line 11 — Multiply line 8 by line 10. This is the nontaxable portion of the amount you con
      "form-8606.0.line.11_nontaxable_conversion_portion": 2460,
      // Line 12 — Multiply line 7 by line 10. This is the nontaxable portion of your distributions
      "form-8606.0.line.12_nontaxable_distribution_portion": 2091,
      // Line 13 — Add lines 11 and 12. This is the nontaxable portion of all your distributions
      "form-8606.0.line.13_total_nontaxable_distributions": 4551,
      // Line 14 — Subtract line 13 from line 3. This is your total basis in traditional IRAs for 2
      "form-8606.0.line.14_total_traditional_basis_end": 21849,
      // Line 15a — Subtract line 12 from line 7
      "form-8606.1.line.15a_line_7_minus_line_12": 14909,
      // Line 15c — Taxable amount. Subtract line 15b from line 15a. Reduce that amount by certain
      "form-8606.1.line.15c_taxable_traditional_distributions": 12909,
      // Line 16 — If you completed Part I, enter the amount from line 8. Otherwise, enter the net
      "form-8606.1.line.16_net_amount_converted": 20000,
      // Line 17 — If you completed Part I, enter the amount from line 11. Otherwise, enter your ba
      "form-8606.1.line.17_basis_in_conversion": 2460,
      // Line 18 — Taxable amount. Subtract line 17 from line 16
      "form-8606.1.line.18_taxable_conversion_amount": 17540,
    },
    // Line 10: 23,000 / 187,000 = .122994…, kept to 5 places; the whole-number box prints 0.
    renderedText: {
      "form-8606.0.header.taxpayer_name": "Aeron Valcourt",
      "form-8606.0.line.10_nontaxable_ratio_whole": "0",
      "form-8606.0.line.10_nontaxable_ratio_decimal": "12299",
    },
    // No qualified disaster distribution (QUESTIONS.md 1); the address and the preparer block are for a form filed by itself.
    renderedBlank: [
      "form-8606.1.line.15b_qualified_disaster_distributions",
      "form-8606.0.header.home_address",
      "form-8606.1.signing.preparer_name",
    ],
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 220000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 220000,
      // Line 4a — IRA distributions
      "form-1040.line.4a": 48050,
      // Line 4b — Taxable amount
      "form-1040.line.4b": 30499,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 250499,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 250499,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 250499,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 218999,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 38254,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 38254,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 38254,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 38254,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 36200,
      // Line 25b — Federal income tax withheld from Form(s) 1099
      "form-1040.line.25b": 1700,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 37900,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 37900,
      // Line 37 — Amount you owe
      "form-1040.line.37": 354,
    },
  },
};

export function aeronExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
