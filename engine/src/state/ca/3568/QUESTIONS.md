# FTB 3568: open points

FTB 3568 identifies a dependent who has no SSN and no ITIN, so that Form 540
(or 540NR) line 10 can claim the $475 dependent exemption credit for that
person. The form has no amounts. The form and its instructions publish no
example. One point has two texts in conflict: decision A154 in
`docs/rule-decisions.md`. Every other point is a default or a gap.

## Two texts conflict

- **A dependent with no number whom the form cannot identify** (decision A154,
  the DECISION comment in `state/ca/540/exemptions.ts`). Line 2a "No" or
  line 2b "Yes" means "you do not qualify to use this form, and you must use an
  ITIN or SSN" (`ca-3568-inst-2025::sec::line-2a::b01`, `::line-2b::b01`).
  Form 540 says the dependents must be "the same persons you listed as
  dependents on your federal income tax return"
  (`ca-540-inst-2025::sec::line-10-dependent-exemptions::b01`). Line 10 leaves
  the dependent off until an ITIN or SSN is recorded: $475 for each. Cal. Rev.
  & Tax. Code 17054(d)(2)(A)(ii) (`ca-rtc-2025::sec::s17054::d-2-A`) supports
  this: no credit unless the number is on the return or, for a person
  ineligible for one, the FTB's form identifies the person.

## Should we do this now

Done (defaults the engine applies):

- **The answers wait, the credit stays.** While a dependent's FTB 3568 answers
  are missing, the form files and asks for them, and line 10 still counts the
  dependent. Its SSN cell stays blank until lines 2a and 2b are answered. No
  dollars change once the answers are in, unless they say the form cannot
  identify the dependent (A154). The blind fill (2026-11-28, case 8) read it
  the other way: no FTB 3568 and line 10 blank while lines 2a and 2b wait,
  so line 11 showed $153, not $628. No text covers a dependent whose answers
  are not known yet: line 10's instructions list the dependents "you listed
  as dependents on your federal income tax return"
  (`ca-540-inst-2025::sec::line-10-dependent-exemptions::b01`), and "For each
  dependent being claimed that does not have an SSN and an ITIN, a form FTB
  3568 must be provided" (`::b02`). The engine keeps its default: the
  dependent is claimed on the federal return, the form stays on the return so
  its missing answers stay in sight, and the return is not ready to file
  until they are in. The draft shows $475 that the answers can still remove.
- **The explicit decision `decisions.scope.must_file_3568` false** keeps the
  form off and leaves claimed no-ID dependents off Form 540 and Form 540NR
  line 10 (no `"no id"` and no $475 dependent exemption credit), matching Cal.
  Rev. & Tax. Code 17054(d)(2)(A)(ii) and
  `ca-3568-inst-2025::sec::dependent-exemption-credit-with-no-id::b01`.
- **Supporting documentation eligibility rules (checkable from stated facts).**
  The engine checks pre-2026 expiration dates, under-18 civil birth
  certificate or passport, foreign-status documentation (rejecting
  `drivers_license` alone), photographs unless under age 14 (under age 18 if a
  student), medical records (under age 6), and school records (student under
  age 24) (`::c-supporting-documentation-requirements::b01`,
  `::supporting-documentation::b01`, `::b02`). A failure marks the copy's line
  7 document fields and Form 540 / Form 540NR line 10 as a gap and asks for
  the `ca_no_id_dependent` fact so invalid documentation cannot claim `"no id"`
  and $475. Exact filing-date expiration checks within 2026 and document
  authenticity/foreign-origin content remain outside the engine.
- **Line 5, the U.S. mailing address.** "Enter your dependent's complete
  mailing address on this line" (`::line-5::b01`). A dependent who lives in
  Mexico or Canada may have none. Default: optional; blank when not stated.
  No dollars.
- **Line 3, State and Province.** Both are optional. The form gives a
  2-letter "State" box and a "Province" box. Default: each prints as stated.
  The scenario puts a Mexican state (Baja California) in Province. No dollars.
- **Line 4.** Blank when the birth name is the same as line 3, case and spaces
  aside (`::line-4::b01`). No dollars.
- **Line 7's boxes and first document.** Each document attached checks its
  box; issuer, number and expiration date come from the first one
  (`::line-7::b01`). Several documents of one type check one box. A national
  identification card or a foreign voter card is "(5) Other": the form has no
  box of its own for either (`::supporting-documentation::b01`). No dollars.
- **Line 7's last row: school or company.** One row for either. Default: one
  stated answer. No dollars.
- **The header SSN prints as nine digits, with no dashes.** The FTB built the
  widget for "9 digits", as on Form 540 page 1. No dollars.
- **A child born and died in 2025** with no SSN or ITIN gets "Died" on line 10
  and no FTB 3568 (`ca-540-inst-2025::sec::line-10-dependent-exemptions::b04`).
