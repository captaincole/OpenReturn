# Form 8275-R — open questions

The form computes no amount. Each item below is a reading of the layout or of an input. None changes a tax amount.

## Two texts conflict

None. No two official texts point different ways on this form, so there is no `DECISION` comment and no row in `docs/rule-decisions.md`.

## Should we do this now

### 1. An item past line 6

- Text: "Use Part IV on page 2 if you need more space for Parts I and/or II. Include the corresponding part and line number from page 1. You can use a continuation sheet(s) if you need additional space" (`irs-8275r-inst-2025::sec::specific-instructions::b01`).
- The doubt: page 1 prints six lines. The text does not say where a seventh item goes, or whether it needs a second Form 8275-R.
- Default: Part IV holds it as "Part I, line 7: (a) ...; (b) ...; (c) ...; (d) ...; (e) ...; (f) ..." and "Part II, line 7: ...". The numbers continue after 6.
- Dollars: none.
- Done.

### 2. More than Part IV holds

- Text: the same block: "You can use a continuation sheet(s)".
- Default: the engine writes no continuation sheet. When Part IV needs more than 28 rows, every Part IV row is a gap with the number of rows needed. Parts I and II still print.
- Dollars: none.
- Not now: a continuation sheet is a page with no official form, and the engine prints only official forms; a second Form 8275-R is not what the text asks for.

### 3. Column (f) reads a line that is blank

- Text: "the amount of the item(s) in column (f)" (`part-i::b02`).
- The doubt: an item names an engine line (`amountFieldId`), and that line is blank, or blank because its own case is a gap. A form binding cannot tell the two apart.
- Default: column (f) is blank. A gap on the named line leaves column (f), and a Part IV row that holds the item, blank behind it (`gapsOnRead.ts`). A name that is not an engine line, a line that holds text, or a line of a form that is not on this return (law audit 8275-r-F3) is a gap on column (f).
- Dollars: none.
- Done.

### 4. A column (a), (b), (d) or (e) text longer than its box

- Text: the Part IV block above. Columns (a), (b), (d) and (e) are one row each, and their widgets hold 19, 12, 10 and 4 characters. A longer text loses its punctuation when the PDF is filled ("1.163-9T(b)(2)(i)(A)" printed as "11639Tb2iA").
- Default: the whole text goes to Part IV as "Part I, line 1, column (a): ...". The box prints "See Part IV" in columns (a) and (b); columns (d) and (e) are too narrow for it and print the words that fit. Column (c) prints two rows and continues the rest in Part IV, because it is prose.
- Dollars: none.
- Done.

### 5. "Identify the item as such"

- Text: "If any item you disclose is from a pass-through entity, you must identify the item as such" (`part-i::b01`).
- Default: the stated texts of columns (b) and (c) do it ("Pass-through item from ..."). The engine adds no words.
- Dollars: none.
- Done.

### 6. One form for each entity

- Text: "you must complete and file a separate Form 8275-R for items reported by each entity", and one "for each foreign entity" (`how-to-file::b01`).
- Default: each fact is one form, so the taxpayer records one fact for each entity. The engine does not check that two facts name different entities.
- Dollars: none.
- Not now: the check would compare free text (entity names), and a wrong match would merge or split forms with no warning.

### 7. The foreign entity's EIN and reference ID

- Text: "Employer identification number, if any" (`irs-8275r-face-2025::sec::face-header::b01`); "enter on Form 8275-R the same reference ID number for the foreign entity that is entered on the information return" (`specific-instructions::b01`).
- Default: only the name is required. The EIN and the reference ID print when stated.
- Dollars: none.
- Done.

### 8. Part III lines 1 to 3

- Text: the instructions have no text for lines 1 to 3 (`part-iii` holds no block). The form face names them (`face-part-iii::b01`).
- Default: line 1 is the stated name above the stated address; line 2 the stated number; line 3 the stated first and last days, split into month, day and year.
- Dollars: none.
- Done.

### 9. Column widths

- The rows of column (c), Part II and Part IV have no maxLength. The engine counts about 4.44 points a character at the 8-point font (47, 118 and 121 characters). The rendered PDF of the selande scenario shows room to spare.
- Dollars: none.
- Done.

### 10. The sign of a loss in column (f)

