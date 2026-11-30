# Schedule I (Form 1118): open questions

Schedule I limits the foreign oil and gas taxes a corporation can credit. Part I lists the combined foreign oil and gas income and taxes by country. Part II reduces the taxes above 21% of that income. Part III uses a carryover of earlier reduced taxes when this year's taxes are below the limit.

## What the engine does

- The schedule files when Form 1118 files (`decisions.scope.must_file_1118`) and a Schedule I fact is stated, or by its own decision `decisions.scope.must_file_1118_schedule_i`, which wins.
- The answers are one fact for each category: `corporate_ftc.schedule_i.<slug>`, where `<slug>` is the slug of that category's Form 1118 fact (`facts/kinds/corporateForeignTaxCreditScheduleI.ts`). The name, the number, the tax year and lines a to c come from the Form 1118 facts. No official document holds the answers.
- One copy for each Schedule I fact, in the order recorded (`spec.ts`). Each copy prints both pages.
- The schedule sends nothing to Form 1040. Its two results go to Form 1118 (below).

## Two texts conflict

Decided by the author, each with a `DECISION` comment and a row in `DECISIONS.md`:

- **1118-schedule-i-1**: a combined loss on Part II line 1. Line 2 is 0, so line 4 is all of line 3 and no more. `lines.ts`.
- **1118-schedule-i-2**: a section 962 elector uses 21% on line 2, as the schedule says, not Pub. 514's effective rate. `lines.ts`.

