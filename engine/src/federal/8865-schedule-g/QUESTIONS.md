# Questions: Schedule G (Form 8865)

Schedule G is an information statement. It sends no amount to another form. A gain the U.S. transferor recognizes (Part II columns (d) and (e)) is reported where a sale is reported, from its own facts (Form 4797, Form 8949). Remedial income reaches Form 1040 only through the partner's Schedule K-1 fact. Schedule G only prints these amounts; it is never a second source.

## What the engine reads

- `foreign_partnership.<slug>`: Form 8865's fact. It decides who needs the schedule and prints the header (filer, partnership name, EIN, reference ID).
- `foreign_partnership.<slug>.schedule_g`: this form's answers (`facts/kinds/foreignPartnershipScheduleG.ts`), in U.S. dollars.

## Two texts conflict

Each is decided by the author, with a `DECISION` comment and a row in `DECISIONS.md`.

1. **8865-schedule-g-1, Part II column (b).** The regulations' definition: the book-tax difference decrease, not (a) less (c). Example 6: $560 million, not $584 million.
2. **8865-schedule-g-2, which properties Part I lists.** The reportable section 721(c) properties only, as the instructions say; line 6a's "include each contributed property" is not followed for property without the method.

No statute text disagrees with the instructions here; nothing for `docs/law-findings.md`.

## Doubts with no conflicting text

Each is a default the engine applies. "Dollars" says whether it changes a printed amount.

1. **Amounts in U.S. dollars.** Form 8865's fact holds the partnership's amounts in its functional currency. Schedule G's amounts are the transferor's U.S. tax amounts, so the fact states them in dollars: "All amounts must be stated in U.S. dollars" (`irs-8865-inst-2025::sec::specific-instructions::b01`). No translation. Dollars: no.
2. **Part II has no line 4a.** The instructions say "On line 4a, provide the total amounts in each column for all reportable section 721(c) property" (`irs-8865-inst-2025::sec::part-ii::b01`). Part II prints a "Total" row, with the note that it includes the attached statement. The engine fills "Total" with every property. Dollars: no.
3. **"column 5" in the column (e) text.** "Gain recognized under section 367 should not be included in column 5" (`part-ii::b02`). Part II has no column 5; the engine reads it as column (e). Dollars: no.
4. **The cost recovery of a year.** Column (b) needs the year's book and tax cost recovery of the property, which the form does not print. A property with a recovery period must state both; a property with none (land) reduces only by gains recognized. Dollars: yes, column (b).
5. **When the method stops.** An acceleration event, a section 367 transfer or a termination event ends the method (`cfr-26-2025::sec::s1.721(c)-4::c-2`, `s1.721(c)-7::b-4`, `s1.721(c)-7::b-5-ii-B`). A partial acceleration event does not. The fact says it (`deferralEnds`); then column (b) is 0. Dollars: yes, column (b).
6. **Column (a) for property contributed this year.** The instructions say to enter column 6(c). A stated start amount is ignored for such property. Dollars: no.
7. **No built-in gain.** Section 721(c) property has built-in gain by definition (`irs-8865-inst-2025::sec::when-and-where-to-file::b04`). A property whose basis is at least its value makes the copy unsupported. Dollars: no.
8. **Part V lines 6a and 6b.** Stated, not derived: "additional" property may include property without the method (decision 8865-schedule-g-2), which Part I does not list. Dollars: no.
9. **"Name of U.S. transferor".** The instructions for this box are not in the 2025 text. Default: the filer's name; a stated name (a partnership treated as the U.S. transferor under the tiered partnership rules, `who-must-file::b02`) prints instead. Dollars: no.
10. **Part III percentages.** Each is stated and printed as stated, with no "%" (the form prints it). The consistent allocation method gives the U.S. transferor the same percentage for every item (`cfr-26-2025::sec::s1.721(c)-3::c-1`), with exceptions (`::c-4`), so each item is stated on its own. Dollars: no.
11. **Part IV.** Stated amounts. The regulatory-allocation descriptions go in Part VI as stated lines (`irs-8865-inst-2025::sec::part-iv::b01`). Dollars: no.
12. **Line 4a column 2.** The box prints "From Part I additional statement(s), if any". The engine adds the count and the line numbers ("2 properties (lines 5 to 6)"). Dollars: no.
13. **Part VI rows.** One stated line per row; the third row joins the rest with "; ". Dollars: no.
14. **Header boxes.** "Successor partnership" and "Successor U.S. transferor" are stated; the instructions do not explain them. Dollars: no.
15. **Tax recovery above book recovery.** The book-tax difference then grows. The engine does not raise column (b): the regulations speak only of "decreases in the difference" (`cfr-26-2025::sec::s1.721(c)-1::b-13`). Equipment at $200,000 with basis $150,000, book $10,000, tax $30,000: (b) stays $50,000. Dollars: yes, column (b).
16. **Column (b) never below 0.** A recognized gain larger than what remains after cost recovery floors (b) at 0. A trademark with $100,000 at the start, $30,000 decrease and $90,000 recognized: (b) is $0, not -$20,000. Dollars: yes, column (b).
17. **Cents in value and basis.** Column 6(c) is the rounded 6(a) less the rounded 6(b), the rule for a line defined as arithmetic on other lines (CLAUDE.md, rounding). Value $1,000.49 and basis $399.50 print 1,000, 400 and 600, not 601. Dollars: yes, $1 on column 6(c).
18. **Equal values.** Properties with the same value at contribution keep the order the fact lists them; the instructions give only "descending order of FMV" (`general-instructions-2::b01`). Dollars: the totals do not change; which line shows which basis can.

