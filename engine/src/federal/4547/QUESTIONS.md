# Form 4547 — open questions

Form 4547 (December 2025) is new. It has no amounts and no published example with numbers. No item below changes a dollar amount on the return: the $1,000 pilot program contribution is paid to the child's Trump account (26 U.S.C. 6434(b), `usc-26-2025::sec::s6434::b`), not to the filer.

## Two texts conflict

1. **Line 6 when the account is already open (decided, 4547-1).** "The authorized individual must check the boxes on Form 4547, lines 6 and 7" (`irs-4547-inst-2025::sec::authorized-individual::b04`) against "all of Part II must be completed ... (except for line 6)" (`irs-4547-inst-2025::sec::line-6::b01`). The engine leaves line 6 unchecked: the line's own instruction names the case. DECISION comment above `line6` in `lines.ts`.
2. **Qualifying child: anticipated or actual (decided, 4547-2).** The face says the child "must be a qualifying child of the individual opening the Trump account" (`irs-4547-face-2025::sec::face-part-iii::b01`); the instructions say "Be anticipated to be a qualifying child" (`irs-4547-inst-2025::sec::part-iii-pilot-program-contribution::b01`). The engine takes the filer's stated anticipation (`anticipatedQualifyingChild`). DECISION comment above `statedPilotTests` in `lines.ts`.

### The statute and the instructions

For docs/law-findings.md: the statute defines the eligible child as "a qualifying child (as defined in section 152(c))" with "no prior election has been made under this section" (26 U.S.C. 6434(c), `usc-26-2025::sec::s6434::c`). The instructions say "Be anticipated to be a qualifying child" and "Have not had a prior pilot program contribution election processed for them" (`irs-4547-inst-2025::sec::part-iii-pilot-program-contribution::b01`), and the elections "may still be effective" when the child turns out not to be the qualifying child (`irs-4547-inst-2025::sec::authorized-individual::b03`). The engine follows the instructions.

## Should we do this now

1. **The year of the election.** Done (law audit 4547-F5, 2026-12-02): the election fact's `electionYear` states the year Form 4547 is filed, for a late return filed in 2027 or later. The age test reads "under age 18 at the end of the year in which the election was made" (`irs-4547-inst-2025::sec::account-beneficiary::b01`; 26 U.S.C. 530A(b)(2)(A)). Absent: 2026, the year the 2025 return is due ("file Form 4547 with your current-year e-filed tax return", `irs-4547-inst-2025::sec::where-to-file::b01`), which is also the instructions' example. The engine does not ask it: the return is not late until it is. A child born in 2008 is left off; with 2027, a child born in 2009 too.
2. **Middle name in Part I.** Done (law audit 4547-F3): the identity facts `identity.name.middle` and `identity.spouse.name.middle` hold the elector's full middle name, as on the social security card ("Check that both the name and SSN on your Form 4547 match your social security card", `irs-4547-inst-2025::sec::specific-instructions::b01`). It is asked when the elector has a middle initial; no initial means no middle name, and the box stays blank.
3. **Middle name of a child.** Done: the election fact holds it (`middleName`), because the dependent fact has no middle name. Absent means the child has no middle name; line 1b stays blank.
4. **The spouse's phone and email.** Done (law audit 4547-F4): a spouse's copy prints `identity.spouse.phone` and `identity.spouse.email`, the responsible party's own ("The parent/guardian or other authorized individual listed in Part I will be the responsible party", `irs-4547-face-2025::sec::face-part-i::b01`). The phone is asked, as the taxpayer's is; the email prints when stated.
4a. **A prior Trump account election.** Done (law audit 4547-F1): the child "Has not had a Trump account election filed on their behalf" (`irs-4547-inst-2025::sec::account-beneficiary::b01`). The election fact's `priorAccountElection` is asked when the filer opens an account; Yes unchecks line 6.
5. **A valid SSN.** Done as far as the facts go. "A valid SSN for purposes of Form 4547 is one that is valid for employment and that is issued ... before the Trump account election is made" (`irs-4547-inst-2025::sec::account-beneficiary::b01`). The dependent fact's `ssn` counts as valid for employment unless its answer below says otherwise; a child with recorded details and only an ITIN or ATIN has no SSN, so the child is not eligible and is left off. An election fact with no dependent fact and no `child` details is different: the SSN is not known yet, so the form files and waits on the election fact. A dependent's `ssnNotValidForEmployment` answer (facts-2) marks an SSN not valid for employment or issued late; such a child has no valid SSN (4547-3).
6. **A child with no election possible.** Done: a child whose two boxes both end unchecked (the filer is not authorized and no pilot contribution, the child is too old, or nothing is elected) is left off the form. The instructions say to file the form "For each child that is eligible and for whom you want to open a Trump account" (`irs-4547-face-2025::sec::face-header::b01`).
7. **Who is authorized when both elections are made.** Done: opening only takes the priority list "legal guardian, parent, adult sibling, or grandparent" (`irs-4547-inst-2025::sec::authorized-individual::b01`); both elections take "an individual who anticipates that the child will be his or her qualifying child" (`::b03`). A checked line 7 also checks line 6, with no priority-list answer.
8. **A foreign address for a child.** Done: an address is foreign when it names a country (an empty name is a U.S. address, law audit 4547-F2); lines 5d to 5f stay blank for a foreign address, and lines 5h and 5i print only when stated; some countries have no province or postal code ("Follow the country's practice", `irs-4547-inst-2025::sec::part-ii-child-s-information::b01`).
9. **More than two children.** Done: each elector's children fill copies of two columns each ("attach as many copies of Form 4547 as are needed", `irs-4547-inst-2025::sec::part-ii-child-s-information::b01`), with the copies mechanism.
10. **The paid preparer section.** Done with a stated answer: "If Form 4547 is filed by a paid preparer, the paid preparer may complete this section" (`irs-4547-inst-2025::sec::paid-preparer-section::b01`). The fact `trump_account.paid_preparer` holds the preparer's name, PTIN, self-employed box and firm lines; every copy prints it (`preparer.ts`). No fact means the filer prepares the form, so the section is blank. The engine never asks whether a preparer was paid, as for Form 8867. Changes dollars: no.
11. **What a stated preparer must give.** Own reading, no text: the form asks the fact again while the name or the PTIN is missing, or while a stated firm EIN or phone is not readable. The firm's lines print only as stated. A PTIN is read as "P" and 8 digits. Changes dollars: no.
12. **The self-employed box.** Own reading: "Check if self-employed" (the form face) is unchecked unless the fact says `selfEmployed: true`. Changes dollars: no.

