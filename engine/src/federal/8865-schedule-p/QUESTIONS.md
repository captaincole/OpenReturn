# Questions: Schedule P (Form 8865)

Schedule P is an information schedule. It sends no amount to another form.

## What the engine reads

- `foreign_partnership.<slug>`: the partnership and the filer's category (`facts/kinds/foreignPartnership.ts`). The header comes from it.
- `foreign_partnership.<slug>.schedule_p`: the rows of Parts I to III and the filer's notes (`facts/kinds/foreignPartnershipScheduleP.ts`). A Category 4 filer needs it; without it the rows are blank and the key is a missing input.

## Two texts conflict

1. **8865-schedule-p-1, the rate of a foreign fair market value.** The day's H.10 rate of column (b), not Form 8865's yearly average. See `DECISIONS.md`.

No statute text was read; nothing for `docs/law-findings.md`.

## Doubts with no conflicting text

1. **Category 4 is Form 8865's stated answer.** `section6046AEvent` on the partnership fact decides who files Schedule P. The engine does not test the rows against the 10% rules: "Compared to the person's direct interest when the person last had a reportable event" (`irs-8865-inst-2025::sec::schedule-k-partners-distributive-share-items::b03`) needs an event from an earlier year, which no fact holds. No dollars.
2. **A Schedule P fact with no Category 4 filer.** It files a copy whose fields are unsupported, naming the disagreement, so the answers are never dropped. No dollars.
3. **A withdrawal.** Column (a) stays blank: "Unless you disposed of the interest by withdrawing ... enter the name" (`part-ii-5::b01`). No Part IV line explains it. No dollars.
4. **The gain or loss in Part IV.** Stated in dollars on the Schedule P fact and printed only in Part IV ("state the amount of gain or loss in Part IV", `part-ii-5::b02`). The sale reaches Form 8949, Schedule D or Form 4797 through its own facts; this fact is never a second source. The line is written only when a gain or loss was recognized ("If you recognized gain or loss on the disposition, state the amount", `part-ii-5::b02`): a stated 0, or no answer, writes no line. A filer who wants to say why none was recognized adds a note. No dollars on any return line.
5. **The section 1.751-1(a)(3) answer.** One Part IV line for each disposition, "is required" or "is not required" (`part-ii-5::b01`). No dollars.
6. **"See Below".** A percentage whose four parts differ prints "See Below", and Part IV prints the four parts with the part, row and column (`part-i-5::b03`). Four equal parts print as one percentage. No dollars.
7. **Part IV order.** Part I rows, then the Part I notes; then Part II; then Part III. No dollars.
8. **Rows beyond the face.** "If the information required in a given section exceeds the space provided ..., attach a separate statement(s)" (`specific-instructions::b01`). The engine writes no statement: with 4 rows in a part, rows 1 and 2 print and row 3 is a named gap; with 11 Part IV lines, lines 1 to 9 print and line 10 is a named gap. Part IV writes lines only for rows that print.
9. **The date.** Column (b) prints the stated date; for a series of transactions, the date completed (`part-i-5::b02`). The engine does not check that it falls in 2025.
10. **Basis rounding.** Columns (c) and (d) round to the whole dollar (the whole-dollar rule).

## Proposals for a discussion

- **Form 8865 line A from Schedule P's rows.** Before: Category 4 is a stated answer on the partnership fact, and Schedule P's rows are a second statement of the same events. After: with the filer's direct interest at the last reportable event as a fact, Form 8865 computes Category 4 from the rows (`schedule-k-partners-distributive-share-items::b03` to `::b05`). It changes Form 8865's categories, so a person decides.
- **Attached statements.** Before: rows beyond the face are a named gap. After: a statement page prints the rest (the same proposal as Form 8865's).

## Second opinions

- No published example fills Schedule P with numbers (instructions, corpus search). The tests use the stated rules and the Partner A example of `exceptions-to-filing::b06`.
- **PolicyEngine-US 2.155.1** (commit c44636b2b7, `variables/gov/irs` and `parameters/gov/irs`): it does not model Form 8865, section 6046A or a disposition of a partnership interest (no match for 8865, 6046, foreign partnership or section 741). Nothing to compare.
- **IRS Direct File**: not checked. It files simple returns and has no Form 8865 or Schedule P.
- **Blind fill** (14 cases, from the blank form and the instructions only): every column (c) to (f), the gain or loss, and who files agreed. Two Part IV line counts differed: the engine wrote a "no gain or loss recognized" line for a disposition with none recognized. The text asks for the line only "If you recognized gain or loss" (`part-ii-5::b02`), so the engine now writes none (doubt 4). The blind preparer's other doubts change no dollars: one Part IV line for each column that prints "See Below" (the engine does the same), the section 1.751-1(a)(3) answer on every disposition, "required" or "not required" (the same), and a second disposition measured from the first (Category 4 is a stated answer, doubt 1).

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Who files (Category 4, the Partner A exception) | Published example (Partner A, without amounts) and stated rule |
| Header | Stated rule |
| Columns (a), (b), (d), (e), (f) | Stated rule |
| Column (c) in a foreign currency | Own reading (decision 8865-schedule-p-1) |
| Part IV lines | Stated rule; own reading for the wording and order |
| Rows beyond the face | Unsupported (no attached statement) |