- **Copies.** One form per dependent, in the order the dependent facts were
  recorded (`::b-who-completes-this-form::b01`). There is no limit on the
  number of copies.
- **Form 540NR.** Its line 10 copies Form 540's rows and count, so "no id" and
  the leave-off rule apply the same way.
- **The signature date is blank by rule** (2026-12-01). "The taxpayer
  completing this form and claiming the dependent exemption credit is required
  to sign and date" (`::company::b01`). The date goes with the act of signing:
  the taxpayer writes it by hand on the printed form, after the engine
  prepares it, as with the signature (which has no box on the form). A date
  the engine wrote earlier would be a guess. No dollars. Other California
  forms still mark their signing date unsupported (Form 540, 540NR, 540 2EZ,
  FTB 3504, 3840, 3872); the same reading would clear them, in their own
  pull requests.

Not now:

- **The separate sheet for line 7's other documents** ("Attach a separate
  sheet showing the required information for the additional document(s)",
  `::line-7::b02`) is not written, because the engine writes no attached
  statement for any form (see "Pattern change"). The boxes still show every
  document type. No dollars.
- **Document content and filing-date checks.** The engine checks the
  supporting-documentation rules derivable from stated facts (see "Done"
  above), but it does not know the postmark filing date within 2026 and never
  reads the attached copies (authenticity, photo quality, or whether a civil
  birth certificate / medical / school record is foreign-issued). Cade checks
  those with the taxpayer. The FTB can deny the credit when they fail.
- **Form 540 2EZ.** The form files with a 540 2EZ decision too, but Form 540
  2EZ has no rules yet, so its line 8 does not print "no id". That waits for
  Form 540 2EZ's own rules.
- **The federal return.** The federal Dependents table still lists a
  dependent with no number, with a blank SSN. Form 540 says the California
  list "may not match" the federal one when FTB 3568 is filed
  (`ca-540-inst-2025::sec::line-10-dependent-exemptions::b01`). Whether the
  federal return lists such a person is a federal question; this form does
  not change it.

## Pattern change

- **Attached statements.** Before: the engine fills only the printed form, so
  the sheet for line 7's other documents, like Form 540's statement for a
  fourth dependent and Form 1040's for a fifth, is left to the preparer.
  After (a proposal for a discussion): one statement writer prints each form's
  overflow rows on a page that names the taxpayer and the form, so no stated
  answer is dropped from a filed return.

## Proposals for a discussion

- The statement writer above. It changes how every form renders, so it is not
  made here.

## Blind fill (2026-11-28)

A preparer filled 14 cases from the blank form and the instructions only.
Every value matched the engine except case 8 (see "The answers wait, the
credit stays" above). Its other doubts change no dollars or are already
here: the box for a national identification card or a foreign voter card,
several documents of one type (one box), and a birth certificate alone for
an adult (no photograph: "At least one document must contain your
dependent's photograph, unless your dependent is under age 14 (under age 18
if a student)", `::c-supporting-documentation-requirements::b01`), which the
engine now checks and blocks as a gap on FTB 3568 and Form 540/540NR line 10.

## Second opinions

- **PolicyEngine-US 2.154.2** (commit c1fea42a38),
  `variables/gov/states/ca/tax/income/exemptions/ca_exemptions.py` and
  `parameters/.../exemptions/dependent_amount.yaml`. The 2025 dependent
  amount is $475 in both. PolicyEngine counts every federal dependent
  (`tax_unit_dependents`) and has no rule on the SSN or ITIN, and no FTB 3568. So it counts a dependent that the form cannot identify (line 2a "No"
  or 2b "Yes"), where the engine leaves the dependent off (A154). That is a
  scope difference: the FTB 3568 instructions (`::line-2a::b01`,
  `::general-information::b01`) and Cal. Rev. & Tax. Code 17054(d)(2)
  support the engine. No change.
- **IRS Direct File** has no California return logic; not compared.

## Confidence

| Field group                                                       | Confidence                                       |
| ----------------------------------------------------------------- | ------------------------------------------------ |
| Header (year, name, SSN)                                          | Stated rule                                      |
| Part I, lines 1, 2a, 2b, and who files                            | Stated rule                                      |
| Line 3 name, date of birth, sex, country of birth                 | Stated rule                                      |
| Line 3 place of birth (optional)                                  | Own reading (State or Province)                  |
| Line 4 name at birth                                              | Stated rule                                      |
| Lines 5 and 6 addresses                                           | Stated rule (line 5 optional: own reading)       |
| Line 7 citizenship, tax number, document boxes and first document | Stated rule                                      |
| Line 7 school or company                                          | Stated rule                                      |
| Signature date                                                    | Stated rule (blank: dated by hand when signed)   |
| Form 540 line 10 "no id", "Died", count                           | Stated rule; the leave-off case is decision A154 |

No field has a published example with numbers: the form has no amounts.
