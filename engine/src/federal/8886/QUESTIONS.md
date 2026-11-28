# Form 8886 — open questions

Form 8886 discloses a reportable transaction. It computes no tax. Every content line is a stated answer of one `reportable_transaction.<slug>` fact (`facts/kinds/reportableTransaction.ts`). The header comes from the return. One form files for each fact, numbered in item A.

Sources: `irs-8886-inst-2025` (Rev. October 2022) and the form face `irs-8886-face-2025` (Rev. December 2019). The instructions have no worked example with tax amounts.

## Doubts

Each item keeps its number, because the code names items by number. The items are sorted under three headings.

### Two texts conflict

Each is decided by the author, with a `DECISION` comment in the code and a row in `docs/rule-decisions.md`.

- **Item 1. Line 8: who is listed. DECISION A157 in `docs/rule-decisions.md`, comment in `factsAndParties.ts`.** The face lists parties "that are tax-exempt, foreign, or related" (`irs-8886-face-2025::sec::face-page-2::b02`). The instructions say "List all individuals involved in the transaction" (`irs-8886-inst-2025::sec::line-8::b01`). The engine prints every party the taxpayer names. A party with no box checked prints with all three boxes blank. No dollars change.
- **Item 6. Line 5c EIN without the hyphen. DECISION A158 in `docs/rule-decisions.md`, comment above `einDigits` in `lines.ts`.** The instruction says "On line 5c, enter the entity's EIN (if known). Use hyphens when entering the EIN" (`irs-8886-inst-2025::sec::line-5::b01`). The official fillable form gives each line 5c box at most 9 characters, while the header, line 6 and line 8 identifying number boxes take 11. The engine prints the nine digits: "88-0001234" prints 880001234. The fact keeps only an EIN with nine digits (`facts/kinds/reportableTransaction.ts`), so any other value leaves the box blank. No dollars change.

### Should we do this now

Each is a default or a reading with no conflicting text. Each is done as written, unless one sentence says why not.

- **Item 2. The header name on a joint return.** The face says "individuals enter last name, first name, middle initial" (`face-page-1::b01`). It does not say how two names are joined. Default: "Merrowind, Vasha K & Oren L" when the spouses share a last name, else "Merrowind, Vasha K & Talvane, Oren". No dollars change. Done.
- **Item 3. Item B form number.** The instruction says "Enter the form number ... (for example, Form 1040)" (`item-b::b01`). Default: the text "Form 1040", as the example prints it. No dollars change. Done.
- **Item 4. Item B amended return and fiscal year.** The engine prepares an original, calendar-year Form 1040. So "No" is checked on every copy, and the year is 2025. A fiscal-year date (`item-b::b01`, MM/DD/YYYY) never prints. No dollars change. Not now: an amended or fiscal-year return is not built, because the engine prepares only an original calendar-year Form 1040.
- **Item 5. Line 4 has no default.** "Enter the number of 'same as or substantially similar' transactions reported on this form" (`face-page-1::b02`). The count is a required stated answer, at least 1. The engine does not assume 1 for a single transaction. No dollars change. Done.
- **Item 8. Line 7b is stated, not read from a line.** Line 7b is "the total anticipated dollar amount of all items checked in line 7a, over the entire anticipated life of the transaction" (`line-7b::b01`). No line of this year's return holds a lifetime total, so the engine reads no Form 1040 or schedule line for it. The same holds for line 7d (`line-7d::b01`). Both are stated and round to the nearest dollar. No dollars change on the return. Done.
- **Item 9. The engine does not judge reportability.** The loss category for an individual starts at a section 165 loss of "$2 million in any single tax year or $4 million in any combination of tax years", or $50,000 in one year for a section 988 loss (`loss-transactions::b01`). The confidential category needs a minimum fee of $50,000 for an individual (`confidential-transactions::b01`). The engine applies none of these tests. A fact is a transaction the taxpayer states, and box 2d is the taxpayer's answer. Cade can use the thresholds to ask the question. No dollars change. Done.
- **Item 10. Item C boxes are stated.** "Initial year filer" means "the first year that you are filing a Form 8886 to disclose this transaction" (`item-c::b01`). That can differ from line 1b: a transaction can become listed later (`designation-as-a-listed::b01`), or a loss can reach the threshold later (`subsequent-loss-transactions::b01`). So the engine does not derive the box from line 1b. No dollars change. Done.
- **Item 11. A box that is not answered is not checked.** The Foreign box of an entity and the three boxes of a party are optional: absent means unchecked. The other answers are required (`specific-instructions::b01`), except the answers marked "if known": line 1c, an EIN, an advisor's number, a party's number and address. No dollars change. Done.
- **Item 12. One return, one set of facts.** "Name(s) shown on return" names the return, not a person. A joint return discloses both spouses' transactions, so the fact has no owner. On a separate return, each spouse's facts belong to that spouse's own return. No dollars change. Done.
- **Item 13. What the engine does not file.** An initial-year filer also sends an exact copy to OTSA (`when-and-how-to-file::b01`). A previously undisclosed listed transaction goes with a cover letter and a "Section 6501(c)(10) Disclosure" header (`previously-undisclosed-listed::b02`). Both are separate filings outside the return. The engine prepares neither. No dollars change. Not now: each is a separate mailing to another IRS office, not a page of the return, and the engine prepares only the return.
- **Item 15. Whole dollars on lines 6, 7b and 7d.** The Form 8886 instructions give no rounding rule. Line 6 asks for "the approximate fees paid" (`line-6::b01`); lines 7b and 7d ask for a "total anticipated dollar amount" (`line-7b::b01`) and "the total of the amounts you paid" (`line-7d::b01`). The face shows "$" with no cents column. Default: round each stated amount to the nearest dollar by the Form 1040 rule ($12,345.49 → 12,345; $999.50 → 1,000). The blind fill chose the same. The printed amount changes by less than $1. Done.

