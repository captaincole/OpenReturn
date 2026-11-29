# Schedule B (Form 1116) — open questions

Each place where the form and its instructions do not settle a rule, or where the engine does less than the instructions ask. The engine applies the default named. "Dollars" says whether the choice can change an amount.

## Two texts conflict

### 9. The sign of line 5

- Text: the instructions say "For the 10th preceding tax year (column (i)), combine lines 3 and 4 and enter the result on line 5, column (i)" (`irs-1116-schb-inst-2025::sec::line-5::b01`). The form face prints line 5 "(enter as a negative number)" (`irs-1116-schb-face-2025::sec::face-page-1::b02`), and line 8 says "Combine lines 3 through 7" (`irs-1116-schb-face-2025::sec::face-page-2::b02`).
- Decided: line 5 is the amount the instructions give, entered as a negative number. Line 8 column (i) is then 0, as the 10th year must leave nothing to carry. A positive line 5 would carry twice the expired amount on line 8. The form's arithmetic wins (`DECISION` comment in `lines.ts`; row 1116-schedule-b-1 of `docs/rule-decisions.md`).
- Dollars: yes, on line 8, if the sign were read the other way (jesse: $5,583 against $6,483). The blind fill read it the same way.

## Should we do this now

### 1. Who files: the engine files Schedule B only with a per-year answer

- Text: "if you're filing Form 1116 that has a foreign tax carryover in the prior tax year, the current tax year, or both, you must file Schedule B for that separate category of income" (`irs-1116-schb-inst-2025::sec::who-must-file::b01`; the same in `irs-1116-inst-2025::sec::part-iii-figuring-the-credit::b01`).
- Default: Schedule B files for a category of a filed Form 1116 when the stated carryover by year is recorded (`prior_year.foreign_tax_carryover_by_year_<category>`). The decision `decisions.scope.must_file_1116_schedule_b` = true files it for every category of the filed Form 1116; false files none.
- Without a per-year answer, Schedule B does not file. Form 1116 line 10 takes the one stated carryover, as before this form had rules. A category that only generates a carryover this year (Form 1116 line 14 above line 23) files no Schedule B either.
- Not now: the existing returns state one carryover (galad: $310) and must not change, and a return that generates a carryover is known only after Form 1116's lines are computed, while the number of copies is set before that. Both changes are under "Proposals for a discussion". The tax review of 2026-11-28 confirmed the gap (a common case: foreign wages taxed above the U.S. rate); it waits for a person.
- Dollars: no. Form 1116 line 10 and the credit are the same; only the attached schedule, and its record of next year's carryover, is missing.

### 2. Line 5 with an excess limitation

- Text: lines 5 to 8 describe expiry with excess foreign taxes (`lines-5-through-8::b01`). The line 5 rule has no condition: "For the 10th preceding tax year (column (i)), combine lines 3 and 4" (`line-5::b01`).
- Done: line 5 is figured every year. With an excess limitation, the part of column (i) that line 4 does not use expires. Line 8 column (i) is then the -0- the form prints. No text says otherwise; the 10-year limit of section 904(c) gives the same result.
- Dollars: no credit change; line 5 and line 8 change.

### 3. Blank or 0

- Text: none for empty cells.
- Done: lines 1, 3 and 8 print a number in every column (0 too). Lines 2a to 2g print only the stated amounts and their subtotal and total. Line 4 prints every column when it is completed, else nothing. Line 5 prints columns (i), (vii), (viii) and (xiv), 0 when nothing expires. Lines 6 and 7 print only with excess foreign taxes. Line 7 prints 0 when the stated carryback is 0.
- Dollars: no.

### 4. A negative year on line 3

- Text: "Combine lines 1 and 2" (`line-3::b01`); no rule for a year taken below 0.
- Not now: a gap (unsupported) on every line. Line 4 would skip such a column, and line 5 could not expire a negative amount. Only an adjustment larger than the year's carryover reaches it.
- Dollars: no (a gap).

### 5. More than five other adjustments

- Text: "Lines 2c, 2d, 2e, etc." (`line-2b::b01`); the form has five rows (c to g).
- Not now: a sixth stated adjustment is a gap on every line, and Form 1116 line 10 then takes the one stated carryover. A second copy of the schedule for the same category would print the years twice, so the copies mechanism does not fit; an attached statement is the IRS's own answer, and the engine writes no statements.
- Dollars: no (a gap).

### 6. The carryback (line 7)