## Pattern change

1. **Preparer facts.** Before this change: no fact held the paid preparer, so the preparer block (7 fields) was unsupported here, and it still is on Form 1040. Now: a form-scoped stated fact (`trump_account.paid_preparer`) fills this block, as `form_8867.preparer` fills Form 8867's header. A shared fact kind for the preparer would fill the same block on every form.
2. **A foreign home address.** Before: the identity facts hold a U.S. address only, so the Part I foreign address boxes (3 fields) are unsupported without a U.S. state and blank with one. After: identity keys for a foreign country, province and postal code fill Part I here and the same boxes on Form 1040.

## Proposals for a discussion

- **Preparer facts.** One shared fact kind for the paid preparer would fill this block and the same block on Form 1040 and other forms; `trump_account.paid_preparer` would then read from it. It changes how every form's signing block works, so it waits for a person.
- **A foreign home address.** Identity keys for a foreign country, province and postal code would fill Part I here and the same boxes on Form 1040. It changes the identity facts, so it waits for a person.

## Second opinions

- Blind fill (14 cases, from the blank form and the instructions only): the copies and the line 6 and line 7 boxes match the engine in every case. Its doubts (joint filers file one form each, line 6 blank when only the pilot is elected, no form when nothing is left to elect) change no dollars and follow the rules above.
- PolicyEngine-US 2.154.4 (commit 8769cc7): no Trump account election and no pilot program contribution. Its only section 530A item is an Arizona subtraction for a distribution, a bare input. Nothing to compare.
- IRS Direct File (commit e365f9f): no Form 4547 and no Trump account; it covers tax year 2024, before the 2025 law. Nothing to compare.

## Confidence by field group

| Field group                                            | Confidence                                                        |
| ------------------------------------------------------ | ----------------------------------------------------------------- |
| Part I name, SSN, date of birth, address, phone, email | stated rule (the elector's identity facts)                        |
| Part I middle name                                     | stated rule (the elector's full middle name, item 2)              |
| Part I foreign address                                 | stated rule for a U.S. address; unsupported otherwise             |
| Part II lines 1a to 4                                  | stated rule (the dependent fact or the election fact)             |
| Line 5 and 5a to 5i                                    | stated rule (stated answers)                                      |
| Line 6                                                 | stated rule, with one decision (4547-1)                             |
| Line 7                                                 | stated rule, with one decision (4547-2); the year comes from item 1 |
| Copies (two children, one elector)                     | stated rule                                                       |
| Paid preparer block                                    | stated rule (stated answers; blank with no preparer), items 10 to 12 |
