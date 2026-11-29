# Form 4547 — open questions

Form 4547 (December 2025) is new. It has no amounts and no published example with numbers. No doubt below changes a dollar amount on the return: the $1,000 pilot program contribution is paid to the child's Trump account (26 U.S.C. 6434(b), `usc-26-2025::sec::s6434::b`), not to the filer.

## Doubts

1. **The year of the election.** The age test reads "under age 18 at the end of the year in which the election was made" (`irs-4547-inst-2025::sec::account-beneficiary::b01`). The engine does not know the filing date. Default: 2026, the year the 2025 return is filed ("file Form 4547 with your current-year e-filed tax return", `irs-4547-inst-2025::sec::where-to-file::b01`), which is also the instructions' example. A child born in 2008 is left off. Dollars: none.
2. **Middle name in Part I.** The box asks for the "Middle name" (`irs-4547-face-2025::sec::face-part-i::b01`). The identity facts hold only a middle initial, which Form 1040 prints. Default: the initial. Dollars: none.
3. **Middle name of a child.** The dependent fact has no middle name. The election fact holds it (`middleName`). Default: absent means the child has no middle name; line 1b stays blank. Dollars: none.
4. **The spouse's phone and email.** When the spouse is the elector, Part I prints the return's phone and email: the engine holds one of each for a joint return, as Form 1040 prints one. Dollars: none.
5. **A valid SSN.** "A valid SSN for purposes of Form 4547 is one that is valid for employment and that is issued ... before the Trump account election is made" (`irs-4547-inst-2025::sec::account-beneficiary::b01`). Default: the dependent fact's `ssn` is valid for employment (its documented meaning); a child with only an ITIN or ATIN has no SSN, so the child is not eligible and is left off. The engine cannot check the issue date. Dollars: none.
6. **A child with no election possible.** A child whose two boxes both end unchecked (the filer is not authorized and no pilot contribution, the child is too old, or nothing is elected) is left off the form, so a form is not filed for a child the filer cannot elect for. The instructions say to file the form "For each child that is eligible and for whom you want to open a Trump account" (`irs-4547-face-2025::sec::face-header::b01`). Dollars: none.
7. **Who is authorized when both elections are made.** Opening only: the priority list "legal guardian, parent, adult sibling, or grandparent" (`irs-4547-inst-2025::sec::authorized-individual::b01`). Both elections: "an individual who anticipates that the child will be his or her qualifying child" (`::b03`). Default: a checked line 7 also checks line 6, with no priority-list answer. Dollars: none.
8. **A foreign address for a child.** Line 5d to 5f stay blank for a foreign address, and lines 5h and 5i print only when stated; some countries have no province or postal code ("Follow the country's practice", `irs-4547-inst-2025::sec::part-ii-child-s-information::b01`). Dollars: none.
9. **Qualifying child: anticipated or actual.** The face says the child "must be a qualifying child of the individual opening the Trump account" (`irs-4547-face-2025::sec::face-part-iii::b01`); the instructions say "Be anticipated to be a qualifying child" (`irs-4547-inst-2025::sec::part-iii-pilot-program-contribution::b01`). The engine takes the filer's stated anticipation (`anticipatedQualifyingChild`), as the instructions say. Dollars: none.

## The statute and the instructions

For docs/law-findings.md: the statute defines the eligible child as "a qualifying child (as defined in section 152(c))" with "no prior election has been made under this section" (26 U.S.C. 6434(c), `usc-26-2025::sec::s6434::c`). The instructions say "Be anticipated to be a qualifying child" and "Have not had a prior pilot program contribution election processed for them" (`irs-4547-inst-2025::sec::part-iii-pilot-program-contribution::b01`), and the elections "may still be effective" when the child turns out not to be the qualifying child (`irs-4547-inst-2025::sec::authorized-individual::b03`). The engine follows the instructions.

## Unsupported fields

- **Paid preparer block (7 fields).** "If Form 4547 is filed by a paid preparer, the paid preparer may complete this section" (`irs-4547-inst-2025::sec::paid-preparer-section::b01`). No preparer facts exist, as on Form 1040.
- **Part I foreign address (3 fields), only without a U.S. state.** The identity facts hold a U.S. address only. A U.S. address leaves the boxes blank.

## Proposals for a discussion

- **Preparer facts.** One fact kind for the paid preparer (name, PTIN, firm, EIN, address, phone, self-employed) would fill this block and the same block on Form 1040 and other forms. It changes how every form's signing block works, so it waits for a person.
- **A foreign home address.** Identity keys for a foreign country, province and postal code would fill Part I here and the same boxes on Form 1040. It changes the identity facts, so it waits for a person.

## Second opinions

- Blind fill (14 cases, from the blank form and the instructions only): the copies and the line 6 and line 7 boxes match the engine in every case. Its doubts (joint filers file one form each, line 6 blank when only the pilot is elected, no form when nothing is left to elect) change no dollars and follow the rules above.
- PolicyEngine-US 2.154.4 (commit 8769cc7): no Trump account election and no pilot program contribution. Its only section 530A item is an Arizona subtraction for a distribution, a bare input. Nothing to compare.
- IRS Direct File (commit e365f9f): no Form 4547 and no Trump account; it covers tax year 2024, before the 2025 law. Nothing to compare.

## Confidence by field group

| Field group                                            | Confidence                                                           |
| ------------------------------------------------------ | -------------------------------------------------------------------- |
| Part I name, SSN, date of birth, address, phone, email | stated rule (the elector's identity facts)                           |
| Part I middle name                                     | own reading (doubt 2)                                                |
| Part I foreign address                                 | stated rule for a U.S. address; unsupported otherwise                |
| Part II lines 1a to 4                                  | stated rule (the dependent fact or the election fact)                |
| Line 5 and 5a to 5i                                    | stated rule (stated answers)                                         |
| Line 6                                                 | stated rule, with one decision (A184) and doubt 7                    |
| Line 7                                                 | stated rule; the dates come from the instructions' example (doubt 1) |
| Copies (two children, one elector)                     | stated rule                                                          |
| Paid preparer block                                    | unsupported                                                          |