- Text: "Enter the amount of line 6 carried back to the first preceding tax year. If ... the actual amount isn't available, an estimated or tentative amount may be entered" (`line-7::b01`). "In order to carry back amounts to the first preceding tax year, that first preceding tax year must be an excess limitation year" (the same block), and the carryback goes only "up to the excess limit in that year" (`irs-pub-514-2025::sec::carryback-and-carryover::b02`).
- Done: the taxpayer states it (`foreign_tax_credit.carryback_to_2024_<category>`). The engine never figures it, because it changes the 2024 return. It is asked whenever the copy files, also when line 6 is blank; 0 is the usual answer. A stated amount above line 6 is a gap.
- Done (tax review, 2026-11-28): a stated carryback above 0 is also a gap when line 1 shows that 2024 had no excess limitation left. Column (xii) above 0 is 2024's own line 6 less line 7, so 2024 had excess foreign taxes; a line 2a estimate or actual above 0 means 2024 carried tax back to 2023, the same. An earlier column above 0 is a carryover that outlived 2024, and an earlier year's carryover takes 2024's excess limitation before this year's carryback ("The carryover reduces your excess limit in that year to zero", `irs-pub-514-2025::sec::carryback-and-carryover::b03`; section 904(c), `usc-26-2025::sec::s904::c`: the carryback goes in "the amount by which the limitation ... exceeds the sum of the taxes paid ... and the amount of the taxes for any taxable year earlier than the current taxable year which shall be deemed to have been paid"). The statute and the instructions agree.
- Dollars: yes, on line 8 (what next year carries).

### 7. A per-year answer for a category with no Form 1116

- Text: "Check the box for the same separate category code as that shown on the Form 1116 to which this Schedule B is attached" (form face).
- Not now: no Schedule B for a category with no Form 1116 this year (no foreign income in it), because the schedule attaches to a Form 1116. The carryover still ages and its 10th year expires, but nothing prints it.
- Dollars: no on this return; next year's line 1 must be stated by hand.

### 8. Categories and amended returns

- Not now: the engine figures Schedules B for the passive and general categories only, as Form 1116 does. Section 951A income files none (`specific-instructions::b01`).
- Not now: the Line 1 Reconciliation Worksheet is for amending a 2021 credit (`line-1-reconciliation-worksheet::b01`). Carrybacks into 2025 on an amended return (`line-3::b01`) are not figured.
- Not now: spouses who filed separate returns in a year of the carryover need an allocation (`irs-pub-514-2025::sec::married-couples::b02`). The engine takes the stated amounts as the return's own.

## Pattern change

- **How many copies of a form file.** Before: the number of Schedule B copies is set by the resolver from facts and decisions, before any line is computed. After: a copy could also file because of a computed amount (Form 1116 line 14 above line 23), which needs a copy count that reads Form 1116's lines, like `filesOnlyWithAmountOn` but for each copy.

## Second opinions

- Blind fill (14 cases, `.scratch/blind`, 2026-11-28): no dollar difference. The only differences are line 2a columns (xii) and (xiv) in 10 cases with no stated carryback adjustment: the engine leaves them blank, the blind fill wrote 0 (question 3). The blind fill's doubts on line 4 with no excess limitation, line 5 with nothing to expire, lines 6 and 7 with no excess foreign taxes, the line 2a sign and the column for each tax year match the engine; the sign of line 5 is question 9.
- PolicyEngine-US 2.154.4 (commit 8769cc75bc): it does not model the foreign tax carryover or carryback. `foreign_tax_credit_potential` is a bare input, and `foreign_tax_credit` is its smaller with the tax before credits. No constant (10 years forward, 1 year back) and no line logic to compare.
- IRS Direct File (issue #140): no checkout in this worktree. Not compared.
- The law: section 904(c) was read in the tax review (question 6). It agrees with the instructions.

## Confidence by field group

| Field group                               | Confidence                                                         |
| ----------------------------------------- | ------------------------------------------------------------------ |
| Header: year, name, number, boxes c and d | stated rule                                                        |
| Boxes b, e, f, g and lines h, i (blank)   | stated rule (categories the engine does not figure)                |
| Line 1                                    | stated rule (last year's line 8)                                   |
| Line 2a                                   | published example with numbers (Sam)                               |
| Lines 2b to 2g                            | stated rule (stated amounts)                                       |
| Line 3, Form 1116 line 10                 | stated rule                                                        |
| Line 4                                    | published example with numbers (Bob; Pub. 514 Example 2)           |
| Line 5                                    | stated rule; own reading with an excess limitation (2)             |
| Line 6                                    | stated rule                                                        |
| Line 7                                    | published example with numbers (Pub. 514 Example 1); stated answer |
| Line 8                                    | stated rule (the form's arithmetic)                                |

## Proposals for a discussion

- **File Schedule B whenever the instructions say so.** Two changes. (a) With one stated carryover above 0 and no per-year answer, file Schedule B and ask for the per-year answer: galad would then wait for an answer. (b) With a carryover generated this year, file Schedule B: this needs a copy count that can read Form 1116's computed lines (line 14 against line 23), a change to how copies are counted.
