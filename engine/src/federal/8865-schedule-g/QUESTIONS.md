# Questions: Schedule G (Form 8865)

Schedule G is an information statement. It sends no amount to another form. A gain the U.S. transferor recognizes (Part II columns (d) and (e), and the sale of part of an interest behind column 7(d)) is reported where a sale is reported, from its own facts (Form 4797, Form 8949). Remedial income reaches Form 1040 only through the partner's Schedule K-1 fact. Schedule G only prints these amounts; it is never a second source.

## What the engine reads

- `foreign_partnership.<slug>`: Form 8865's fact. It decides who needs the schedule and prints the header (filer, partnership name, EIN, reference ID).
- `foreign_partnership.<slug>.schedule_g`: this form's answers (`facts/kinds/foreignPartnershipScheduleG.ts`), in U.S. dollars. A property's optional `id` is not printed: Schedule H names the property by it (below).

## Two texts conflict

Each is decided by the author, with a `DECISION` comment and a row in `DECISIONS.md`.

1. **8865-schedule-g-1, Part II column (b).** The regulations' definition: the book-tax difference decrease, not (a) less (c). Example 6: $560 million, not $584 million.
2. **8865-schedule-g-2, which properties Part I lists.** The reportable section 721(c) properties only, as the instructions say; line 6a's "include each contributed property" is not followed for property without the method.

No statute text disagrees with the instructions here; nothing for `docs/law-findings.md`.

## Should we do this now

Each is a default the engine applies, with no conflicting text. All are done; "Dollars" says whether it changes a printed amount.

1. **Amounts in U.S. dollars.** Done. Form 8865's fact holds the partnership's amounts in its functional currency. Schedule G's amounts are the transferor's U.S. tax amounts, so the fact states them in dollars: "All amounts must be stated in U.S. dollars" (`irs-8865-inst-2025::sec::specific-instructions::b01`). No translation. Dollars: no.
2. **Part II has no line 4a.** Done. The instructions say "On line 4a, provide the total amounts in each column for all reportable section 721(c) property" (`irs-8865-inst-2025::sec::part-ii::b01`). Part II prints a "Total" row, with the note that it includes the attached statement. The engine fills "Total" with every property. Dollars: no.
3. **"column 5" in the column (e) text.** Done. "Gain recognized under section 367 should not be included in column 5" (`part-ii::b02`). Part II has no column 5; the engine reads it as column (e). Dollars: no.
4. **The cost recovery of a year.** Done. Column (b) needs the year's book and tax cost recovery of the property, which the form does not print. A property with a recovery period must state both; a property with none (land) reduces only by gains recognized. Dollars: yes, column (b).
5. **When the method stops.** Done. A termination event and a section 367 transfer always end the method, with no answer: "the section 721(c) property will no longer be subject to the gain deferral method" (`cfr-26-2025::sec::s1.721(c)-5::b-1`; `::e` for a section 367 transfer). Column 7(a) covers a partial acceleration event too, which does not end it, so after 7(a) the fact says it (`deferralEnds`). Then column (b) is 0. Dollars: yes, column (b).
6. **A taxable sale of part of the interest (column 7(d)).** Done. "The principles of § 1.704-3(a)(7) will apply to determine the remaining built-in gain in section 721(c) property that is attributable to the portion of the interest ... that is retained" (`cfr-26-2025::sec::s1.721(c)-5::f`); the buyer takes "the share of built-in gain or loss proportionate to the interest transferred" (`cfr-26-2025::sec::s1.704-3::a-7`). The fact states the percentage of the transferor's interest sold (`interestDisposedPercent`, above 0 and below 100), and column (b) keeps the rest. The figure at year end does not depend on the date of the sale, because the later decreases are shared in the same proportion. Jheran's warehouse: 428,846 × 90% = 385,961. Dollars: yes, column (b).
7. **Column (a) for property contributed this year.** Done. The instructions say to enter column 6(c). A stated start amount is ignored for such property. Dollars: no.
8. **No built-in gain.** Done. Section 721(c) property has built-in gain by definition (`irs-8865-inst-2025::sec::when-and-where-to-file::b04`). A property whose basis is at least its value makes the copy unsupported. Dollars: no.
9. **Part V lines 6a and 6b.** Done. Stated, not derived: "additional" property may include property without the method (decision 8865-schedule-g-2), which Part I does not list. Dollars: no.
10. **"Name of U.S. transferor".** Done. The instructions for this box are not in the 2025 text. Default: the filer's name; a stated name (a partnership treated as the U.S. transferor under the tiered partnership rules, `who-must-file::b02`) prints instead. Dollars: no.
11. **Part III percentages.** Done. Each is stated and printed as stated, with no "%" (the form prints it). The consistent allocation method gives the U.S. transferor the same percentage for every item (`cfr-26-2025::sec::s1.721(c)-3::c-1`), with exceptions (`::c-4`), so each item is stated on its own. Dollars: no.
12. **Part IV.** Done. Stated amounts. The regulatory-allocation descriptions go in Part VI as stated lines (`irs-8865-inst-2025::sec::part-iv::b01`). Dollars: no.
13. **Line 4a column 2.** Done. The box prints "From Part I additional statement(s), if any". The engine adds the count and the line numbers ("2 properties (lines 5 to 6)"). Dollars: no.
14. **Part VI rows.** Done. One stated line per row; the third row joins the rest with "; ". A long join can be cut off at the box's edge; the attached-statement proposal below would fix it. Dollars: no.
15. **Header boxes.** Done. "Successor partnership" and "Successor U.S. transferor" are stated; the instructions do not explain them. Dollars: no.
16. **Tax recovery above book recovery.** Done. The book-tax difference then grows. The engine does not raise column (b): the regulations speak only of "decreases in the difference" (`cfr-26-2025::sec::s1.721(c)-1::b-13`). Equipment at $200,000 with basis $150,000, book $10,000, tax $30,000: (b) stays $50,000. Dollars: yes, column (b).
17. **Column (b) never below 0.** Done. A recognized gain larger than what remains after cost recovery floors (b) at 0. A trademark with $100,000 at the start, $30,000 decrease and $90,000 recognized: (b) is $0, not -$20,000. Dollars: yes, column (b).
18. **Cents in value and basis.** Done. Column 6(c) is the rounded 6(a) less the rounded 6(b), the rule for a line defined as arithmetic on other lines (AGENTS.md, rounding). Value $1,000.49 and basis $399.50 print 1,000, 400 and 600, not 601. Dollars: yes, $1 on column 6(c).
19. **Equal values.** Done. Properties with the same value at contribution keep the order the fact lists them; the instructions give only "descending order of FMV" (`general-instructions-2::b01`). Dollars: the totals do not change; which line shows which basis can.
20. **More than four properties.** Not done: it needs the attached statement (Pattern change, below). Line 4a and the Part II totals are filled. Lines 5 and later of Parts I to IV belong on an attached statement (`irs-8865-inst-2025::sec::part-i::b01`), which the engine does not write, so Part VI row 1 (which names the statement) is unsupported. A second copy of the schedule is not the answer: "A U.S. transferor should complete and file only one Schedule G for each partnership" (`part-i::b02`).

