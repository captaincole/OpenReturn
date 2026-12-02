/*
 * gabrelle — LOCKED expected values, drafted from the engine's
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
  "form-5329": {
    engineFields: {
      // Line 1 — Early distributions includible in income
      "form-5329.0.line.1_early_distributions_in_income": 2000,
      // Line 2 — Early distributions included on line 1 that are not subject to the additional tax
      "form-5329.0.line.2_early_distributions_not_subject": 500,
      // Line 3 — Amount subject to additional tax. Subtract line 2 from line 1
      "form-5329.0.line.3_amount_subject_to_tax": 1500,
      // Line 4 — Additional tax. Enter 10% (0.10) of line 3
      "form-5329.0.line.4_additional_tax_early_distributions": 150,
      // Line 9 — Enter your excess contributions from line 16 of your 2024 Form 5329
      "form-5329.0.line.9_traditional_ira_prior_excess": 8000,
      // Line 10 — If your traditional IRA contributions for 2025 are less than your maximum allowa
      "form-5329.0.line.10_traditional_ira_contribution_shortfall": 3500,
      // Line 11 — 2025 traditional IRA distributions included in income
      "form-5329.0.line.11_traditional_ira_distributions_in_income": 2000,
      // Line 12 — no prior excess was returned in 2025 (a verified zero)
      "form-5329.0.line.12_traditional_ira_prior_excess_distributions": 0,
      // Line 13 — Add lines 10, 11, and 12
      "form-5329.0.line.13_traditional_ira_add_lines_10_12": 5500,
      // Line 14 — Prior year excess contributions. Subtract line 13 from line 9. If zero or less,
      "form-5329.0.line.14_traditional_ira_prior_year_excess": 2500,
      // Line 15 — $1,500 contributed, under the $7,000 limit (a verified zero)
      "form-5329.0.line.15_traditional_ira_excess_2025": 0,
      // Line 16 — Total excess contributions. Add lines 14 and 15
      "form-5329.0.line.16_traditional_ira_total_excess": 2500,
      // Line 17 — Additional tax. Enter 6% (0.06) of the smaller of line 16 or the value of your t
      "form-5329.0.line.17_additional_tax_traditional_ira": 150,
      // Line 18 — Enter your excess contributions from line 24 of your 2024 Form 5329
      "form-5329.0.line.18_roth_ira_prior_excess": 1500,
      // Line 19 — modified AGI $178,900 is past $165,000: the Roth limit is 0 (a verified zero)
      "form-5329.0.line.19_roth_ira_contribution_shortfall": 0,
      // Line 20 — 2025 distributions from your Roth IRAs
      "form-5329.0.line.20_roth_ira_distributions": 600,
      // Line 21 — Add lines 19 and 20
      "form-5329.0.line.21_roth_ira_add_lines_19_20": 600,
      // Line 22 — Prior year excess contributions. Subtract line 21 from line 18. If zero or less,
      "form-5329.0.line.22_roth_ira_prior_year_excess": 900,
      // Line 23 — Excess contributions for 2025
      "form-5329.0.line.23_roth_ira_excess_2025": 2000,
      // Line 24 — Total excess contributions. Add lines 22 and 23
      "form-5329.0.line.24_roth_ira_total_excess": 2900,
      // Line 25 — Additional tax. Enter 6% (0.06) of the smaller of line 24 or the value of your R
      "form-5329.0.line.25_additional_tax_roth_ira": 174,
      // Line 26 — Enter the excess contributions from line 32 of your 2024 Form 5329
      "form-5329.1.line.26_coverdell_prior_excess_contributions": 500,
      // Line 27 — the contributors may give $0 (a verified zero)
      "form-5329.1.line.27_coverdell_contributions_under_maximum": 0,
      // Line 28 — 2025 distributions from your Coverdell ESAs
      "form-5329.1.line.28_coverdell_distributions": 200,
      // Line 29 — Add lines 27 and 28
      "form-5329.1.line.29_coverdell_add_lines_27_28": 200,
      // Line 30 — Prior year excess contributions. Subtract line 29 from line 26. If zero or less,
      "form-5329.1.line.30_coverdell_prior_year_excess": 300,
      // Line 31 — nothing contributed for 2025 (a verified zero)
      "form-5329.1.line.31_coverdell_excess_contributions_2025": 0,
      // Line 32 — Total excess contributions. Add lines 30 and 31
      "form-5329.1.line.32_coverdell_total_excess_contributions": 300,
      // Line 33 — Additional tax. Enter 6% (0.06) of the smaller of line 32 or the value of your C
      "form-5329.1.line.33_coverdell_additional_tax": 18,
      // Line 34 — Enter the excess contributions from line 40 of your 2024 Form 5329
      "form-5329.1.line.34_archer_msa_prior_excess_contributions": 400,
      // Lines 35, 36, 37 and 39 — no Form 8853 for 2025: no room, no distributions (verified zeros)
      "form-5329.1.line.35_archer_msa_contributions_under_maximum": 0,
      "form-5329.1.line.36_archer_msa_distributions": 0,
      "form-5329.1.line.37_archer_msa_add_lines_35_36": 0,
      // Line 38 — Prior year excess contributions. Subtract line 37 from line 34. If zero or less,
      "form-5329.1.line.38_archer_msa_prior_year_excess": 400,
      "form-5329.1.line.39_archer_msa_excess_contributions_2025": 0,
      // Line 40 — Total excess contributions. Add lines 38 and 39
      "form-5329.1.line.40_archer_msa_total_excess_contributions": 400,
      // Line 41 — Additional tax. Enter 6% (0.06) of the smaller of line 40 or the value of your A
      "form-5329.1.line.41_archer_msa_additional_tax": 24,
      // Line 42 — Enter the excess contributions from line 48 of your 2024 Form 5329
      "form-5329.1.line.42_hsa_prior_excess_contributions": 300,
      // Lines 43, 44 and 45 — $5,000 is over the $4,300 limit and nothing was distributed (verified zeros)
      "form-5329.1.line.43_hsa_contributions_under_maximum": 0,
      "form-5329.1.line.44_hsa_distributions": 0,
      "form-5329.1.line.45_hsa_add_lines_43_44": 0,
      // Line 46 — Prior year excess contributions. Subtract line 45 from line 42. If zero or less,
      "form-5329.1.line.46_hsa_prior_year_excess": 300,
      // Line 47 — Excess contributions for 2025
      "form-5329.1.line.47_hsa_excess_contributions_2025": 700,
      // Line 48 — Total excess contributions. Add lines 46 and 47
      "form-5329.1.line.48_hsa_total_excess_contributions": 1000,
      // Line 49 — Additional tax. Enter 6% (0.06) of the smaller of line 48 or the value of your H
      "form-5329.1.line.49_hsa_additional_tax": 60,
      // Line 50 — Excess contributions for 2025
      "form-5329.1.line.50_able_excess_contributions_2025": 2000,
      // Line 51 — Additional tax. Enter 6% (0.06) of the smaller of line 50 or the value of your A
      "form-5329.1.line.51_able_additional_tax": 120,
      // Line 52a — Minimum required distribution for 2025 from all qualified plans for which you r
      "form-5329.2.line.52a_minimum_required_distribution_corrected": 1200,
      // Line 52b — Minimum required distribution for 2025 from all other plans
      "form-5329.2.line.52b_minimum_required_distribution_other": 3000,
      // Line 53a — Amount distributed to you during 2025 from all qualified plans for which you re
      "form-5329.2.line.53a_amount_distributed_corrected": 200,
      // Line 53b — Amount distributed to you during 2025 from all other plans
      "form-5329.2.line.53b_amount_distributed_other": 1000,
      // Line 54a — Subtract line 53a from line 52a and multiply the result by 10% (0.10). If zero
      "form-5329.2.line.54a_tax_10_percent_corrected": 100,
      // Line 54b — Subtract line 53b from line 52b and multiply the result by 25% (0.25). If zero
      "form-5329.2.line.54b_tax_25_percent_other": 375,
      // Line 55 — Add lines 54a and 54b
      "form-5329.2.line.55_excess_accumulation_additional_tax": 475,
    },
    // Line 2's number box: exception 08, higher education expenses (irs-5329-inst-2025::sec::line-2::b01).
    renderedText: { "form-5329.0.line.2_exception_number": "08" },
    // Part II: no Coverdell, QTP or ABLE amount in income; the address block: filed with Form 1040.
    renderedBlank: [
      "form-5329.0.line.5_education_able_distributions",
      "form-5329.0.line.8_additional_tax_education_able",
      "form-5329.0.header.home_address",
    ],
  },
  "schedule-2": {
    engineFields: {
      // Line 8 — Additional tax on IRAs or other tax-favored accounts. Attach Form 5329 if require
      "schedule-2.0.line.8_additional_tax_iras_tax_favored_accounts": 1171,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 1171,
    },
    // Form 5329 files, so line 8's "not required" box stays clear (irs-1040-inst-2025::sec::line-8::b02).
    renderedBlank: ["schedule-2.0.line.8_ira_tax_favored_accounts_not_required"],
  },
  "schedule-1": {
    engineFields: {
      // Line 13 — Health savings account deduction (attach Form 8889)
      "schedule-1.1.line.13": 4300,
      // Line 20 — IRA deduction
      "schedule-1.1.line.20": 5000,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 9300,
    },
  },
  "form-8606": {
    engineFields: {
      // Line 19 — Nonqualified distributions from Roth IRAs (the code J 1099-R)
      "form-8606.1.line.19_nonqualified_roth_distributions": 600,
      // Line 21 — Subtract line 20 from line 19
      "form-8606.1.line.21_line_19_minus_line_20": 600,
      // Line 22 — Basis in Roth IRA contributions
      "form-8606.1.line.22_basis_roth_contributions": 10000,
      // Line 23 — Subtract line 22 from line 21. If zero or less, enter -0-
      "form-8606.1.line.23_line_21_minus_line_22": 0,
    },
  },
  "form-8889": {
    engineFields: {
      // Line 2 — HSA contributions you made for 2025
      "form-8889.0.line.2_hsa_contributions": 5000,
      // Line 3 — Annual HSA contribution limit
      "form-8889.0.line.3_annual_hsa_contribution_limit": 4300,
      // Line 5 — Subtract line 4 from line 3
      "form-8889.0.line.5_subtract_line4_from_line3": 4300,
      // Line 6 — Amount from line 5 (adjusted for separate HSAs with family coverage)
      "form-8889.0.line.6_adjusted_limit_separate_hsa": 4300,
      // Line 8 — Add lines 6 and 7
      "form-8889.0.line.8_add_lines_6_and_7": 4300,
      // Line 12 — Subtract line 11 from line 8. If zero or less, enter -0-
      "form-8889.0.line.12_subtract_line11_from_line8": 4300,
      // Line 13 — HSA deduction
      "form-8889.0.line.13_hsa_deduction": 4300,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 180000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 180000,
      // Line 4a — IRA distributions
      "form-1040.line.4a": 3800,
      // Line 4b — Taxable amount
      "form-1040.line.4b": 3200,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 183200,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 9300,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 173900,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 173900,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 158150,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 30803,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 30803,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 30803,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 1171,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 31974,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 32000,
      // Line 25b — Federal income tax withheld from Form(s) 1099
      "form-1040.line.25b": 320,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 32320,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 32320,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 346,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 346,
    },
  },
};

export function gabrelleExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
