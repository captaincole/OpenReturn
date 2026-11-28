# FTB 3568: open points

FTB 3568 identifies a dependent who has no SSN and no ITIN, so that Form 540
(or 540NR) line 10 can claim the $475 dependent exemption credit for that
person. The form has no amounts. The form and its instructions publish no
example. Each point below is a default the engine applies. One point with two
texts in conflict is a decision (row A139 in `docs/rule-decisions.md`).

## Decided (see the DECISION comment in `state/ca/540/exemptions.ts`)

- **A dependent with no number whom the form cannot identify.** Line 2a "No" or
  line 2b "Yes" means "you do not qualify to use this form, and you must use an
  ITIN or SSN" (`ca-3568-inst-2025::sec::line-2a::b01`, `::line-2b::b01`).
  Form 540 says the dependents must be "the same persons you listed as
  dependents on your federal income tax return"
  (`ca-540-inst-2025::sec::line-10-dependent-exemptions::b01`). Line 10 leaves
  the dependent off until an ITIN or SSN is recorded: $475 for each.

## Defaults

- **The answers wait, the credit stays.** While a dependent's FTB 3568 answers
  are missing, the form files and asks for them, and line 10 still counts the
  dependent. Its SSN cell stays blank until lines 2a and 2b are answered. No
  dollars change once the answers are in.
- **The explicit decision `decisions.scope.must_file_3568` false** keeps the
  form off. Line 10 still writes "no id" and counts the dependent. Source:
  none; the decision wins for the form, as on every form. It can change $475
  if the form is not attached.
- **Line 5, the U.S. mailing address.** "Enter your dependent's complete
  mailing address on this line" (`::line-5::b01`). A dependent who lives in
  Mexico or Canada may have none. Default: optional; blank when not stated.
  No dollars.
- **Line 3, State and Province.** Both are optional. The form gives a
  2-letter "State" box and a "Province" box. Default: each prints as stated.
  The scenario puts a Mexican state (Baja California) in Province. No dollars.
- **Line 4.** Blank when the birth name is the same as line 3, case and spaces
  aside (`::line-4::b01`). No dollars.
- **Line 7, the documents.** Each document attached checks its box; issuer,
  number and expiration date come from the first one (`::line-7::b01`). The
  separate sheet for the other documents (`::line-7::b02`) is not written:
  the engine writes no statements. No dollars.
- **The documentation rules are not checked.** The engine does not test that a
  document has a photograph (under 14, or under 18 for a student, need none),
  that a birth certificate is attached for a dependent under 18 with no
  passport, that medical records are for a child under 6 or school records for
  a dependent under 24, or that a document is not expired on the filing date
  (`::c-supporting-documentation-requirements::b01`,
  `::supporting-documentation::b01` to `::b03`). The engine does not know the
  filing date. Cade checks them with the taxpayer. The FTB can deny the credit
  when they fail.
- **Line 7's last row: school or company.** One row for either. Default: one
  stated answer. No dollars.
- **The signature date is unsupported.** "The taxpayer completing this form
  and claiming the dependent exemption credit is required to sign and date"
  (`::company::b01`). No fact holds the date it is signed, as on Form 540.
- **A child born and died in 2025** with no SSN or ITIN gets "Died" on line 10
  and no FTB 3568 (`ca-540-inst-2025::sec::line-10-dependent-exemptions::b04`).
- **Copies.** One form per dependent, in the order the dependent facts were
  recorded (`::b-who-completes-this-form::b01`).
- **Form 540 2EZ.** The form files with a 540 2EZ decision too, but Form 540
  2EZ has no rules, so its line 8 does not print "no id".
- **The federal return.** The federal Dependents table still lists a
  dependent with no number, with a blank SSN. Form 540 says the California
  list "may not match" the federal one when FTB 3568 is filed
  (`ca-540-inst-2025::sec::line-10-dependent-exemptions::b01`). Whether the
  federal return lists such a person is a federal question; this form does
  not change it.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header (year, name, SSN) | Stated rule |
| Part I, lines 1, 2a, 2b, and who files | Stated rule |
| Line 3 name, date of birth, sex, country of birth | Stated rule |
| Line 3 place of birth (optional) | Own reading (State or Province) |
| Line 4 name at birth | Stated rule |
| Lines 5 and 6 addresses | Stated rule (line 5 optional: own reading) |
| Line 7 citizenship, tax number, document boxes and first document | Stated rule |
| Line 7 school or company | Stated rule |
| Signature date | Unsupported |
| Form 540 line 10 "no id", "Died", count | Stated rule; the leave-off case is decision A139 |

No field has a published example with numbers: the form has no amounts.
