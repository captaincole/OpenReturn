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

## Doubts with no conflicting text

1. **Part III with line 1 at 0.** "If zero or less, enter -0- and do not complete the remainder of Part III" (`irs-1118-schi-form-2025::sec::face-part-iii::b01`). Lines 2 and 3 are blank, even with a stated carryover. No dollars change: line 3 would be 0.
2. **Part III with no carryover.** Line 2 is blank, so line 3 is blank and nothing goes to Form 1118. No dollars change.
3. **The second limit on a carryover.** Section 907(f)(2) caps the carryover used by two limits: the excess oil and gas limitation and the excess section 904 limitation (`usc-26-2025::sec::s907::f-2-A`, `::f-2-B`; `cfr-26-2025::sec::s1.907(f)-1::c`). Part III takes only the first. The line 2 instruction asks for "a schedule showing the computation in detail" (`::line-2-2::b01`). Default: line 2 is the stated carryover, which the filer's schedule has already capped. Form 1118 Part II line 13 then limits the whole credit. The 1985 year of the regulation's example uses 400 either way.
4. **One limit for each category.** Section 907(a) limits all of the year's foreign oil and gas taxes. The schedule asks for "a separate Schedule I (Form 1118) for each applicable category of income" (`::face-header::b01`). Default: one limit for each copy, as the form says. Dollars change only when two categories both have oil and gas income and one is under its limit and the other over.
5. **Line 1 recapture.** "minus any recapture described in section 907(c)(4)" (`::line-1::b01`). The recapture is a stated amount: the engine keeps no history of earlier foreign oil and gas losses.
6. **Columns 7, 8, 11 and 12** are stated amounts. The instructions point to the section 861 regulations and to an attached schedule (`::part-i::b03`). No rule here to figure them.
7. **Amounts in U.S. dollars.** "If it is necessary to convert from foreign currency, attach a statement explaining how the rate was determined" (`::method-of-reporting::b01`). The fact holds dollars, as the Form 1118 rows do.
8. **Section 863(b) income** uses one line, with column 1(a) blank and "863(b)" in column 1(b) (`::part-i::b01`). Two such lines are unsupported: the engine does not merge stated lines.
9. **Column 10 with amounts in cents.** Column 10 is "column 6 minus column 9" (`::part-i::b03`). The engine subtracts the two rounded columns, as the repository's rounding rule says for a line defined as arithmetic on other lines. Example: $200,000.09 less $20,000.50 gives 200,000 − 20,001 = 179,999, not the rounded cent result 180,000. A blind fill made the same choice. The difference is at most $1.

## Larger cases the engine leaves unsupported

- **More than six countries.** Part I prints lines A to F. A seventh line needs an attached page, which the engine does not write. The copy prints its header, and every other field is unsupported. Form 1118 already makes the same choice for its tables (its QUESTIONS.md, Proposals item 3).

## Links to join

Form 1118 reads these two results. Its lines are stated answers now; a join connects them after Schedules I, J, K and L merge. `results.ts` exports `form1118ScheduleIResults(inputs)`: a map from each category fact key (`corporate_ftc.category.<slug>`) to its results. It is empty when the schedule does not file or waits for an answer. A copy with a gap carries `gap`, and both results are then blank.

| Form 1118 line | From Schedule I | Export field | Form 1118 stated answer today |
| --- | --- | --- | --- |
| Schedule G, line B, of the same category | Part II, line 4 | `foreignOilAndGasReduction` | `reductions.foreignOilAndGas` |
| Schedule B, Part II, line 5, of the same category (with Schedule K line 3 column (xiv)) | Part III, line 3 | `carryoverUsed` | part of `carryover` |

The bindings read the same copies through `form1118ScheduleI` on the filing info.

## Proposals for a discussion

None new. The section 962 computation and the attached pages are Form 1118's proposals 1 and 3; Schedule I needs no other change.

## Second opinions

- **PolicyEngine-US** 2.155.1 (commit c44636b2b7): not modeled. Its IRS variables and parameters have no section 907 rule, no foreign oil and gas income and no corporate rate; its foreign tax credit is the individual's Form 1116. Nothing to compare.
- **IRS Direct File**: not compared. It covers no corporate form and no foreign tax credit of a corporation.
- **Blind fill** (2026-11-29): a preparer filled 14 cases from the blank form and its instructions only. All 154 values match the engine, blanks included. Its doubts are doubts 1, 2 and 9 above and decisions 1118-schedule-i-1 and -2.
- **The statute** (`usc-26-2025::sec::s907::a`, `::f-1`, `::f-2-A`) and the regulations (`cfr-26-2025::sec::s1.907(a)-1`, `s1.907(f)-1`) agree with the form's lines. No finding for `docs/law-findings.md`.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header, lines a to c | stated rule (Form 1118's facts) |
| Part I, columns 1(a), 1(b), 2 to 5, 7, 8, 11, 12 | stated rule (stated answers) |
| Part I, columns 6, 9, 10, 13 and totals | stated rule (the face's arithmetic) |
| Part II, lines 1 to 4 | published example with numbers (26 CFR 1.907(a)-1(d) Example 1, 1.907(f)-1(h)); a combined loss is own reading (1118-schedule-i-1); the rate for an elector is own reading (1118-schedule-i-2) |
| Part III, lines 1 to 3 | published example with numbers (26 CFR 1.907(f)-1(h), 1985); blanks are own reading (doubts 1 and 2) |
