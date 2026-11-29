# Schedule A (Form 8992): open questions

Form: Schedule A (Form 8992) (Rev. December 2022), for 2025 returns. Instructions: Instructions for Form 8992 (Rev. December 2024), `irs-8992-inst-2025`. The 2025 form and instructions say "GILTI". The law's new name, "net CFC tested income", and its new computation apply to tax years beginning after 2025; the engine uses neither.

## Who files, and what the engine does with it

- A U.S. shareholder that is not in a U.S. consolidated group attaches Schedule A to Form 8992 (`general-instructions::b01`; `schedule-a::b01`). The filer here is an individual. Schedule B (consolidated groups) is out of scope.
- It files by its own decision `decisions.scope.must_file_8992_schedule_a`; else when Form 8992's decision `decisions.scope.must_file_8992` is true; else when a CFC is stated (`cfc_tested_item.<slug>`) and Form 8992 is not decided off.
- It never files alone: "Include Form 8992 and Schedule A (Form 8992) with your return" (`part-i::b01`). Form 8992 files only on its decision, so while that decision is not true the schedule lists `decisions.scope.must_file_8992` in its missing inputs and its lines stay blank. Without this, a return with CFCs looked complete with no inclusion on it (tax review, 2026-11-29).
- Until Form 8992 has rules, the return shows Form 8992 with every line blank ("No binding registered"), and Schedule 1 line 8o stays off the return. The selucia scenario locks only the Form 1040 lines that the inclusion does not change.
- One fact per CFC (`facts/kinds/cfcTestedItem.ts`), in U.S. dollars: Schedule I-1 lines 6 to 10c "must be converted to U.S. dollars" (`irs-5471-inst-2025::sec::schedule-i-1::b01`). The pro rata shares are stated, not computed: they follow Regulations section 1.951A-1(d), which needs the CFC's stock, its distributions and the shareholder's holding period.
- It sends no amount to Form 1040. Form 8992, Part II, line 5 goes to Schedule 1 line 8o (`part-ii::b01`), and Form 8992 has no rules yet.

## Exports for Form 8992 (next wave)

- `info.form8992ScheduleA.totals.amounts.{c..j}`: line 1 of page 1, every CFC (`line-1::b01`). Tested losses (d, f, h) are positive amounts.
- `info.form8992ScheduleA.totals.allocationRatio`, `.allocatedInclusion`: line 1, columns (k) and (l).
- `info.form8992ScheduleA.rows[]`: each CFC's key, name, identifier, printed `amounts`, `allocationRatio`, `allocatedInclusion`.
- `info.form8992ScheduleA.form8992`: Form 8992 Part I lines 1–3 and, when line 3 is above 0, Part II lines 1–5 (`lines.ts`, `form8992Amounts`). Column (l) needs line 5, so this schedule computes it from the face of Form 8992 (`irs-8992-face-2025::sec::face-part-i::b01`, `::face-part-ii::b01`, `::b02`). Form 8992's bindings can read these amounts, or compute their own and check that they agree.
- The same totals are the fields `form-8992-schedule-a.0.line.total_col_c` to `total_col_l`.

## Links to join

- **The CFC's Form 5471 fact.** Another agent defines the foreign corporation for Form 5471 at the same time. This schedule's fact states the name, the EIN or reference ID and the Schedule I-1 amounts itself. When both merge, the slug of `cfc_tested_item.<slug>` should be the slug of that corporation's Form 5471 fact, so the name, the identifier ("the reference ID number on Form 5471 and the reference ID number used on Schedule A ... must be the same", `schedule-a::b03`) and Schedule I-1 lines 6, 8, 9c, 9d and 10c come from one place.
- **Form 8992 line 5.** Column (l) multiplies this schedule's own computation of Form 8992, Part II, line 5. When Form 8992 has rules, its line 5 must equal `form8992.partII.line5`.
- **Form 5471 Schedules J and P.** Column (l) "is used in completing Schedule J ... and Schedule P" (`schedule-a::b06`). Those schedules can read `rows[].allocatedInclusion` by the CFC's key.

## Two texts conflict

- **8992-schedule-a-1, column (l) and the rounded ratio.** The instructions multiply by the four-place column (k) ratio; the statute states the exact proportion (`usc-26-2025::sec::s951a::d-2`). Decided: the printed ratio. A few dollars per row. `DECISIONS.md` and `lines.ts`.

## Should we do this now

Each doubt below has no conflicting text, and each default is done in the code. Item 10 is for `docs/law-findings.md`. One more item is not done now:

- **Form 8992's rules and Schedule 1 line 8o.** Not now: Form 8992 gets its rules in the next wave, by another agent, after this schedule merges. Until then the schedule waits for Form 8992's decision, Form 8992 prints blank, and the inclusion does not reach Form 1040.

