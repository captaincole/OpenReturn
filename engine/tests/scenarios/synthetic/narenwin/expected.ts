/*
 * narenwin — LOCKED expected values, drafted from the engine's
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
      // Amount reported to you on Form(s) 1099-K included in error or for personal items sold at a
      "schedule-1.0.header.form_1099k_error_amount": 700,
      // Line 1 — Taxable refunds, credits, or offsets of state and local income taxes
      "schedule-1.0.line.1": 550,
      // Line 7 — Enter amount repaid
      "schedule-1.0.line.7_amount_repaid": 600,
      // Line 7 — Unemployment compensation
      "schedule-1.0.line.7": 4200,
      // Line 8j — Activity not engaged in for profit income
      "schedule-1.0.line.8j": 1375,
      // Line 8l — Income from the rental of personal property if you engaged in the rental for pro
      "schedule-1.0.line.8l": 3200,
      // Line 8m — Olympic and Paralympic medals and USOC prize money (see instructions)
      "schedule-1.0.line.8m": 15000,
      // Line 8q — Taxable distributions from an ABLE account (see instructions)
      "schedule-1.0.line.8q": 420,
      // Line 8r — Scholarship and fellowship grants not reported on Form W-2
      "schedule-1.0.line.8r": 2800,
      // Line 8s — Nontaxable amount of Medicaid waiver payments included on Form 1040, line 1a or
      "schedule-1.0.line.8s": 12600,
      // Line 8t — Pension or annuity from a nonqualified deferred compensation plan or a nongovern
      "schedule-1.0.line.8t": 9500,
      // Line 8u — Wages earned while incarcerated
      "schedule-1.0.line.8u": 1850,
      // Line 8v — Digital assets received as ordinary income not reported elsewhere (see instructi
      "schedule-1.0.line.8v": 640,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 22185,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 26935,
      // Line 24b — Deductible expenses related to income reported on line 8l from the rental of pe
      "schedule-1.1.line.24b": 1150,
      // Line 24c — Nontaxable amount of the value of Olympic and Paralympic medals and USOC prize
      "schedule-1.1.line.24c": 15000,
      // Line 24g — Contributions by certain chaplains to section 403(b) plans
      "schedule-1.1.line.24g": 2000,
      // Line 24k — Excess deductions of section 67(e) expenses from Schedule K-1 (Form 1041)
      "schedule-1.1.line.24k": 1900,
      // Line 25 — Total other adjustments. Add lines 24a through 24z
      "schedule-1.1.line.25": 20050,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 20050,
    },
    // Line 7: "check the box on line 7 and enter the amount you repaid" (irs-1040-inst-2025::sec::line-7::b01).
    renderedChecked: ["schedule-1.0.line.7_repaid_checkbox"],
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 64000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 64000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 26935,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 90935,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 20050,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 70885,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 70885,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 55135,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 7042,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 7042,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 7042,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 7042,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 8000,
      // Line 25b — Federal income tax withheld from Form(s) 1099
      "form-1040.line.25b": 480,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 8480,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 8480,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 1438,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 1438,
    },
  },
};

export function narenwinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