### Pattern change

- **Item 7. No additional sheets.** Lines 5 and 6 and 8 say "Attach additional sheets" (`line-5::b01`, `face-page-1::b02`, `line-8::b01`), and so do the descriptions (`specific-instructions::b02`). The engine writes no attached statement. So a third entity, fee recipient or party makes that whole line unsupported. A description that needs more rows than the paper has (7 for line 7e and 8a, 6 for 8b) makes every row of it unsupported. The rest of the form still prints. No dollars change. Before: a line with more entries than the paper has is unsupported, and the rest of the form prints. After: a shared statement page prints the overflow after the form (see "Proposals for a discussion").
- **Item 14. Lines 1a and 1c with more than one transaction.** "If additional space is needed, write 'See Additional List' and attach a list" (`line-1a::b01`, `line-1c::b01`). The engine prints the stated text as it is, and the renderer shrinks it to fit. It never writes "See Additional List". No dollars change. Before: the stated text prints in the box, made smaller to fit. After: with the shared statement page, a text that does not fit prints "See Additional List" in the box and the full text on the statement.

## Confidence by field group

| Field group                  | Confidence                                                                        |
| ---------------------------- | --------------------------------------------------------------------------------- |
| Header name, number, address | Stated rule (the form face); the joint name is own reading (item 2)               |
| Item A statement numbers     | Stated rule with the instructions' example ("1 of 3")                             |
| Item B                       | Stated rule with the instructions' example; amended "No" is own reading (item 4)  |
| Item C, lines 1a to 4        | Stated rule: stated answers                                                       |
| Line 5 (two entities)        | Stated rule; EIN digits are Decision A158 (item 6); a third entity is unsupported |
| Line 6 (two fee recipients)  | Stated rule; fees round to whole dollars; a third is unsupported                  |
| Line 7a to 7d                | Stated rule: stated answers (item 8)                                              |
| Line 7e rows                 | Stated rule; the row width is own reading; overflow is unsupported                |
| Line 8 (two parties)         | Decision A157; overflow is unsupported                                            |

## Second opinions

- **Blind fill** (2026-11-28, 14 cases, from the blank form and instructions only): every compared line matches the engine, including blank against 0. Its one doubt that moves a printed amount, whole-dollar rounding, is item 15.
- **PolicyEngine-US 2.154.4** (commit `8769cc7`, 2026-11-28): it does not model Form 8886. No variable or parameter under `gov/irs` names a reportable, listed or loss transaction, and the form computes no tax. Nothing to compare.
- **Other projects.** The repository names no other reference implementation that models Form 8886. IRS Direct File (issue #140) is not checked out here, and it does not support this form.

## Proposals for a discussion

- **Attached statements.** Many forms say "attach additional sheets" or "attach a statement" (Form 8886 lines 5, 6, 7e and 8; Form 8833 line 6). The engine makes such a line unsupported. A shared statement page would let these lines print in full: a plain page after the form, with the name and identifying number at the top and the overflow in line order, as `specific-instructions::b02` asks. It is a new layer of the renderer, so it is not built here.
