/*
 * furyk — LOCKED expected values, drafted from the engine's
 * output on 2026-11-29 (scripts/draftExpected.ts).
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
  "form-7217": {
    engineFields: {
      // Line 3 — Partnership's aggregate basis in distributed property (taking into account any ba
      "form-7217.0.line.3_partnership_aggregate_basis": 36000,
      // Line 4 — Adjusted basis of the partner's interest in the partnership immediately before th
      "form-7217.0.line.4_partner_interest_adjusted_basis": 36000,
      // Line 5a — Cash received in the distribution
      "form-7217.0.line.5a_cash_received": 4000,
      // Line 5c — Add lines 5a and 5b
      "form-7217.0.line.5c_total_cash_and_securities": 4000,
      // Line 6 — Enter the smaller of line 4 or line 5c
      "form-7217.0.line.6_smaller_line4_or_5c": 4000,
      // Line 9 — Partner's basis in partnership interest reduced by cash received in the distribut
      "form-7217.0.line.9_basis_reduced_by_cash": 32000,
      // Line 10 — Aggregate basis to be allocated to the distributed property. For a non-liquidati
      "form-7217.0.line.10_basis_allocated_to_property": 32000,
      // Row 1 — (b) Partnership's basis in distributed property immediately before the distributio
      "form-7217.1.part2.row1_partnership_basis": 3000,
      // Row 1 — (d) FMV of distributed property
      "form-7217.1.part2.row1_fmv": 5000,
      // Row 1 — (e) Partner's basis in distributed property after application of section 732
      "form-7217.1.part2.row1_partner_basis_after_732": 3000,
      // Row 2 — (b) Partnership's basis in distributed property immediately before the distributio
      "form-7217.1.part2.row2_partnership_basis": 18000,
      // Row 2 — (d) FMV of distributed property
      "form-7217.1.part2.row2_fmv": 25000,
      // Row 2 — (e) Partner's basis in distributed property after application of section 732
      "form-7217.1.part2.row2_partner_basis_after_732": 16839,
      // Row 3 — (b) Partnership's basis in distributed property immediately before the distributio
      "form-7217.1.part2.row3_partnership_basis": 15000,
      // Row 3 — (d) FMV of distributed property
      "form-7217.1.part2.row3_fmv": 13000,
      // Row 3 — (e) Partner's basis in distributed property after application of section 732
      "form-7217.1.part2.row3_partner_basis_after_732": 12161,
      // Line B — Totals for all items: (b) Partnership's basis in distributed property
      "form-7217.1.part2.b_total_col_b": 36000,
      // Line B — Totals for all items: (d) FMV of distributed property
      "form-7217.1.part2.b_total_col_d": 43000,
      // Line B — Totals for all items: (e) Partner's basis in distributed property after section 7
      "form-7217.1.part2.b_total_col_e": 32000,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 28 row A — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_a_col_k_nonpassive_income": 6000,
      // Line 28 row B — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_b_col_k_nonpassive_income": 2000,
      // Line 29a — Totals, column (k) nonpassive income
      "schedule-e.1.line.29a_totals_col_k": 8000,
      // Line 30 — Add columns (h) and (k) of line 29a
      "schedule-e.1.line.30_add_income_columns": 8000,
      // Line 32 — Total partnership and S corporation income or (loss). Combine lines 30 and 31
      "schedule-e.1.line.32_total_partnership_s_corp_income": 8000,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 8000,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 8000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 8000,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 85000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 85000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 8000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 93000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 93000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 93000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 77250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 11915,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 11915,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 11915,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 11915,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 9800,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 9800,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 9800,
      // Line 37 — Amount you owe
      "form-1040.line.37": 2115,
    },
  },
};

export function furykExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
