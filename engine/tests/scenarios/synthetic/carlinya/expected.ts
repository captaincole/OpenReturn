/*
 * carlinya — LOCKED expected values, drafted from the engine's
 * output on 2026-12-02 (scripts/draftExpected.ts).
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
  "form-8889": {
    engineFields: {
      // Line 2 — HSA contributions you made for 2025
      "form-8889.0.line.2_hsa_contributions": 2500,
      // Line 3 — Annual HSA contribution limit
      "form-8889.0.line.3_annual_hsa_contribution_limit": 8550,
      // Line 5 — Subtract line 4 from line 3
      "form-8889.0.line.5_subtract_line4_from_line3": 8550,
      // Line 6 — Amount from line 5 (adjusted for separate HSAs with family coverage)
      "form-8889.0.line.6_adjusted_limit_separate_hsa": 5130,
      // Line 7 — Additional contribution amount if age 55 or older
      "form-8889.0.line.7_additional_contribution_age_55": 1000,
      // Line 8 — Add lines 6 and 7
      "form-8889.0.line.8_add_lines_6_and_7": 6130,
      // Line 9 — Employer contributions made to your HSAs for 2025
      "form-8889.0.line.9_employer_contributions": 3000,
      // Line 11 — Add lines 9 and 10
      "form-8889.0.line.11_add_lines_9_and_10": 3000,
      // Line 12 — Subtract line 11 from line 8. If zero or less, enter -0-
      "form-8889.0.line.12_subtract_line11_from_line8": 3130,
      // Line 13 — HSA deduction
      "form-8889.0.line.13_hsa_deduction": 2500,
      // Line 14a — Total distributions you received in 2025 from all HSAs
      "form-8889.0.line.14a_total_distributions": 4800,
      // Line 14b — Distributions rolled over to another HSA or excess contributions withdrawn
      "form-8889.0.line.14b_distributions_rolled_over": 800,
      // Line 14c — Subtract line 14b from line 14a
      "form-8889.0.line.14c_subtract_14b_from_14a": 4000,
      // Line 15 — Qualified medical expenses paid using HSA distributions
      "form-8889.0.line.15_qualified_medical_expenses": 2900,
      // Line 16 — Taxable HSA distributions. Subtract line 15 from line 14c
      "form-8889.0.line.16_taxable_hsa_distributions": 1100,
      // Line 17b — Additional 20% tax
      "form-8889.0.line.17b_additional_20pct_tax": 140,
    },
    // The first copy is Carlinya's; Lewin's copy (lines 10, 18 to 21) is locked in tests/unit/federal/8889/form.test.ts.
    renderedChecked: [
      "form-8889.0.line.1_family_coverage",
      "form-8889.0.line.17a_exception_to_additional_tax",
    ],
  },
  "schedule-1": {
    engineFields: {
      // Line 8f — Income from Form 8889
      "schedule-1.0.line.8f": 7821,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 7821,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 7821,
      // Line 13 — Health savings account deduction (attach Form 8889)
      "schedule-1.1.line.13": 3500,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 3500,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 17c — Additional tax on HSA distributions. Attach Form 8889
      "schedule-2.1.line.17c_additional_tax_hsa_distributions": 140,
      // Line 17d — Additional tax on an HSA because you didn't remain an eligible individual. Atta
      "schedule-2.1.line.17d_additional_tax_hsa_ineligible_individual": 672,
      // Line 18 — Total additional taxes. Add lines 17a through 17z
      "schedule-2.1.line.18_total_additional_taxes": 812,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 812,
    },
  },
  "schedule-1-a": {
    engineFields: {
      // Line 1 — AGI from Form 1040 line 11b
      "schedule-1-a.0.line.1_agi_form_1040": 134321,
      // Line 3 — Modified adjusted gross income
      "schedule-1-a.0.line.3_modified_agi": 134321,
      // Line 31 — MAGI from line 3
      "schedule-1-a.1.line.31_magi_from_line_3": 134321,
      // Line 32 — Senior deduction threshold
      "schedule-1-a.1.line.32_senior_threshold": 150000,
      // Line 33 — MAGI over the threshold (as the engine figures it today)
      "schedule-1-a.1.line.33_magi_over_threshold": -15679,
      // Line 35 — Senior amount per person
      "schedule-1-a.1.line.35_senior_amount_per_person": 6000,
      // Line 36a — Senior deduction, you (Carlinya is 65)
      "schedule-1-a.1.line.36a_senior_deduction_you": 6000,
      // Line 37 — Enhanced senior deduction
      "schedule-1-a.1.line.37_enhanced_senior_deduction": 6000,
      // Line 38 — Total additional deductions
      "schedule-1-a.1.line.38_total_additional_deductions": 6000,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 130000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 130000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 7821,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 137821,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 3500,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 134321,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 134321,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 33100,
      // Line 13b — Additional deductions from Schedule 1-A, line 38
      "form-1040.line.13b": 6000,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 39100,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 95221,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 10950,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 10950,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 10950,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 812,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 11762,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 11500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 11500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 11500,
      // Line 37 — Amount you owe
      "form-1040.line.37": 262,
    },
  },
};

export function carlinyaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