- Text: "the amount of the item(s) in column (f)" (`part-i::b02`).
- The doubt: the text does not say whether a loss or an exclusion prints as a negative amount. The blind fill read it as the amount at the location in columns (d) and (e): a loss in the loss column of Schedule E line 28 prints positive, a negative Schedule 1 line 8z amount prints negative.
- Default: column (f) prints the stated amount with its stated sign, or the named engine line's value as the engine holds it. The engine does not change a sign.
- Dollars: the printed amount only (9,800 or −9,800 for one loss); no tax changes.
- Done.

### 11. An item whose amount is not known yet

- Text: the disclosure must "apprise the IRS of the identity of the item, its amount, and the nature of the controversy" (`part-ii::b01`, `part-ii::b02`).
- Default: an item with no stated amount and no named line leaves column (f) blank and lists `items[n].amount` as a missing input, so the return waits. No amount is made up.
- Dollars: the printed amount only; no tax changes.
- Done.

### 12. Which form is first

- Text: "you must complete and file a separate Form 8275-R for items reported by each entity" (`how-to-file::b01`). No order is given.
- Default: the forms follow the order of their facts. The blind fill put the taxpayer's own items first; the engine does the same when that fact is recorded first.
- Dollars: none.
- Done.

### 13. A named line on a form that prints more than one copy

- Text: "the amount of the item(s) in column (f)" (`part-i::b02`).
- The doubt: a field id names the first copy of a form. Schedule C prints one copy for each business, and Schedule E more than one copy past four K-1s. While the engine evaluates the return, a binding sees only the first copy, so `schedule-c.0.line.16b` reads the first business's line 16b.
- Default: `amountFieldId` reads the first copy. An item on a later copy (the second business) states its amount instead. The fact kind says so (`facts/kinds/regulationDisclosure.ts`).
- Dollars: the printed amount only, and only when an item names a line of a later copy; no tax changes.
- Not now: the binding cannot ask how many copies a form prints without importing the form registry, which imports this form (an import circle). See "Proposals for a discussion".

## Pattern change

- **A stated answer that names an engine line.** Before, every stated answer held a value (an amount, a text, a box), and no fact named an engine field. After, an item of a regulation disclosure can hold `amountFieldId`, the full field id of a line the engine computes ("schedule-c.0.line.16b"), and column (f) reads that line, so the disclosure always shows the return's own number; Cade must know the field id to record it.

## Proposals for a discussion

- **Read a named copy of another form.** A binding could ask the engine for one copy of another form ("Schedule C, the copy for business varrowmere-data, line 16b"), through a lookup that the form registry hands to each form when it registers. Then column (f) could read a line of the second business, and other forms that sum or pick from copies could use the same lookup.

## Second opinions

- **Blind fill (2026-11-28).** A preparer filled 14 cases by hand from the blank form and `irs-8275r-inst-2025`, `irs-8275r-face-2025`. Every value matched the engine: the number of forms, column (f) lines 1 to 6, the first Part IV amount and Part III. No blank-against-0 difference and no dollar difference. The blind doubts that touch a printed amount are items 10 and 11 above.
- **PolicyEngine-US 2.154.4 (commit 8769cc75bc).** It does not model Form 8275-R or any disclosure statement: a search of its IRS variables and parameters for "8275", "disclosure statement", "contrary to regulation" and section 6662 found nothing. The form computes no tax, so there is no constant or formula to compare.
- **Other projects.** The repository names no other reference implementation that fills this form, so no other project was compared.
- **Page check (2026-11-28).** Both copies of the selande scenario were rendered and read page by page; each printed value matched a hand reading of the facts and the instructions (`.scratch/page-check.md`, not committed).

## Confidence by field group

| Field group                             | Confidence                                                               |
| --------------------------------------- | ------------------------------------------------------------------------ |
| Header: name, identifying number        | stated rule (the return's names and SSN)                                 |
| Header: foreign entity lines            | stated rule (stated answers)                                             |
| Part I columns (a) to (e), lines 1 to 6 | stated rule; the overflow to Part IV is own reading (items 1, 4)         |
| Part I column (f)                       | stated rule; the read of an engine line is own reading (items 3, 10, 13) |
| Part II, lines 1 to 6                   | stated rule; three rows each, the rest in Part IV                        |
| Part III                                | stated rule (face labels; line 4 from `line-4::b01`)                     |
| Part IV                                 | own reading of `specific-instructions::b01` (items 1, 2, 4)              |

No field is unsupported in general. Each content line is a gap only when the decision files the form with no disclosure, when Part IV overflows (item 2), or when column (f) names something that is not an engine line (item 3). No published example with numbers exists for this form.
