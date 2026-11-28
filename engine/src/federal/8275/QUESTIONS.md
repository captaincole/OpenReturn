# Form 8275 — open questions

Form 8275 computes no tax. No item below changes a tax amount. Sources: `irs-8275-inst-2025` (Rev. October 2024) and the form face `irs-8275-face-2025`.

1. **Who files is the taxpayer's choice.** "Form 8275 is used by taxpayers and tax return preparers to disclose items or positions ... that are not otherwise adequately disclosed" (`general-instructions::b01`). A revenue procedure lists items that are adequately disclosed without the form (`who-should-file::b01`, the Schedule A example in `b02`). Default: each disclosure statement fact files one form. The engine does not test the revenue procedure. No dollars.
2. **Column (a) is optional.** "If you are disclosing a position contrary to a rule ... you must identify the rule in column (a)" (`part-i::b01`). The fact does not say whether a position is contrary to a rule. Default: column (a) prints when stated, and its absence is not a missing answer. No dollars.
3. **Items after line 6.** "Use Part IV ... Include the corresponding part and line number from page 1" (`specific-instructions::b01`). Page 1 has six lines. Default: a seventh item is "Part I, line 7" and "Part II, line 7" in Part IV, with the column letters of Part I. Part IV lists Part I paragraphs first, then Part II paragraphs. No dollars.
4. **A continuation sheet.** "You can use a continuation sheet(s) if you need additional space" (`specific-instructions::b01`). The engine writes no attached sheet. Default: text that needs more than 27 Part IV rows makes every Part IV row a gap. Parts I and II still print. No dollars.
5. **What fits in a column.** The instructions give no width. Default: the widths in `lines.ts`, measured from the PDF widgets (8-point font; the one-line columns at 6 points, which the renderer shrinks to). A longer text prints "See Part IV" in columns (a), (b) and (d), and "IV" in column (e) (3 characters). Column (c) and Part II continue in Part IV with the word "continued". No dollars.
6. **Column (f) from a line of the return.** "Enter ... the amount of the item(s) in column (f)" (`part-i::b01`). Default: an item that is a whole line names that line (`amountField`), and the form reads it, so the amount has one source. A named line with no amount on the return is a gap. An item that is part of a line states its amount. A stated amount rounds to whole dollars; a negative amount prints with a minus sign in column (f) and in parentheses in Part IV. The printed amount only; no tax changes.
7. **A pass-through item names itself.** "If any item you disclose is from a pass-through entity, you must identify the item as such" (`part-i::b01`). Default: column (b) prints the stated text; the engine does not add words to it. No dollars.
8. **One form for each entity.** "You must complete and file a separate Form 8275 for items reported by each entity" and "for each foreign entity" (`how-to-file::b01`). Default: the taxpayer groups the items into statements; the engine does not check that a statement's items come from its entity. No dollars.
9. **The identifying numbers.** The header's number is the first SSN of the return, also on a joint return. Part III line 2 and the foreign entity's number are EINs: 9 digits, printed with the dash. A Part III number that is not 9 digits is a missing answer. No dollars.
10. **Part III line 4.** "If the pass-through entity filed its return electronically using e-file, enter 'e-file' on line 4" (`line-4::b01`). Default: the fact's `efiled` true prints "e-file"; otherwise the stated service center. No dollars.
11. **Carryovers and recurring items.** "Carryover items must be disclosed for the tax year in which they originated ... if you disclose items of a recurring nature ... you must file Form 8275 for each tax year" (`how-to-file::b01`). The engine does not test it: the taxpayer states each year's statement. No dollars.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header: name, identifying number | stated rule (the return's header) |
| Header: foreign entity name, EIN, reference ID | stated rule (stated answers) |
| Part I columns (a) to (e), rows 1 to 6 | stated rule; widths are own reading (item 5) |
| Part I column (f) | stated rule; reading a named line is own reading (item 6) |
| Part II rows | stated rule; widths are own reading |
| Part III lines 1 to 4 | stated rule (line 4: `line-4::b01`) |
| Part IV rows | stated rule; numbering and order are own reading (item 3); more than 27 rows unsupported (item 4) |

No published example with numbers exists for this form.

## Proposals for a discussion

- **One text layout for every form.** Form 8833 (`federal/8833/lines.ts`) and Form 8275 (`federal/8275/lines.ts`) each wrap words into rows of a set width. A shared module (`render/textRows.ts` or similar) with one `wrapRows(text, widthOf)` would serve both and the next disclosure forms (8275-R, 8886). This changes another form's structure, so it waits for a person.
- **Continuation sheets.** An attached statement page would let Part IV overflow print instead of being a gap. That is a new output kind for the engine (like the statements that Form 8824 also does not write).
