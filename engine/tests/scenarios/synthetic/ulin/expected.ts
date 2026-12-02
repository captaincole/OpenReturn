/*
 * ulin — LOCKED expected values, drafted from the engine's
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
  "form-6251": {
    engineFields: {
      // Line 1a — Subtract Schedule 1-A (Form 1040), line 37, from Form 1040, 1040-SR, or 1040-NR,
      "form-6251.0.line.1a_deductions_less_schedule_1a": 28400,
      // Line 1b — Subtract line 1a from Form 1040, 1040-SR, or 1040-NR, line 11b (if less than zer
      "form-6251.0.line.1b_taxable_income_start": 164100,
      // Line 2a — If filing Schedule A (Form 1040), enter the taxes from Schedule A, line 7; other
      "form-6251.0.line.2a_taxes_or_standard_deduction": 1400,
      // Line 2b — Tax refund from Schedule 1 (Form 1040), line 1 or line 8z
      "form-6251.0.line.2b_tax_refund": -600,
      // Line 2d — Depletion (difference between regular tax and AMT)
      "form-6251.0.line.2d_depletion": 2100,
      // Line 2e — Net operating loss deduction from Schedule 1 (Form 1040), line 8a. Enter as a po
      "form-6251.0.line.2e_net_operating_loss_deduction": 9000,
      // Line 2f — Alternative tax net operating loss deduction
      "form-6251.0.line.2f_alternative_tax_nol_deduction": -7500,
      // Line 2g — Interest from specified private activity bonds exempt from the regular tax
      "form-6251.0.line.2g_private_activity_bond_interest": 6000,
      // Line 2j — Estates and trusts (amount from Schedule K-1 (Form 1041), box 12, code A)
      "form-6251.0.line.2j_estates_and_trusts": 4200,
      // Line 2k — Disposition of property (difference between AMT and regular tax gain or loss)
      "form-6251.0.line.2k_disposition_of_property": 2800,
      // Line 2l — Depreciation on assets placed in service after 1986 (difference between regular
      "form-6251.0.line.2l_post_1986_depreciation": 15400,
      // Line 2m — Passive activities (difference between AMT and regular tax income or loss)
      "form-6251.0.line.2m_passive_activities": -1700,
      // Line 2n — Loss limitations (difference between AMT and regular tax income or loss)
      "form-6251.0.line.2n_loss_limitations": 1200,
      // Line 2o — Circulation costs (difference between regular tax and AMT)
      "form-6251.0.line.2o_circulation_costs": 3300,
      // Line 2p — Long-term contracts (difference between AMT and regular tax income)
      "form-6251.0.line.2p_long_term_contracts": 16000,
      // Line 2q — Mining costs (difference between regular tax and AMT)
      "form-6251.0.line.2q_mining_costs": 2500,
      // Line 2r — Research and experimental costs (difference between regular tax and AMT)
      "form-6251.0.line.2r_research_experimental_costs": 4000,
      // Line 2t — Intangible drilling costs preference
      "form-6251.0.line.2t_intangible_drilling_costs": 7250,
      // Line 3 — Other adjustments, including income-based related adjustments
      "form-6251.0.line.3_other_adjustments": 19100,
      // Line 4 — Alternative minimum taxable income. Combine lines 1b through 3
      "form-6251.0.line.4_alternative_minimum_taxable_income": 248550,
      // Line 5 — Exemption
      "form-6251.0.line.5_exemption": 88100,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-6251.0.line.6_amti_less_exemption": 160450,
      // Line 7 — Tax on line 6: complete Part III and enter line 40 if you have capital gain distr
      "form-6251.0.line.7_tax_on_line_6": 41717,
      // Line 9 — Tentative minimum tax. Subtract line 8 from line 7
      "form-6251.0.line.9_tentative_minimum_tax": 41717,
      // Line 10 — Add Form 1040 or 1040-SR, line 16 (minus any tax from Form 4972), and Schedule 2
      "form-6251.0.line.10_regular_tax_less_credits": 32231,
      // Line 11 — AMT. Subtract line 10 from line 9. If zero or less, enter -0-
      "form-6251.0.line.11_amt": 9486,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 8a — Net operating loss
      "schedule-1.0.line.8a": 9000,
      // Line 8z — Other income amount
      "schedule-1.0.line.8z": 600,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": -8400,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": -8400,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 2 — Alternative minimum tax. Attach Form 6251
      "schedule-2.0.line.2_alternative_minimum_tax": 9486,
      // Line 3 — Add lines 1z and 2. Enter here and on Form 1040, 1040-SR, or 1040-NR, line 17
      "schedule-2.0.line.3_total_lines_1z_and_2": 9486,
    },
  },
  "schedule-a": {
    engineFields: {
      // Line 2 — Enter amount from Form 1040 or 1040-SR, line 11b
      "schedule-a.0.line.2_agi_from_1040": 192500,
      // Line 3 — Multiply line 2 by 7.5% (0.075)
      "schedule-a.0.line.3_agi_multiplied": 14438,
      // Line 5c — State and local personal property taxes
      "schedule-a.0.line.5c_personal_property_taxes": 1400,
      // Line 5d — Add lines 5a through 5c
      "schedule-a.0.line.5d_total_state_local_taxes": 1400,
      // Line 5e — Enter the smaller of line 5d or $40,000 ($20,000 if married filing separately)
      "schedule-a.0.line.5e_salt_cap": 1400,
      // Line 7 — Add lines 5e and 6
      "schedule-a.0.line.7_total_taxes": 1400,
      // Line 8a — Home mortgage interest and points reported to you on Form 1098
      "schedule-a.0.line.8a_mortgage_interest_form1098": 18000,
      // Line 8e — Add lines 8a through 8c
      "schedule-a.0.line.8e_total_mortgage_interest_points": 18000,
      // Line 10 — Add lines 8e and 9
      "schedule-a.0.line.10_total_interest": 18000,
      // Line 11 — Gifts by cash or check
      "schedule-a.0.line.11_gifts_cash_check": 9000,
      // Line 14 — Add lines 11 through 13
      "schedule-a.0.line.14_total_gifts": 9000,
      // Line 17 — Total Itemized Deductions. Add the amounts in the far right column for lines 4 t
      "schedule-a.0.line.17_total_itemized_deductions": 28400,
    },
  },
  "schedule-b": {
    engineFields: {
      // Line 1 — Amount (row 1)
      "schedule-b.0.line.1_amount_1": 3400,
      // Line 1 — Amount (row 2)
      "schedule-b.0.line.1_amount_2": 2500,
      // Line 2 — Add the amounts on line 1
      "schedule-b.0.line.2_total_interest": 5900,
      // Line 4 — Subtract line 3 from line 2. Enter the result here and on Form 1040 or 1040-SR, l
      "schedule-b.0.line.4_taxable_interest": 5900,
    },
  },
  "form-8960": {
    engineFields: {
      // Line 1 — Taxable interest (see instructions)
      "form-8960.0.line.1": 5900,
      // Line 8 — Total investment income. Combine lines 1, 2, 3, 4c, 5d, 6, and 7
      "form-8960.0.line.8": 5900,
      // Line 12 — Net investment income. Subtract Part II, line 11, from Part I, line 8. If zero o
      "form-8960.0.line.12": 5900,
      // Line 13 — Modified adjusted gross income (see instructions)
      "form-8960.0.line.13": 192500,
      // Line 14 — Threshold based on filing status (see instructions)
      "form-8960.0.line.14": 200000,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 195000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 195000,
      // Line 2a — Tax-exempt interest
      "form-1040.line.2a": 9000,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 5900,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": -8400,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 192500,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 192500,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 192500,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 28400,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 28400,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 164100,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 32231,
      // Line 17 — Amount from Schedule 2, line 3
      "form-1040.line.17": 9486,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 41717,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 41717,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 41717,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 38000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 38000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 38000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 3717,
    },
  },
};

export function ulinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
