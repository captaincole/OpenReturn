# Form 8838: open questions

Form 8838 (Rev. December 2012), corpus document `irs-8838-form-2025` (the form and its instructions in one PDF). The form computes no tax. It extends the time the IRS has to assess tax on the gain that a gain recognition agreement defers.

## Two texts conflict

1. **The expiration date is the minimum.** "For at least 8 tax years following the tax year of the transfer" (`line-1::b01`) allows any later date; the regulation names the close of the eighth full taxable year (`cfr-26-2025::sec::s1.367(a)-8::f-1`). The engine prints December 31 of the transfer year plus 8, unless the taxpayer states a later date. Decision 8838-1 in `DECISIONS.md`, comment in `lines.ts`. An earlier stated date makes the expiration date a gap; the tax year ended still prints, because it comes from the transfer alone. No dollars.
2. **A transfer in another year files the form, with line 1 a gap.** "Attach Form 8838 to the U.S. transferor’s income tax return for the tax year the transfer is made" (`how-to-file::b01`). A new agreement goes with the return "for the taxable year during which the disposition or event that requires the new gain recognition agreement occurs" (`cfr-26-2025::sec::s1.367(a)-8::d-2-i`), and its item 5 names the earlier initial transfer (`line-5::b01`; Regulations section 1.367(a)-8(f)(2) and (k), `cfr-26-2025::sec::s1.367(a)-8::f-2`). The engine keeps the stated form on the 2025 return and makes line 1 unsupported for a transfer date outside 2025; item 5 still prints the stated transfer. Decision 8838-2 in `DECISIONS.md`, comment in `resolveInfo.ts`. No dollars.

## Should we do this now

1. **The tax year ends on December 31.** Line 1 asks for "the tax year ended" (`irs-8838-form-2025::sec::face-page-1::b01`). The engine prepares calendar-year 2025 Forms 1040, so it prints December 31 of the transfer year. Not now: the engine has no fiscal-year individual anywhere. No dollars.
2. **The month is printed as a word.** Line 1's boxes are labeled "month", "day", "year" (`face-page-1::b01`) and give no format. The engine prints "December", "31", "2025". Done: a number ("12") would also be correct, and nothing asks for a change. No dollars.
3. **Long text has no attached statement.** Item 5b has five rows and item 5c three. The declaration mentions "accompanying statements and schedules" (`face-page-1::b03`), but the engine writes no statements. Text that needs more rows makes every row of the item a gap, with a reason that names the rows needed. Not now: an attached statement is a new kind of output (see "Proposals for a discussion"). More than one agreement already prints one Form 8838 each (`copies` in `spec.ts`). No dollars.
4. **A partner's agreement is the same fact.** A U.S. person who is "directly or indirectly a partner in a domestic or foreign partnership that transfers property to a foreign corporation" is a United States transferor (`who-must-file::b01`). Done: the fact holds the transfer as stated, and the form prints the same lines in both cases. No dollars.
5. **Section 367(e)(2) liquidations are not for an individual.** Line 1's second rule is for "Domestic liquidating corporations and foreign distributee corporations" (`line-1::b01`). Not now: a Form 1040 filer never has one, so the engine has no input for it. No dollars.
6. **The signature block prints nothing.** The catalog has no field for the signatures or dates. The attachments the instructions name (Form 2848 for an agent, Form 56 for a fiduciary, `line-5::b01`, `line-5::b02`) are not produced. Not now: the taxpayer signs the printed form, as on every other form. No dollars.
7. **A P.O. box is the street fact.** "If the Post Office does not deliver mail to the street address and the transferor has a P.O. box, show the box number instead" (`specific-instructions::b01`). Done: the engine prints the home street address as recorded, and a P.O. box prints when it is recorded there, as on Form 1040. No dollars.

## Pattern change

None. The form uses an existing pattern: one stated-answer fact per agreement, and one printed copy per fact.

## Related forms the engine does not have

- **Form 926**, Return by a U.S. Transferor of Property to a Foreign Corporation. A transfer that needs a gain recognition agreement is also reported on Form 926. It is a foreign entity form that comes later; this branch does not touch it.
- **The gain recognition agreement itself.** Form 8838 goes with the agreement, a statement whose contents Regulations section 1.367(a)-8(c)(2) lists (`cfr-26-2025::sec::s1.367(a)-8::c-2-iii`), and with an annual certification each year of the term (1.367(a)-8(g)). The engine writes neither.

## Proposals for a discussion

- **Form 926 and the agreement statement.** One fact of a transfer to a foreign corporation could feed Form 926, the agreement statement and Form 8838. That is a new input family and a new kind of output (a statement with no official form), so it waits for a person.
- **One layout helper for rows of text.** Form 8833 (`federal/8833/lines.ts`) and this form lay words over rows with the same code and different widths. A shared helper with widths as a parameter would serve both. Changing Form 8833 is out of scope here.

## Blind fill (2026-11-28)

A blind preparer filled 13 cases from the form and its instructions only. Eleven cases matched the engine. Two differed, with no dollars on the form:

- **An expiration date before the minimum** (a 2025 transfer, stated date December 31, 2032). The blind fill printed the tax year ended (December 31, 2025); the engine made all six boxes of line 1 gaps. The blind fill is right: the tax year ended is "the tax year the transfer is made" (`how-to-file::b01`), whatever the expiration date. Fixed; unit tests in `lines.test.ts` and `form.test.ts`.
- **A 2024 transfer on the 2025 return.** The blind fill put no form on the return, from `how-to-file::b01`. The engine files it with line 1 a gap (decision 8838-2 above). The engine stays: the taxpayer states that the form files, and a new agreement goes with the return of the year of the event that requires it (`cfr-26-2025::sec::s1.367(a)-8::d-2-i`).

The blind preparer's other doubts match the engine: one form for each agreement, the spouse's number on any joint return, and December 31, 2033 when no date is stated.

## Second opinions

- **PolicyEngine-US** 2.154.4 (commit 8769cc75bc), `variables/gov/irs` and `parameters/gov/irs`: no variable or parameter for Form 8838, a gain recognition agreement, section 367 or an assessment period. It does not model the form, so nothing was compared.
- **IRS Direct File** (issue #140): no checkout in the repo, and Direct File does not cover transfers to a foreign corporation. Not compared.

## Confidence

| Field group                                                 | Confidence                                                                               |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Header: names, identifying number, spouse's number, address | stated rule (`specific-instructions::b01`, `face-page-1::b01`)                           |
| Line 1, tax year ended                                      | stated rule (`how-to-file::b01`), own reading for the calendar year (doubt 1)            |
| Line 1, expiration date                                     | stated rule (`line-1::b01`, regulation 1.367(a)-8(f)(1)); the minimum is decision 8838-1 |
| Item 5a, date of transfer                                   | stated answer                                                                            |
| Items 5b and 5c                                             | stated answers; the row layout is own reading                                            |

There is no published example with numbers for this form.
