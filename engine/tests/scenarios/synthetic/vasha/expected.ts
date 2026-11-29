/*
 * vasha — LOCKED expected values, drafted from the engine's
 * output on 2026-11-28 (scripts/draftExpected.ts).
 *
 * UNVERIFIED: no CPA return or filed-return check stands behind these
 * values. They are engine output, checked by hand, so a failure means
 * "the engine changed", not "the engine is wrong".
 *
 * Edit by hand. Change a value only after you verify it against the form
 * instructions or a filed return (scripts/compareFiled).
 *
 * The scenario checks the first Form 8886 (statement 1 of 2, the Harrowgate
 * arrangement); the second copy is checked in tests/unit/federal/8886/form.test.ts.
 */

import type { ExpectedResults } from "../../../types.js";

const field = (id: string) => `form-8886.${id}`;

/* Line 7e fills all seven rows (115 characters a row, federal/8886/lines.ts). */
const LINE_7E = [
  "In March 2025 I contributed $1,250,000 of cash to Harrowgate Holdings LP for a limited partner interest. The",
  "partnership paid a single premium for a private placement variable annuity issued to Harrowgate Policy Trust, a",
  "Bermuda trust, and the trust holds the annuity for my benefit. The annuity's investment account holds a managed",
  "portfolio that I may direct, and its earnings are expected to be excluded from my income until distributions begin",
  "in 2037. The advisor expects about $412,300 of federal tax deferred or excluded over twelve years. My engagement",
  "letter bars me from sharing the advisor's structure with anyone but my own counsel, and I paid a fee of more than",
  "$50,000.",
];

/* Line 8: 125 characters a row; each description takes two rows. */
const LINE_8A = [
  "Holder of the annuity policy for my benefit. A trust organized and existing under the laws of Bermuda; its trustee is Kestrel",
  "Fiduciary Ltd, a Bermuda company.",
];
const LINE_8B = [
  "My brother, related under section 267(b)(4). He serves as protector of Harrowgate Policy Trust and may replace its trustee.",
  "He paid no fee and holds no interest in the partnership.",
];

const rows = (line: string, texts: string[]) =>
  Object.fromEntries(texts.map((text, index) => [field(`1.line.${line}_line_${index + 1}`), text]));

const blankRows = (line: string, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => field(`1.line.${line}_line_${from + index}`));

const EXPECTED: Record<string, Partial<ExpectedResults>> = {
  "form-8886": {
    engineFields: {
      // Item A: statement 1 of 2 (two transactions, two forms).
      [field("0.header.a_statement_number")]: 1,
      [field("0.header.a_statement_count")]: 2,
      // Line 4: one transaction on this form.
      [field("0.line.4_substantially_similar_transactions")]: 1,
      // Line 6: the approximate fees, whole dollars ($62,500.40 and $18,749.60).
      [field("0.line.6a_fees_paid")]: 62500,
      [field("0.line.6b_fees_paid")]: 18750,
      // Lines 7b to 7d: stated.
      [field("1.line.7b_total_tax_benefits")]: 412300,
      [field("1.line.7c_years_of_tax_benefits")]: 12,
      [field("1.line.7d_total_investment_or_basis")]: 1250000,
    },
    renderedText: {
      [field("0.header.taxpayer_name")]: "Merrowind, Vasha K",
      [field("0.header.identifying_number")]: "400-00-8886",
      [field("0.header.street_address")]: "6120 Talus Ridge Ct Unit 3",
      [field("0.header.city")]: "Reno",
      [field("0.header.state")]: "NV",
      [field("0.header.zip")]: "89511",
      [field("0.header.b_tax_return_form_number")]: "Form 1040",
      [field("0.header.b_tax_return_year")]: "2025",
      [field("0.line.1a_reportable_transaction_name")]:
        "Harrowgate Private Placement Annuity Wrapper",
      [field("0.line.1b_initial_year_participated")]: "2025",
      [field("0.line.1c_transaction_registration_number")]: "MA250012345",
      [field("0.line.3_published_guidance_number")]: "Notice 2009-55",
      [field("0.line.5b_entity_name_col_a")]: "Harrowgate Holdings LP",
      [field("0.line.5b_entity_name_col_b")]: "Harrowgate Policy Trust",
      [field("0.line.5c_entity_ein_col_a")]: "880001234",
      [field("0.line.5c_entity_ein_col_b")]: "980004321",
      [field("0.line.5d_k1_received_date_col_a")]: "03/14/2026",
      [field("0.line.5d_k1_received_date_col_b")]: "none",
      [field("0.line.6a_advisor_name")]: "Ostrander Wealth Structuring LLC",
      [field("0.line.6a_advisor_identifying_number")]: "88-0005678",
      [field("0.line.6a_advisor_street_address")]: "900 Sierra Crest Blvd Ste 410",
      [field("0.line.6a_advisor_city")]: "Reno",
      [field("0.line.6a_advisor_state")]: "NV",
      [field("0.line.6a_advisor_zip")]: "89501",
      [field("0.line.6b_advisor_name")]: "Pellam & Voss LLP",
      [field("0.line.6b_advisor_identifying_number")]: "88-0009012",
      [field("0.line.6b_advisor_street_address")]: "75 Market St Fl 12",
      [field("0.line.6b_advisor_city")]: "San Francisco",
      [field("0.line.6b_advisor_state")]: "CA",
      [field("0.line.6b_advisor_zip")]: "94105",
      [field("1.line.7a_other_description")]: "Character of later distributions",
      ...rows("7e_description", LINE_7E),
      [field("1.line.8a_party_name")]: "Harrowgate Policy Trust",
      [field("1.line.8a_party_identifying_number")]: "98-0004321",
      [field("1.line.8a_party_address")]: "14 Front Street, Hamilton HM 11, Bermuda",
      ...rows("8a_description", LINE_8A),
      [field("1.line.8b_party_name")]: "Ilan Merrowind",
      [field("1.line.8b_party_identifying_number")]: "400-00-8887",
      [field("1.line.8b_party_address")]: "2210 Juniper Hollow Rd, Carson City, NV 89703",
      ...rows("8b_description", LINE_8B),
    },
    renderedChecked: [
      field("0.header.b_amended_return_no"),
      field("0.header.c_initial_year_filer"),
      field("0.line.2b_confidential"),
      field("0.line.2e_transaction_of_interest"),
      field("0.line.5a_partnership_col_a"),
      field("0.line.5a_trust_col_b"),
      field("0.line.5a_foreign_col_b"),
      field("1.line.7a_exclusions_from_gross_income"),
      field("1.line.7a_deferral"),
      field("1.line.7a_other"),
      field("1.line.8a_foreign"),
      field("1.line.8b_related"),
    ],
    // Not checked by her answers: an original return, not protective, not listed, a domestic partnership.
    renderedBlank: [
      field("0.header.b_amended_return_yes"),
      field("0.header.c_protective_disclosure"),
      field("0.line.2a_listed"),
      field("0.line.2c_contractual_protection"),
      field("0.line.2d_loss"),
      field("0.line.5a_foreign_col_a"),
      field("0.line.5a_s_corporation_col_a"),
      field("1.line.7a_deductions"),
      field("1.line.8a_related"),
      field("1.line.8b_foreign"),
      ...blankRows("8a_description", 3, 7),
      ...blankRows("8b_description", 3, 6),
    ],
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 185000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 185000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 185000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 185000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 185000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 169250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 33467,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 33467,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 33467,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 33467,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 33500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 33500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 33500,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 33,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 33,
    },
  },
};

export function vashaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