The statute against the form, for `docs/law-findings.md` (no row: the form's instructions decide, and a person decides whether the statute overrides them):

- **One limit for each category.** The schedule: "Use a separate Schedule I (Form 1118) for each applicable category of income" (`irs-1118-schi-form-2025::sec::face-header::b01`), so each copy compares its own taxes with 21% of its own income. The statute: "the amount of any foreign oil and gas taxes paid or accrued (or deemed to have been paid) during the taxable year ... shall be reduced by the amount (if any) by which the amount of such taxes exceeds the product of— (1) the amount of the combined foreign oil and gas income for the taxable year" (`usc-26-2025::sec::s907::a`): one limit on all of the year's taxes. The engine follows the form. Dollars change only when two categories both have oil and gas income and one is under its limit while the other is over. Example: taxes of 300 on income of 1,000 in one category and 100 on 1,000 in another give a reduction of 90 by the form (300 − 210, and 0) and 0 by the statute (400 against 420).

## Should we do this now

1. **Part III with line 1 at 0.** Done. "If zero or less, enter -0- and do not complete the remainder of Part III" (`irs-1118-schi-form-2025::sec::face-part-iii::b01`): line 1 prints 0, and lines 2 and 3 are blank, even with a stated carryover. No dollars change: line 3 would be 0.
2. **Part III with no carryover.** Done. Line 2 is blank, so line 3 is blank and nothing goes to Form 1118. No dollars change.
3. **The second limit on a carryover.** Not now: the filer's own schedule already figures it. Section 907(f)(2) caps the carryover used by two limits: the excess oil and gas limitation and the excess section 904 limitation (`usc-26-2025::sec::s907::f-2-A`, `::f-2-B`; `cfr-26-2025::sec::s1.907(f)-1::c`). Part III takes only the first. The line 2 instruction asks for "a schedule showing the computation in detail" (`::line-2-2::b01`), so line 2 is the stated carryover, which that schedule has capped. Form 1118 Part II line 13 then limits the whole credit. The 1985 year of the regulation's example uses 400 either way.
4. **Line 1 recapture.** Not now: the engine keeps no history of earlier foreign oil and gas losses. "minus any recapture described in section 907(c)(4)" (`::line-1::b01`) is a stated amount.
5. **Columns 7, 8, 11 and 12.** Not now: the instructions point to the section 861 regulations and to an attached schedule (`::part-i::b03`) and give no formula here, so they are stated amounts.
6. **Amounts in U.S. dollars.** Done. "If it is necessary to convert from foreign currency, attach a statement explaining how the rate was determined" (`::method-of-reporting::b01`). The fact holds dollars, as the Form 1118 rows do.
7. **Section 863(b) income.** Done for one line: column 1(a) blank and "863(b)" in column 1(b) (`::part-i::b01`). Not now for two such lines: "use a single line" asks the filer to combine them, and the engine does not merge stated lines, so the copy is unsupported.
8. **Column 10 with amounts in cents.** Done. Column 10 is "column 6 minus column 9" (`::part-i::b03`). The engine subtracts the two rounded columns, as the repository's rounding rule says for a line defined as arithmetic on other lines. Example: $200,000.09 less $20,000.50 gives 200,000 − 20,001 = 179,999, not the rounded cent result 180,000. A blind fill made the same choice. The difference is at most $1.
9. **More than six countries.** Not now: it needs an attached page (Pattern change, below). Part I prints lines A to F, and a seventh line makes the copy print its header with every other field unsupported. A second copy of the schedule would not help, since Part II adds every line of the category. Form 1118 makes the same choice for its tables (its QUESTIONS.md, Proposals item 3).

## Pattern change

- **Attached pages.** Before: a Part I with more than six lines makes the copy unsupported. After: the engine writes the attached page the form's line count needs, as Form 1118's Proposals item 3 describes for every table, and the copy computes.
- **The section 962 computation.** Before: Schedule I and Form 1118 send nothing to Form 1040, and 21% is the line 2 rate for every filer (1118-schedule-i-2). After: the layer of Form 1118's Proposals item 1 figures an elector's tax at the corporate rate, and the line 2 rate is read again against section 907(a)(2)(B) for that layer.

## Links to join

Form 1118 reads these two results (joined 2026-11-29, `federal/1118/links.ts`). `results.ts` exports `form1118ScheduleIResults(inputs)` and `scheduleIResultsOf(info)`: a map from each category fact key (`corporate_ftc.category.<slug>`) to its results. It is empty when the schedule does not file or waits for an answer. A copy with a gap carries `gap`, and both results are then blank.

| Form 1118 line | From Schedule I | Export field | Form 1118 stated answer, read only without a Schedule I for the category |
| --- | --- | --- | --- |
| Schedule G, line B, of the same category | Part II, line 4 | `foreignOilAndGasReduction` | `reductions.foreignOilAndGas` |
| Schedule B, Part II, line 5, of the same category (with Schedule K line 3 column (xiv)) | Part III, line 3 | `carryoverUsed` | part of `carryover` |

A line 4 of 0 leaves line B blank (Form 1118's QUESTIONS.md, item 18). While the schedule waits, Form 1118 waits for the same answers; a copy's gap is the gap of line B or line 5 and of the Form 1118 lines that use them. The `timolan` scenario states neither Form 1118 answer now: line B of the general category (1,065,000) and line 5 of the foreign branch category (24,750) come from this schedule, and no value changed.

## Proposals for a discussion

None new. The two pattern changes above are Form 1118's proposals 1 and 3; Schedule I needs no other change.

## Second opinions

- **PolicyEngine-US** 2.155.1 (commit c44636b2b7): not modeled. Its IRS variables and parameters have no section 907 rule, no foreign oil and gas income and no corporate rate; its foreign tax credit is the individual's Form 1116. Nothing to compare.
- **IRS Direct File**: not compared. It covers no corporate form and no foreign tax credit of a corporation.
- **Blind fill** (2026-11-29): a preparer filled 14 cases from the blank form and its instructions only. All 154 values match the engine, blanks included. Its doubts are items 1, 2 and 8 of "Should we do this now" and decisions 1118-schedule-i-1 and -2.
- **The statute** (`usc-26-2025::sec::s907::a`, `::f-1`, `::f-2-A`) and the regulations (`cfr-26-2025::sec::s1.907(a)-1`, `s1.907(f)-1`) agree with the form's lines on one copy. One finding for `docs/law-findings.md`: section 907(a) sets one limit for the year, and the form one for each category ("Two texts conflict", above).

## Confidence

| Field group | Confidence |
| --- | --- |
| Header, lines a to c | stated rule (Form 1118's facts) |
| Part I, columns 1(a), 1(b), 2 to 5, 7, 8, 11, 12 | stated rule (stated answers) |
| Part I, columns 6, 9, 10, 13 and totals | stated rule (the face's arithmetic) |
| Part II, lines 1 to 4 | published example with numbers (26 CFR 1.907(a)-1(d) Example 1, 1.907(f)-1(h)); a combined loss is own reading (1118-schedule-i-1); the rate for an elector is own reading (1118-schedule-i-2) |
| Part III, lines 1 to 3 | published example with numbers (26 CFR 1.907(f)-1(h), 1985); blanks are own reading (items 1 and 2 of "Should we do this now") |
