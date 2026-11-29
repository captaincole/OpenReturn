# Form 8838: open questions

Form 8838 (Rev. December 2012), corpus document `irs-8838-form-2025` (the form and its instructions in one PDF). The form computes no tax. It extends the time the IRS has to assess tax on the gain that a gain recognition agreement defers.

## Doubts

1. **The tax year ends on December 31.** Line 1 asks for "the tax year ended" (`irs-8838-form-2025::sec::face-page-1::b01`). The engine prepares calendar-year 2025 Forms 1040, so it prints December 31 of the transfer year. A fiscal-year individual is not handled. No dollars.
2. **The month is printed as a word.** Line 1's boxes are labeled "month", "day", "year" (`face-page-1::b01`) and give no format. The engine prints "December", "31", "2025". A number ("12") would also be correct. No dollars.
3. **The expiration date is the minimum.** "For at least 8 tax years following the tax year of the transfer" (`line-1::b01`). The engine prints December 31 of the transfer year plus 8, unless the taxpayer states a later date. Decision 8838-1 in `DECISIONS.md`. An earlier stated date is a gap. No dollars.
4. **Long text has no attached statement.** Item 5b has five rows and item 5c three. The declaration mentions "accompanying statements and schedules" (`face-page-1::b03`), but the engine writes no statements. Text that needs more rows makes every row of the item a gap. No dollars.
5. **A transfer in another year is a gap on line 1.** "Attach Form 8838 to the U.S. transferor's income tax return for the tax year the transfer is made" (`how-to-file::b01`). A new agreement or a successor transferor's agreement covers an earlier initial transfer (`line-5::b01`; Regulations section 1.367(a)-8(f)(2) and (k), `cfr-26-2025::sec::s1.367(a)-8::f-2`). The engine does not apply those rules: line 1 is unsupported for a transfer date outside 2025. Item 5 still prints the stated transfer. No dollars.
6. **A partner's agreement is the same fact.** A U.S. person who is "directly or indirectly a partner in a domestic or foreign partnership that transfers property to a foreign corporation" is a United States transferor (`who-must-file::b01`). The fact holds the transfer as stated; the engine does not tell the two cases apart. No dollars.
7. **Section 367(e)(2) liquidations are not for an individual.** Line 1's second rule is for "Domestic liquidating corporations and foreign distributee corporations" (`line-1::b01`). A Form 1040 filer never has one, so the engine has no input for it. No dollars.
8. **The signature block prints nothing.** The catalog has no field for the signatures or dates. The attachments the instructions name (Form 2848 for an agent, Form 56 for a fiduciary, `line-5::b01`, `line-5::b02`) are not produced. No dollars.
9. **A P.O. box is the street fact.** "If the Post Office does not deliver mail to the street address and the transferor has a P.O. box, show the box number instead" (`specific-instructions::b01`). The engine prints the home street address as recorded; a P.O. box prints only if it is recorded there. No dollars.

## Related forms the engine does not have

- **Form 926**, Return by a U.S. Transferor of Property to a Foreign Corporation. A transfer that needs a gain recognition agreement is also reported on Form 926. It is a foreign entity form that comes later; this branch does not touch it.
- **The gain recognition agreement itself.** Form 8838 goes with the agreement, a statement whose contents Regulations section 1.367(a)-8(c)(2) lists (`cfr-26-2025::sec::s1.367(a)-8::c-2-iii`), and with an annual certification each year of the term (1.367(a)-8(g)). The engine writes neither.

## Proposals for a discussion

- **Form 926 and the agreement statement.** One fact of a transfer to a foreign corporation could feed Form 926, the agreement statement and Form 8838. That is a new input family and a new kind of output (a statement with no official form), so it waits for a person.
- **One layout helper for rows of text.** Form 8833 (`federal/8833/lines.ts`) and this form lay words over rows with the same code and different widths. A shared helper with widths as a parameter would serve both. Changing Form 8833 is out of scope here.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header: names, identifying number, spouse's number, address | stated rule (`specific-instructions::b01`, `face-page-1::b01`) |
| Line 1, tax year ended | stated rule (`how-to-file::b01`), own reading for the calendar year (item 1) |
| Line 1, expiration date | stated rule (`line-1::b01`, regulation 1.367(a)-8(f)(1)); the minimum is decision 8838-1 |
| Item 5a, date of transfer | stated answer |
| Items 5b and 5c | stated answers; the row layout is own reading |

There is no published example with numbers for this form.