## Blind fill

A preparer filled 15 cases by hand from the blank form and the instructions only (2026-11-29). Every amount matched the engine. The only differences: Part II "Total" columns (d) and (e) print blank when no property has an amount; the preparer wrote 0 (26 lines, no dollars). Doubts 15 to 18 above came from that fill.

## Second opinions

- **PolicyEngine-US 2.155.1** (commit c44636b2b7): it does not model section 721(c), Form 8865 or its schedules. A search of its IRS variables and parameters for 721, 8865, remedial and gain deferral found nothing. Nothing to compare.
- **IRS Direct File**: it covers simple returns only, with no foreign partnership forms. Nothing to compare.

## Named gaps

- **More than four properties.** Line 4a and the Part II totals are filled. Parts I to IV need an attached statement for lines 5 and later (`irs-8865-inst-2025::sec::part-i::b01`), which the engine does not write, so Part VI row 1 (which names the statement) is unsupported.

## Links to join

- **Form 8838-P** (`facts/kinds/section721cContribution.ts`) states each contribution with its properties' descriptions and whether the method applies, and names the partnership by name, not by slug. Schedule G states its own properties. A join would put the partnership slug on the contribution fact and let Schedule G list its gain deferral properties from it; that changes Form 8838-P's fact, so it is not done here.
- **Schedule H (Form 8865)**, written at the same time, reports the events of Part I column 7 and Part V lines 1 to 6b. Its fact can read this fact's `events`, `accelerationGain` and `section367Gain` for the same partnership.
- **Schedule O (Form 8865)** gets the contributions of line 6a.
- **Form 8865 Schedule A-2** lists the related foreign partners whose shares Part III column (c) adds.

## Proposals for a discussion

- **Attached statements.** Before: a fifth property makes Part VI row 1 unsupported. After: the engine prints a statement page with lines 5 and later of Parts I to IV, the way the instructions describe, and Part VI names it. The same change would serve Form 8865's tables (its QUESTIONS.md, "Attached statements").

## Confidence by field group

| Field group                          | Confidence                                                             |
| ------------------------------------ | ---------------------------------------------------------------------- |
| Header from Form 8865's fact         | Stated rule                                                            |
| Filing year boxes                    | Stated rule (filing-year::b01)                                         |
| Part I columns 1 to 5, 6(a), 6(b), 7 | Stated answers                                                         |
| Part I column 6(c)                   | Published example with numbers (Example 6)                             |
| Line order, line 4a                  | Stated rule                                                            |
| Part II (a)                          | Stated rule; Example 6                                                 |
| Part II (b)                          | Published example with numbers (Example 6, decision 8865-schedule-g-1) |
| Part II (c), (d), (e)                | Stated answers                                                         |
| Part II totals                       | Stated rule (the face)                                                 |
| Part III, Part IV                    | Stated answers                                                         |
| Part V lines 1 to 5                  | Stated rule (column 7 boxes)                                           |
| Part V lines 6a to 7b                | Stated answers                                                         |
| Part VI                              | Own reading (rows); unsupported row 1 with more than four properties   |
