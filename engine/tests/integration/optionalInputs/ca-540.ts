/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_payments\.(estimated_tax|prior_year_overpayment_applied|extension_payment)$/,
    "an answer Cade records only when the user made that California payment (Form 540 line 72)",
  ],
  [
    /^identity\.(name\.suffix|spouse\.name\.suffix|prior_last_name|spouse\.prior_last_name|address\.additional_information|address\.private_mailbox|address\.foreign)$/,
    "a header answer that only some filers have (a suffix, a 2024 last name, an in-care-of line, a private mailbox, a foreign address); no fact leaves the box blank (facts/kinds/returnHeader.ts)",
  ],
  [
    /^identity\.filed_prior_year_ca_resident_return$/,
    "Form 540 Side 1: recorded false when the taxpayer filed no 2024 California resident return; no answer counts as filed and the county and residence print, which changes no amount (state/ca/540/QUESTIONS.md)",
  ],
  [
    /^ca_return\.(claimable_as_dependent|spouse_claimable_as_dependent)$/,
    "Form 540 line 6: no answer means no one can claim the filer, and lines 7 to 9 and 18 take the full amounts (state/ca/540/QUESTIONS.md)",
  ],
  [
    /^ca_renters_credit\.record$/,
    "Form 540 line 46: the renter's credit is claimed by stating the qualification record; the resolver cannot know line 17 before the return is figured, so it does not ask every filer (state/ca/540/QUESTIONS.md)",
  ],
  [
    /^ca_withholding\.form_(592b|593)$/,
    "Form 540 line 73: recorded only when the filer received a Form 592-B or 593 with California withholding",
  ],
  [
    /^ca_return\.interest_and_penalties$/,
    "Form 540 line 112: recorded only when the filer pays interest or penalties with the return; without it the FTB bills them",
  ],
  [
    /^ca_return\.(voter_information|health_coverage_information|organ_donor\.taxpayer|organ_donor\.spouse|third_party_designee)$/,
    "a yes/no choice on Form 540 Side 5 or 6 that changes no amount; no fact leaves the box blank, which the form allows",
  ],
  [
    /^return_preparer\.paid_preparer$/,
    "the paid preparer block: a self-prepared return has none and leaves it blank",
  ],
];
