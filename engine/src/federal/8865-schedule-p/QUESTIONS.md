# Questions: Schedule P (Form 8865)

Schedule P is an information schedule. It sends no amount to another form.

## What the engine reads

- `foreign_partnership.<slug>`: the partnership and the filer's category (`facts/kinds/foreignPartnership.ts`). The header comes from it.
- `foreign_partnership.<slug>.schedule_p`: the rows of Parts I to III and the filer's notes (`facts/kinds/foreignPartnershipScheduleP.ts`). A Category 4 filer needs it; without it the rows are blank and the key is a missing input.

## Two texts conflict

1. **8865-schedule-p-1, the rate of a foreign fair market value.** The day's H.10 rate of column (b), not Form 8865's yearly average. See `DECISIONS.md`.

No statute text was read; nothing for `docs/law-findings.md`.

## Should we do this now

Each item is a doubt with no conflicting text. None changes a dollar on a return line.

1. **Category 4 is Form 8865's stated answer.** Done as stated: `section6046AEvent` on the partnership fact decides who files Schedule P. Not now: testing the rows against the 10% rules needs "the person's direct interest when the person last had a reportable event" (`irs-8865-inst-2025::sec::schedule-k-partners-distributive-share-items::b03`), an event from an earlier year that no fact holds (see "Pattern change").
2. **A Schedule P fact with no Category 4 filer.** Done: it files a copy whose fields are unsupported, naming the disagreement, so the answers are never dropped.
3. **A withdrawal.** Done: column (a) stays blank, "Unless you disposed of the interest by withdrawing ... enter the name" (`part-ii-5::b01`). No Part IV line explains it, because the text asks for none.
4. **The gain or loss in Part IV.** Done: stated in dollars on the Schedule P fact and printed only in Part IV ("state the amount of gain or loss in Part IV", `part-ii-5::b02`). The sale reaches Form 8949, Schedule D or Form 4797 through its own facts; this fact is never a second source. The line is written only when a gain or loss was recognized ("If you recognized gain or loss on the disposition", `part-ii-5::b02`): a stated 0, or no answer, writes no line. A filer who wants to say why none was recognized adds a note.
5. **The section 1.751-1(a)(3) answer.** Done: one Part IV line for each disposition, "is required" or "is not required" (`part-ii-5::b01`).
6. **"See Below".** Done: a percentage whose four parts differ prints "See Below", and Part IV prints the four parts with the part, row and column (`part-i-5::b03`). Four equal parts print as one percentage.
7. **Part IV order.** Done: Part I rows, then the Part I notes; then Part II; then Part III.
8. **Rows beyond the face.** Done as a named gap: "If the information required in a given section exceeds the space provided ..., attach a separate statement(s)" (`specific-instructions::b01`). With 4 rows in a part, rows 1 and 2 print and row 3 is a named gap; with 11 Part IV lines, lines 1 to 9 print and line 10 is a named gap. Part IV writes lines only for rows that print. Not now as extra copies: each part and Part IV overflow on their own, and a note names a row number, so a second page would renumber the notes (see "Pattern change").
9. **The date.** Done: column (b) prints the stated date; for a series of transactions, the date completed (`part-i-5::b02`). Not now: a check that the date falls in 2025 is a fact check that no other form makes.
10. **Basis rounding.** Done: columns (c) and (d) round to the whole dollar (the whole-dollar rule).
11. **The scenario bryne.** Done: his purchase of 15% makes him a Category 4 filer, so his return now files Schedule P. His Schedule P fact (one Part I row) was added, and Schedule P is in his list of tested forms. His other values do not change.

## Pattern change

### Proposals for a discussion

- **Form 8865 line A from Schedule P's rows.** Before: Category 4 is a stated answer on the partnership fact, and Schedule P's rows are a second statement of the same events. After: with the filer's direct interest at the last reportable event as a fact, Form 8865 computes Category 4 from the rows (`schedule-k-partners-distributive-share-items::b03` to `::b05`); it changes Form 8865's categories, so a person decides.
- **Attached statements.** Before: rows beyond the face are a named gap on the last row. After: a statement page in the form's format prints the rest (the same proposal as Form 8865's).

## Second opinions

- No published example fills Schedule P with numbers (instructions, corpus search). The tests use the stated rules and the Partner A example of `exceptions-to-filing::b06`.
- **PolicyEngine-US 2.155.1** (commit c44636b2b7, `variables/gov/irs` and `parameters/gov/irs`): it does not model Form 8865, section 6046A or a disposition of a partnership interest (no match for 8865, 6046, foreign partnership or section 741). Nothing to compare.
- **IRS Direct File**: not checked. It files simple returns and has no Form 8865 or Schedule P.
- **Blind fill** (14 cases, from the blank form and the instructions only): every column (c) to (f), the gain or loss, and who files agreed. Two Part IV line counts differed: the engine wrote a "no gain or loss recognized" line for a disposition with none recognized. The text asks for the line only "If you recognized gain or loss" (`part-ii-5::b02`), so the engine now writes none (doubt 4). The blind preparer's other doubts change no dollars: one Part IV line for each column that prints "See Below" (the engine does the same), the section 1.751-1(a)(3) answer on every disposition, "required" or "not required" (the same), and a second disposition measured from the first (Category 4 is a stated answer, doubt 1).

## Confidence by field group

| Field group                                     | Confidence                                                     |
| ----------------------------------------------- | -------------------------------------------------------------- |
| Who files (Category 4, the Partner A exception) | Published example (Partner A, without amounts) and stated rule |
| Header                                          | Stated rule                                                    |
| Columns (a), (b), (d), (e), (f)                 | Stated rule                                                    |
| Column (c) in a foreign currency                | Own reading (decision 8865-schedule-p-1)                       |
| Part IV lines                                   | Stated rule; own reading for the wording and order             |
| Rows beyond the face                            | Unsupported (no attached statement)                            |
