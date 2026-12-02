/*
 * nesta — LOCKED expected values, drafted from the engine's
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
  "schedule-1": {
    engineFields: {
      // Line 8z — Other income amount
      "schedule-1.0.line.8z": 40000,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 40000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 40000,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 1890,
      // Line 13 — Uncollected social security and Medicare or RRTA tax on tips or group-term life
      "schedule-2.0.line.13_uncollected_ss_medicare_rrta_tax_w2": 149,
      // Line 14 — Interest on tax due on installment income from the sale of certain residential l
      "schedule-2.0.line.14_interest_tax_installment_residential_lots": 412,
      // Line 15 — Interest on the deferred tax on gain from certain installment sales with a sales
      "schedule-2.0.line.15_interest_deferred_tax_installment_sales": 33075,
      // Line 17a — Recapture of other credits: the stated Form 8882 childcare facilities recapture
      "schedule-2.1.line.17a_recapture_other_credits_amount": 2400,
      // Line 17g — Recapture of a charitable contribution deduction related to a fractional intere
      "schedule-2.1.line.17g_recapture_charitable_contribution_fractional_interest": 7100,
      // Line 17h — Income you received from a nonqualified deferred compensation plan that fails t
      "schedule-2.1.line.17h_income_nonqualified_deferred_compensation_409a": 4180,
      // Line 17i — Compensation you received from a nonqualified deferred compensation plan descri
      "schedule-2.1.line.17i_compensation_nonqualified_deferred_compensation_457a": 5350,
      // Line 17j — Section 72(m)(5) excess benefits tax
      "schedule-2.1.line.17j_section_72m5_excess_benefits_tax": 800,
      // Line 17k — Golden parachute payments
      "schedule-2.1.line.17k_golden_parachute_payments": 4000,
      // Line 17m — Excise tax on insider stock compensation from an expatriated corporation
      "schedule-2.1.line.17m_excise_tax_insider_stock_compensation_expatriated_corp": 10000,
      // Line 17z — Any other taxes: the stated section 1260(b) interest
      "schedule-2.1.line.17z_other_taxes_amount": 400,
      // Line 18 — Total additional taxes. Add lines 17a through 17z
      "schedule-2.1.line.18_total_additional_taxes": 34230,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 69756,
    },
    renderedText: {
      "schedule-2.0.header.taxpayer_name": "Nesta Corravel",
      "schedule-2.1.line.17a_recapture_other_credits_description": "8882",
      "schedule-2.1.line.17z_other_taxes_description": "Section 1260(b) interest",
    },
    // Line 4 box 1: an approved Form 4361 and no other self-employment income, so no Schedule SE.
    renderedChecked: ["schedule-2.0.line.4_se_tax_exemption_4361"],
    renderedBlank: [
      "schedule-2.0.line.4_se_tax_exemption_4029",
      "schedule-2.0.line.4_se_tax_exemption_other",
      "schedule-2.0.line.4_self_employment_tax",
    ],
  },
  "form-8959": {
    engineFields: {
      // Line 1 — Medicare wages and tips from Form W-2, box 5
      "form-8959.0.line.1_medicare_wages_tips": 410000,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 410000,
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-8959.0.line.6_excess_medicare_wages": 210000,
      // Line 7 — Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9% (0.009)
      "form-8959.0.line.7_additional_medicare_tax_wages": 1890,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 1890,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 7835,
      // Line 20 — Enter the amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 410000,
      // Line 21 — Multiply line 20 by 1.45% (0.0145). Regular Medicare tax withholding on Medicare
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 5945,
      // Line 22 — Subtract line 21 from line 19. If zero or less, enter -0-. Additional Medicare T
      "form-8959.0.line.22_additional_medicare_tax_withholding_wages": 1890,
      // Line 24 — Total Additional Medicare Tax withholding. Add lines 22 and 23
      "form-8959.0.line.24_total_additional_medicare_tax_withholding": 1890,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 448000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 448000,
      // Line 5a — Pensions and annuities
      "form-1040.line.5a": 60000,
      // Line 5b — Taxable amount
      "form-1040.line.5b": 60000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 40000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 548000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 548000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 548000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 17750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 17750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 530250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 155135,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 155135,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 155135,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 69756,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 224891,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 95000,
      // Line 25b — Federal income tax withheld from Form(s) 1099
      "form-1040.line.25b": 12000,
      // Line 25c — Federal income tax withheld from other forms (see instructions)
      "form-1040.line.25c": 1890,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 108890,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 108890,
      // Line 37 — Amount you owe
      "form-1040.line.37": 116001,
    },
  },
};

export function nestaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
