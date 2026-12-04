# Form 1310 — open questions

Form 1310 has no amounts. No item below changes a dollar on the return.

## Two texts conflict

- Line B and a court certificate sent to the IRS before (decided, `docs/rule-decisions.md` A179, `lines.ts`). Form 1310 attaches the certificate "even if you have already sent the court certificate to the IRS" (`irs-1310-form-2025::sec::line-b::b01`). Pub. 559 lets an amended return write "Certificate Previously Filed" instead (`irs-pub-559-2025::sec::filing-reminders::b02`). The engine follows the form: the certificate always goes with line B.
- Line C when a court appointed a representative who is not the claimant (decided, A180, `lines.ts`). The instructions use line C only "if there is not a court-appointed or certified personal representative" (`line-c::b01`). The face reads "Person, other than A or B" (`face-part-i::b01`), and Part II line 2a asks whether a court appointed one (`face-part-ii::b01`). The engine follows the face: line C, with 2a Yes. The blind fill chose the same. Both texts agree that this claimant does not get the refund ("the personal representative must file for the refund"), so since the law audit (1310-F5, 2026-12-02) the line C box is a gap with that reason.

## Should we do this now

- A personal representative on the original return. Who Must File: do not file when the original return "has the court certificate showing your appointment attached" (`irs-1310-form-2025::sec::who-must-file::b01`). The 1040 instructions require the certificate (`irs-1040-inst-2025::sec::deposit-refund-into-multiple::b03`). Done: no Form 1310.
- Who is a personal representative. Form 1310: the executor or administrator "as appointed or certified by the court" (`personal-representative::b01`). The 1040 instructions use the word for "anyone who is in charge of the deceased taxpayer's property" (`death-of-a-taxpayer::b01`), but that paragraph says who may sign the return; the 1040's own refund paragraph (`deposit-refund-into-multiple::b03`) agrees with Form 1310. Done: the form's own meaning. A person in charge of the property with no court appointment states `other_person` and files line C.
- A surviving spouse not on a joint return (for example, the decedent's separate return). Line C: "not a surviving spouse requesting reissuance" and no representative (`line-c::b01`); Pub. 559 item 5c says the same (`irs-pub-559-2025::sec::filing-reminders::b03`). Done: line C, unless the spouse received a check in both names: then line A on any return (law audit 1310-F3).
- Line A is filed later, with the voided joint-name check (`line-a::b01`). Done: the engine prints it with the return when the surviving spouse states that the check came, whatever line 35a says (law audit 1310-F2).
- Line B claims on Form 1040-X or Form 843. Done: it files the form whatever line 35a says. Not now: the engine prepares neither form.
- Line C and line 35a (law audit 1310-F1). Done: a return whose claims are all line C files by the form's lines (`whoFilesByLines.ts`): with a refund on line 35a; while line 35a waits, when the form asks an answer of its own; and with a gap on line 35a. An explicit decision is never overridden.
- Line C on an amended return. Not now: the engine prepares no Form 1040-X, so the fact has no field for it.
- Both spouses died: one form for each (`specific-instructions::b01`). Done with the copies spec. A line A or B claim on either copy files the forms (law audit 1310-F4). Not now: a line C copy next to a line B copy with no refund on line 35a still prints. No made-up taxpayer needs it.
- The tax year. Done: "Calendar year 2025"; the other-tax-year spaces stay blank. The engine prepares calendar-year returns, and the final return is for the year of death (`irs-pub-559-2025::sec::final-income-tax-return-for::b01`).
- A surviving spouse who states no claimant block. Done: the name, SSN and home address of the other person on the return. The form does not say.
- A foreign address: "city, province or state, and country" (`foreign-address::b01`). Done: the claimant states the city with its postal code where the country writes it; the engine adds the province or state and the country.
- The date of death prints as stated. Not now: the engine does not check that it is in 2025 or in 2026 before filing; Cade asks the date.
- Part II line 2a or 2b Yes: "the personal representative must file for the refund" (`face-part-ii::b01`). Done: printed as answered, and the line C box is a gap with that reason, so the return is not ready (law audit 1310-F5). Cade should point the user to the representative, whose claim is recorded with `claimantRole: "personal_representative"`.
- Part II line 3 No: "a refund cannot be made until you submit a court certificate ... or other evidence" (`face-part-ii::b01`). Done: printed as answered.
- Line 2b when line 2a is Yes. Done: both boxes blank. The form asks it only after a No.
- The phone. Done: Part III prints the stated phone. The widget keeps the digits only, so it prints 5095550131.
- Form 1040 "Deceased" box and dates (`irs-1040-inst-2025::sec::death-of-a-taxpayer::b01`, `b02`). Done: they read the date of death facts; the spouse's date prints only on a joint return.
- Form 1040 "Filing as surviving spouse" in the signature area (`death-of-a-taxpayer::b02`), and the personal representative's name and address in the address field when no joint return is filed (`irs-pub-559-2025::sec::name-address-and-signature::b01`). Not now: both are Form 1040's signing and address rules, not Form 1310's; each is a small change to Form 1040 for its own pull request.

## Pattern change

None. The date of death and the refund claim are stated answers (`facts/kinds/deceasedTaxpayer.ts`), like other answers with no official document; no new input document, layer or evaluation step.

## Blind fill

A blind preparer filled 14 cases from the blank form and its instructions only (2026-11-28). All 182 boxes matched the engine: no difference, not even blank against 0. The preparer's seven doubts change no dollars; each is an item above.

## Second opinions

- PolicyEngine-US 2.154.4 (commit 8769cc7): no Form 1310 and no claim of a decedent's refund. Its only decedent rules are the estate tax and income in respect of a decedent. Nothing to compare.
- IRS Direct File (commit e365f9f): no Form 1310. It supports a deceased taxpayer only as the spouse on a joint return filed by the surviving spouse (`/inScopeDeceasedSpouse` in `filers.xml`: filing status married filing jointly and widowed in the tax year). That is the case the instructions exempt from Form 1310 (`who-must-file::b01`), and the engine files no form for it either. No disagreement.

## Confidence

| Field group                        | Confidence                                                            |
| ---------------------------------- | --------------------------------------------------------------------- |
| Who files, Part I lines A, B, C    | stated rule (the instructions' examples: line C, Mr. Green, E. Green) |
| Part II lines 1 to 3               | stated rule (the line C example)                                      |
| Decedent name, SSN, date of death  | stated rule                                                           |
| Claimant name, SSN, address        | stated rule; the surviving spouse default is own reading              |
| Tax year spaces                    | own reading                                                           |
| Phone                              | stated rule (optional)                                                |
| Form 1040 "Deceased" box and dates | stated rule                                                           |
