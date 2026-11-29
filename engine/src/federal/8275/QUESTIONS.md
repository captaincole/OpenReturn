# Form 8275 — open questions

Form 8275 computes no tax. No item below changes a tax amount. Sources: `irs-8275-inst-2025` (Rev. October 2024) and the form face `irs-8275-face-2025`. The items sit under three headings: two texts that conflict (decided, with a `DECISION` comment and a row in `docs/rule-decisions.md`), work that could be done now (done, or why not), and changes to a pattern of the repository.

## Two texts conflict

None. No two official texts point different ways on a line of this form. The nearest case is item 12 (cents in column (f)): the Form 1040 instructions allow cents or whole dollars, and the engine applies the repository's whole-dollar rule (`CLAUDE.md`, "Whole-dollar rounding convention"), so there is no new choice to record.

## Should we do this now

1. **Who files is the taxpayer's choice.** "Form 8275 is used by taxpayers and tax return preparers to disclose items or positions ... that are not otherwise adequately disclosed" (`general-instructions::b01`). A revenue procedure lists items that are adequately disclosed without the form (`who-should-file::b01`, the Schedule A example in `b02`). Done: each disclosure statement fact files one form. Not now: a test of the revenue procedure, because whether to disclose is the taxpayer's choice and the procedure is not in the corpus. No dollars.
2. **Column (a) is optional.** "If you are disclosing a position contrary to a rule ... you must identify the rule in column (a)" (`part-i::b01`). The fact does not say whether a position is contrary to a rule. Done: column (a) prints when stated, and its absence is not a missing answer. No dollars.
3. **Items after line 6.** "Use Part IV ... Include the corresponding part and line number from page 1" (`specific-instructions::b01`). Page 1 has six lines. Done: a seventh item is "Part I, line 7" and "Part II, line 7" in Part IV, with the column letters of Part I. Part IV lists Part I paragraphs first, then Part II paragraphs. No dollars.
4. **What fits in a column.** The instructions give no width. Done: the widths in `lines.ts`, measured from the PDF widgets (8-point font; the one-line columns at 6 points, which the renderer shrinks to). A longer text prints "See Part IV" in columns (a), (b) and (d), and "IV" in column (e) (3 characters). Column (c) and Part II continue in Part IV with the word "continued". No dollars.
5. **Column (f) from a line of the return.** "Enter ... the amount of the item(s) in column (f)" (`part-i::b01`). Done: an item that is a whole line names that line (`amountField`), and the form reads it, so the amount has one source. A named line with no amount on the return is a gap. An item that is part of a line states its amount. A stated amount rounds to whole dollars; a negative amount prints with a minus sign in column (f) and in parentheses in Part IV. The printed amount only; no tax changes.
6. **A pass-through item names itself.** "If any item you disclose is from a pass-through entity, you must identify the item as such" (`part-i::b01`). Done: column (b) prints the stated text; the engine does not add words to it. No dollars.
7. **One form for each entity.** "You must complete and file a separate Form 8275 for items reported by each entity" and "for each foreign entity" (`how-to-file::b01`). Done: the taxpayer groups the items into statements, one form each. Not now: a check that a statement's items come from its entity, because no item fact links to the K-1 or 1099 it came from. No dollars.
8. **The identifying numbers.** Done: the header's number is the first SSN of the return, also on a joint return. Part III line 2 and the foreign entity's number are EINs: 9 digits, printed with the dash. A Part III number that is not 9 digits is a missing answer. No dollars.
9. **Part III line 4.** "If the pass-through entity filed its return electronically using e-file, enter 'e-file' on line 4" (`line-4::b01`). Done: the fact's `efiled` true prints "e-file"; otherwise the stated service center. No dollars.
10. **Carryovers and recurring items.** "Carryover items must be disclosed for the tax year in which they originated ... if you disclose items of a recurring nature ... you must file Form 8275 for each tax year" (`how-to-file::b01`). Not now: the engine sees one year, so the taxpayer states each year's statement. No dollars.
11. **More than six items.** Done: Part IV holds them (item 3), up to its 27 rows. Not a second Form 8275: the instructions send the overflow to Part IV and a continuation sheet (`specific-instructions::b01`), not to another copy of the form. Past 27 rows, see "Pattern change". No dollars.
12. **Cents in column (f).** The Form 8275 instructions say nothing about cents; column (f) is only "the amount of the item(s)" (`part-i::b01`). Done: a stated amount rounds by the Form 1040 rule, "drop amounts under 50 cents and increase amounts from 50 to 99 cents to the next dollar" (`irs-1040-inst-2025::sec::rounding-off-to-whole::b01`), the rule every engine form follows. That block also says "You can round off cents", so a preparer may print cents. The blind fill used the same rule ($2,400.40 → $2,400; $999.50 → $1,000). The printed amount only; no tax changes.
13. **A stated amount next to a named line.** Done: when an item names a line (`amountField`) and also states an amount, the engine prints the line's amount and does not read the stated one. The instructions do not cover a stated figure that differs from the line. The blind fill made the same choice ($1,234 from Form 1040 line 2b, not a stated $50). A named line that is blank is a gap, not 0; the blind fill also left it blank. The printed amount only; no tax changes.

## Pattern change

14. **A continuation sheet.** "You can use a continuation sheet(s) if you need additional space" (`specific-instructions::b01`). Before: text that needs more than 27 Part IV rows makes every Part IV row a gap, and Parts I and II still print. After: the engine writes an attached statement page (name, identifying number, the rest of Part IV), a new output kind like the statements that Form 8824 also does not write.
15. **One text layout for every form.** Before: Form 8833 (`federal/8833/lines.ts`) and Form 8275 (`federal/8275/lines.ts`) each wrap words into rows of a set width. After: one shared `wrapRows(text, widthOf)` module (`render/textRows.ts` or similar) serves both and the next disclosure forms (8275-R, 8886).

### Proposals for a discussion

- Items 14 and 15. Each changes the structure of another part of the engine (a new output kind; another form's layout code), so each waits for a person.

## Second opinions

- **PolicyEngine-US 2.154.4 (commit 8769cc7).** It does not model Form 8275: a search of `variables/gov/irs` and `parameters/gov/irs` for "8275", "disclosure statement", "accuracy-related" and "6662" finds nothing. It computes no penalty and fills no forms, so it has no constant or formula to compare. Not compared.
- **Other reference implementations.** The repo names no other checkout (IRS Direct File tax logic is not in the repo). Not compared.
- **Blind fill (2026-11-28).** A preparer filled 14 cases from the blank form and the instructions only. Every field matched the engine: no dollar difference and no blank-against-0 difference.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header: name, identifying number | stated rule (the return's header) |
| Header: foreign entity name, EIN, reference ID | stated rule (stated answers) |
| Part I columns (a) to (e), rows 1 to 6 | stated rule; widths are own reading (item 4) |
| Part I column (f) | stated rule; reading a named line is own reading (item 5) |
| Part II rows | stated rule; widths are own reading |
| Part III lines 1 to 4 | stated rule (line 4: `line-4::b01`) |
| Part IV rows | stated rule; numbering and order are own reading (item 3); more than 27 rows unsupported (item 14) |

No published example with numbers exists for this form.
