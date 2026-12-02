/*
 * mezar — LOCKED expected values, drafted from the engine's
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
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 130650,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 130650,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 713,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 131363,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 131363,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 131363,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 99863,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 11801,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 11801,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 11801,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 11801,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 10500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 10500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 10500,
      // Line 37 — Amount you owe
      "form-1040.line.37": 1301,
    },
  },
  "form-540-2ez": {
    engineFields: {
      // Taxable Income and Credits. Line 9 . Total wages (federal Form W-2, box 16) . See instruct
      "form-540-2ez.1.line.9_total_wages": 130650,
      // Line 10 . Total interest income (federal Form 1099-INT, box 1) . See instructions.
      "form-540-2ez.1.line.10_total_interest_income": 713,
      // Line 16 . Add line 9, line 10, line 11, line 12, and line 13.
      "form-540-2ez.1.line.16_total_income": 131363,
      // Line 17 . Using the 2EZ Table for your filing status, enter the tax for the amount on line
      "form-540-2ez.1.line.17_tax_from_2ez_table": 4062,
      // Line 21 . Tax. Subtract line 20 from line 17 . If zero or less, enter 0.
      "form-540-2ez.1.line.21_tax_after_credits": 4062,
      // Line 22 . Total tax withheld (federal Form W-2, box 17 or federal Form 1099-R, box 14).
      "form-540-2ez.1.line.22_total_tax_withheld": 4305,
      // Line 25 . Total payments. Add line 22, line 23a, line 23b, and line 23c.
      "form-540-2ez.1.line.25_total_payments": 4305,
      // Use Tax Line 26 . Use tax. Do not leave blank. See instructions. Whole dollars only.
      "form-540-2ez.1.line.26_use_tax": 31,
      // Overpaid Tax or Tax Due. Line 28 . Payments balance. If line 25 is more than line 26, subt
      "form-540-2ez.2.line.28_payments_balance": 4274,
      // Line 30 . Payments after Individual Shared Responsibility Penalty. If line 28 is more than
      "form-540-2ez.2.line.30_payments_after_isr_penalty": 4274,
      // Line 32 . Overpaid tax. If line 30 is more than line 21, subtract line 21 from line 30.
      "form-540-2ez.2.line.32_overpaid_tax": 212,
      // Direct Deposit (Refund Only). Line 36 . REFUND OR NO AMOUNT DUE. Subtract line 34 from lin
      "form-540-2ez.3.line.36_refund_or_no_amount_due": 212,
      // Line 37. First Account Direct deposit amount.
      "form-540-2ez.3.line.37_direct_deposit_amount": 1185,
    },
    // The header answers and the paid preparer block, as printed (hand-checked).
    renderedText: {
      "form-540-2ez.0.header.suffix": "JR",
      "form-540-2ez.0.header.spouse_suffix": "III",
      "form-540-2ez.0.header.additional_information": "C/O Riverbend Mail Center",
      "form-540-2ez.0.header.private_mailbox": "318",
      "form-540-2ez.0.header.prior_name": "Dahl-Tavreen",
      "form-540-2ez.0.header.spouse_prior_name": "Albar",
      "form-540-2ez.0.header.residence_street_address": "71 Willowcrest Way",
      "form-540-2ez.0.header.residence_city": "Carmichael",
      "form-540-2ez.0.header.residence_state": "CA",
      "form-540-2ez.0.header.residence_zip": "95608",
      "form-540-2ez.4.signing.preparer_name": "Gareth Holloway",
      "form-540-2ez.4.signing.preparer_phone": "9165550177",
      "form-540-2ez.4.signing.preparer_firm_name": "Holloway Tax Practice",
      "form-540-2ez.4.signing.preparer_ptin": "P01234567",
      "form-540-2ez.4.signing.preparer_firm_address": "1200 J St, Sacramento, CA 95814",
      "form-540-2ez.4.signing.preparer_firm_ein": "123456803",
    },
    renderedChecked: ["form-540-2ez.0.header.is_amended_return"],
    // No foreign address; the date is written when signing.
    renderedBlank: [
      "form-540-2ez.0.header.foreign_country_name",
      "form-540-2ez.0.header.foreign_province_state_county",
      "form-540-2ez.0.header.foreign_postal_code",
      "form-540-2ez.4.signing.date_signed",
    ],
  },
  "schedule-x": {
    engineFields: {
      // Line 4 . Enter the refund, as shown on the amended tax return. See instructions.
      "schedule-x.0.part1.4_refund_amended_return": 212,
      // Line 5 . Tax paid with original tax return plus additional tax paid after it was filed. Do
      "schedule-x.0.part1.5_tax_paid_original_return": 973,
      // Line 6 . Add line 4 and line 5 .
      "schedule-x.0.part1.6_add_lines_4_and_5": 1185,
      // Line 9 . Refund subtotal. If line 6 is more than line 3, subtract line 3 from line 6 .
      "schedule-x.0.part1.9_refund_subtotal": 1185,
      // Line 11 . REFUND. See instructions.
      "schedule-x.0.part1.11_refund": 1185,
    },
  },
};

export function mezarExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
