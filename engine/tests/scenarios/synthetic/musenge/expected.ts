/*
 * musenge — LOCKED expected values, drafted from the engine's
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
  "schedule-1-a": {
    engineFields: {
      // Line 1 — AGI from Form 1040 line 11b
      "schedule-1-a.0.line.1_agi_form_1040": 91500,
      // Line 3 — Modified AGI
      "schedule-1-a.0.line.3_modified_agi": 91500,
      // Line 31 — MAGI from line 3
      "schedule-1-a.1.line.31_magi_from_line_3": 91500,
      // Line 32 — $150,000 joint
      "schedule-1-a.1.line.32_senior_threshold": 150000,
      // Line 33 — line 31 less line 32
      "schedule-1-a.1.line.33_magi_over_threshold": -58500,
      // Line 35 — $6,000
      "schedule-1-a.1.line.35_senior_amount_per_person": 6000,
      // Line 36b — Chanda, born before January 2, 1961
      "schedule-1-a.1.line.36b_senior_deduction_spouse": 6000,
      // Line 37 — enhanced deduction for seniors
      "schedule-1-a.1.line.37_enhanced_senior_deduction": 6000,
      // Line 38 — to Form 1040 line 13b
      "schedule-1-a.1.line.38_total_additional_deductions": 6000,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 52000,
      // Line 1b — Household employee wages not reported on Form(s) W-2
      "form-1040.line.1b": 2400,
      // Line 1d — Medicaid waiver payments not reported on Form(s) W-2
      "form-1040.line.1d": 3100,
      // Line 1i — Nontaxable combat pay election
      "form-1040.line.1i": 9000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 57500,
      // Line 4a — IRA distributions
      "form-1040.line.4a": 12000,
      // Line 4b — Taxable amount
      "form-1040.line.4b": 7000,
      // Line 5a — Pensions and annuities
      "form-1040.line.5a": 30000,
      // Line 5b — Taxable amount
      "form-1040.line.5b": 27000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 91500,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 91500,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 91500,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 33100,
      // Line 13b — Additional deductions from Schedule 1-A, line 38
      "form-1040.line.13b": 6000,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 39100,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 52400,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 5814,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 5814,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 5814,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 5814,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 4100,
      // Line 25b — Federal income tax withheld from Form(s) 1099
      "form-1040.line.25b": 4200,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 8300,
      // Line 26 — 2025 estimated tax payments and amount applied from 2024 return
      "form-1040.line.26": 1500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 9800,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 3986,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 2986,
      // Line 36 — Amount of line 34 you want applied to your 2026 estimated tax
      "form-1040.line.36": 1000,
    },
    // The stated answers this scenario locks (README.md, hand check).
    renderedText: {
      "form-1040.header.combat_zone_text": "Kuwait",
      "form-1040.header.other_description": "Disaster relief",
      "form-1040.header.other_additional": "NV wildfire declaration",
      "form-1040.line.former_spouse_ssn": "400001042",
      "form-1040.line.35b_routing_number": "321270742",
      "form-1040.line.35d_account_number": "8810-44721",
      "form-1040.page2.designee_name": "Bwalya Mumba",
      "form-1040.page2.designee_phone": "7025550163",
      "form-1040.page2.designee_pin": "40817",
      "form-1040.signing.taxpayer_ip_pin": "381204",
      "form-1040.signing.spouse_ip_pin": "552071",
      "form-1040.signing.preparer_name": "Nalishebo Phiri",
      "form-1040.signing.preparer_ptin": "P00104010",
      "form-1040.signing.preparer_firm_name": "Nalishebo Phiri",
      "form-1040.signing.preparer_phone": "7025550177",
      "form-1040.signing.preparer_firm_address": "41 Water St, Henderson, NV 89015",
    },
    renderedChecked: [
      "form-1040.header.filed_pursuant_9100_2",
      "form-1040.header.combat_zone_checkbox",
      "form-1040.header.other_checkbox",
      "form-1040.header.presidential_campaign_you",
      "form-1040.header.presidential_campaign_spouse",
      "form-1040.line.4c_qcd",
      "form-1040.line.5c_pso",
      "form-1040.line.35c_checking",
      "form-1040.page2.third_party_designee_yes",
      "form-1040.signing.preparer_self_employed",
    ],
  },
};

export function musengeExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