## Pattern change

- **Attached statements.** Before: a fifth property makes Part VI row 1 unsupported, and the engine prints no statement. After: the engine prints a statement page with lines 5 and later of Parts I to IV, the way the instructions describe, and Part VI names it; the same change would serve Form 8865's tables (its QUESTIONS.md, "Attached statements").
- **One contribution read by two forms.** Before: Form 8838-P (`facts/kinds/section721cContribution.ts`) and Schedule G each state the same contributed property in their own fact, and Form 8838-P names the partnership by name, not by slug. After: the contribution fact carries the partnership slug, and Schedule G lists its gain deferral properties from it; that changes Form 8838-P's fact, so it is not done here.

## Blind fill

A preparer filled 15 cases by hand from the blank form and the instructions only (2026-11-29). Every amount matched the engine. The only differences: Part II "Total" columns (d) and (e) print blank when no property has an amount; the preparer wrote 0 (26 lines, no dollars). Items 16 to 19 above came from that fill.

## Second opinions

- **PolicyEngine-US 2.155.1** (commit c44636b2b7): it does not model section 721(c), Form 8865 or its schedules. A search of its IRS variables and parameters for 721, 8865, remedial and gain deferral found nothing. Nothing to compare.
- **IRS Direct File**: it covers simple returns only, with no foreign partnership forms. Nothing to compare.

## Links to join

- **Form 8838-P**: see "One contribution read by two forms" above.
- **Schedule H (Form 8865)**: joined for its column (a). Each Schedule H event names a property by its `id` here, and Schedule H prints the line this schedule's order gives it (`lineOfProperty` in `lines.ts`, lines 5 and later counted on the attached statement). Not joined yet: Schedule H does not check its events against this fact's `events`, `accelerationGain`, `section367Gain` and `interestDisposedPercent` for the same partnership.
- **Schedule O (Form 8865)** gets the contributions of line 6a. Not joined in code: nothing compares a property contributed this year here with a Schedule O row. The bruan, jheran and bryne scenarios state the same 2025 properties on both.
- **Form 8865 Schedule A-2** lists the related foreign partners whose shares Part III column (c) adds.

## Proposals for a discussion

- **Attached statements**: see "Pattern change" above.

## Confidence by field group

| Field group                          | Confidence                                                                                               |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Header from Form 8865's fact         | Stated rule                                                                                              |
| Filing year boxes                    | Stated rule (filing-year::b01)                                                                           |
| Part I columns 1 to 5, 6(a), 6(b), 7 | Stated answers                                                                                           |
| Part I column 6(c)                   | Published example with numbers (Example 6)                                                               |
| Line order, line 4a                  | Stated rule                                                                                              |
| Part II (a)                          | Stated rule; Example 6                                                                                   |
| Part II (b)                          | Published example with numbers (Example 6, decision 8865-schedule-g-1); stated rule for 7(b), 7(d), 7(e) |
| Part II (c), (d), (e)                | Stated answers                                                                                           |
| Part II totals                       | Stated rule (the face)                                                                                   |
| Part III, Part IV                    | Stated answers                                                                                           |
| Part V lines 1 to 5                  | Stated rule (column 7 boxes)                                                                             |
| Part V lines 6a to 7b                | Stated answers                                                                                           |
| Part VI                              | Own reading (rows); unsupported row 1 with more than four properties                                     |