1. **The heading of column (k).** It reads "Divide Col. (e) by Col. (e), Line 1 Total". It is not a typo once read with the instructions: this row's column (e) divided by line 1's column (e) total, "for each CFC with an amount in column (e) ... divide that amount by the total on line 1, column (e)" (`schedule-a::b05`). No dollars change.
2. **Rounding of column (k).** "Enter the result to four decimal places" (`schedule-a::b05`) gives no rule for the fifth digit. Default: half up (`roundToPlaces`). It changes column (l) by at most 0.00005 × line 5.
3. **The ratio uses the printed whole-dollar column (e) and its rounded total.** "divide that amount by the total on line 1, column (e)" (`schedule-a::b05`). Default: the printed amounts. Changes nothing at four places unless a share has cents near a boundary.
4. **Line 6 of exactly 0.** "Enter the U.S. dollar amount of tested income, if any" (`schedule-a::b03`). Default: columns (c) to (f), (k) and (l) blank; the CFC still has a row, with columns (i) and (j) if stated. No dollars change.
5. **Item B on a joint return.** "If the name of the U.S. shareholder ... is different from the name of the person filing this return, enter the U.S. shareholder's identifying number" (`item-b-identifying-number::b01`). On a joint return the person filing is both spouses ("A & B"), so the shareholder's name differs and item B holds the shareholder's SSN, also when it is the first SSN. The name of the U.S. shareholder prints on every return. No dollars change.
6. **Two shareholders on one joint return.** Each spouse who owns CFC stock is a U.S. shareholder with an own GILTI inclusion amount (`cfr-26-2025::sec::s1.951a-1::c-1`). The engine prints one Schedule A, so mixed owners make every line unsupported. See the proposal below.
7. **Continuation sheet totals of columns (k) and (l).** The face of page 2: "Totals of columns (c) through (l) should be included on line 1 Totals on page 1." Default: each sheet totals its own rows in every column, (k) and (l) included; page 1 adds every row. Columns (g) to (l) of a sheet stay blank when Part I line 3 is 0 or less, as on page 1 (`part-i::b01`).
8. **A blank total.** A column with no amount on any row prints blank on line 1, not 0 (the printed-zero rule). Form 8992 reads a blank total as 0.
9. **Rounding of the totals.** Each row prints whole dollars; line 1 keeps the stated cents and rounds once (CLAUDE.md, whole-dollar rounding). Line 1 asks only for "the totals for columns (g) through (l)" (`line-1::b01`), and column (l) says "enter the result in column (l) in whole dollars only" (`schedule-a::b05`); neither says whether the total adds the printed rows. The difference grows with the number of rows, up to half a dollar per row. The blind fill (2026-11-29) added the printed rows of column (l): with nine tested income CFCs, line 5 $2,028,000 and ratios that add to 1.0000, it got $2,028,002; the engine prints $2,028,000, which equals Form 8992 line 5. Default kept: the repository's one rule for a total of computed rows. The inclusion (line 5) does not change.
10. **The statute's paragraph number.** The instructions cite "section 951A(f)(2)" (`schedule-a::b05`). The law library holds the code as amended for tax years after 2025, where the rule is at 951A(d)(2) and speaks of "net CFC tested income". For docs/law-findings.md: the library's text is not the text in force for 2025 at this section.
11. **Pro rata shares are stated.** Columns (e) to (j) follow Regulations section 1.951A-1(d)(2) to (6) (`schedule-a::b03` to `::b05`). The engine checks only that a share is not negative and not above the CFC's own amount.

## Blind fill (2026-11-29)

A preparer filled 13 cases from the blank form and the instructions only. One dollar difference: line 1 column (l) of the twelve-CFC case (doubt 9). The other 90 differences are blank against 0: the blind fill wrote 0 in columns (g) to (j) for a share the case did not state, and on line 1 for a total with no row; the engine leaves those boxes blank (doubt 8, the printed-zero rule). No dollars change.

## Second opinions

- **PolicyEngine-US 2.155.1** (commit c44636b2, 2026-11-29): no GILTI, tested income, QBAI or Form 8992 variable or parameter under `variables/gov/irs` or `parameters/gov/irs`. Nothing to compare.
- **IRS Direct File** (issue #140): no checkout in this worktree. Not compared.

## Pattern change

### Proposals for a discussion

- **One Schedule A for each spouse.** Before: the engine prints one Form 8992 and one Schedule A for a joint return, so a return where both spouses own CFC stock is unsupported. After: Form 8992 and Schedule A print one copy for each U.S. shareholder, which changes Form 8992's structure.

## Confidence

| Field group                              | Confidence                                                                      |
| ---------------------------------------- | ------------------------------------------------------------------------------- |
| Header: names, items A and B             | stated rule; own reading for item B on a joint return (doubt 5)                 |
| Columns (a), (b)                         | stated rule                                                                     |
| Columns (c) to (j), each row             | stated rule (stated answers)                                                    |
| Column (k), each row                     | stated rule; rounding is own reading (doubts 2, 3)                              |
| Column (l), each row                     | published example with numbers (1.951A-5(b)(2)(ii)); decision 8992-schedule-a-1 |
| Line 1 totals, page 1                    | stated rule; rounding own reading (doubt 9)                                     |
| Continuation sheet totals                | stated rule (the face); (k) and (l) own reading (doubt 7)                       |
| Form 8992 Part II amounts for column (l) | stated rule (the face); interest examples with numbers (1.951A-4(c))            |
| Two shareholders on one return           | unsupported                                                                     |
