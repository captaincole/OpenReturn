# Schedule J (Form 1118): open questions

Schedule J moves income between the separate categories of Form 1118 and U.S. income when a category has a loss, and it keeps the loss accounts that later income pays back. The instructions are the Rev. December 2020 Instructions for Schedule J (`irs-1118-schj-inst-2025`). The order of the lines is the order of Regulations section 1.904(g)-3 (`cfr-26-2025::sec::s1.904(g)-3::a` to `::h`): the two agree.

## What the engine does

- Part I line 1 comes from Form 1118 itself: columns (i) to (v) are each category's Schedule A total, column (vi) is Schedule B, Part II, line 8c less those amounts (`irs-1118-schj-inst-2025::sec::line-1::b01`). The engine runs Form 1118's own computation (`federal/1118/figures.ts`) and changes nothing there.
- The rest is one fact, `corporate_ftc.schedule_j` (`facts/kinds/corporateFtcScheduleJ.ts`): last year's Part II balances, the Part III and Part IV accounts, the two elections, a section 904(f)(3) flag and the name of the column (v) country. No official document holds it.
- The schedule files by its decision `decisions.scope.must_file_1118_schedule_j`, or when Form 1118 files by its decision and the fact is stated. It sends nothing to Form 1040.
- A box in parentheses holds the amount without its sign. Lines 1, 3, 6, 8 and 11 print a loss with a minus sign.
- A line prints an amount only where it has one; the subtotals print for every column with a category.

## Doubts (no conflicting text)

1. **"Column 18" of Schedule A.** Line 1: "the income or (loss) from column 18 of the corresponding Schedule A" (`irs-1118-schj-inst-2025::sec::line-1::b01`). The 2025 Schedule A has 17 columns; column 17 is "Total Income or (Loss) Before Adjustments" (`irs-1118-face-2025::sec::face-header::b03`), and Form 1118 line 7 names "the 'Totals' line of column 17". Default: column 17. No dollars change: no column 18 exists.
2. **Line 4 when foreign losses exceed U.S. income.** The losses reduce U.S. income "to the extent thereof" (`cfr-26-2025::sec::s1.904(g)-3::d-2`). Neither text says how the U.S. income divides among two loss categories. Default: in proportion to each category's loss left on line 3. Changes dollars: the split between the two overall foreign loss accounts (Part III line 2), not the total.
3. **The balance an account can recapture.** Line 7 takes "the applicable line 1 amount in Part III" (`::line-7::b02`), line 10 "the applicable column(s) in Part IV, line 1" (`::line-10::b01`). Default: line 1, but never more than line 1 plus the stated other additions less the stated reductions. Changes dollars only when a stated reduction exceeds the additions; then the ending balance stays at 0 or more.
4. **Line 9 income.** Line 9 recharacterizes "current year income in the separate category" (`::line-9::b01`); Example 3 puts it "on line 8" (`::line-9::b03`). Default: line 8. Income moved into a category on line 9 does not pay that category's own balances in the same year.
5. **Netting.** Two accounts in opposite directions are netted (`::line-2::b02`; `cfr-26-2025::sec::s1.904(g)-3::d-1`). The engine nets every such pair after adding this year's allocations. A prior pair in both directions would have been netted last year, so no dollars change.
6. **Capital gains.** Part II step 1 adjusts allocations "as required by Regulations section 1.904(b)-1(h)(1)" (`::part-ii::b02`). That adjustment applies with a capital gain rate differential, which a corporation does not have. Default: no adjustment.
7. **The column (v) label.** The label names the country ("RBT - Country X, Passive", `::computer-generated-schedule::b02`). Form 1118 records a two-letter code. Default: the fact's `otherCategoryCountryName`, else the code. No dollars change.
8. **Who files.** Form 1118 line 7 lists when adjustments "must be made" (`irs-1118-inst-2025::sec::line-7::b01`). The engine does not file Schedule J from Form 1118's amounts alone: a person states the fact or the decision. With a loss in a category and no fact, Schedule J does not file.

## Unsupported, and why

- **A section 904(f)(3) disposition** (`section904f3Disposition`): "special ordering rules apply" (`::line-7::b03`; Regulations sections 1.904(f)-2(d)(4), 1.904(g)-3(i) and (j)). Every amount is unsupported; the header prints.
- **The section 904(g)(5) election with later losses**: the higher percentage reaches only "pre-2018 unused overall domestic loss" (`::line-10::b02`), and the instructions give no rule for an account that also holds later losses. Every amount is unsupported. With `onlyPre2018Losses: true` the engine uses the percentage.
- **Two categories in one column** (two "other income" categories): Schedule J "must be expanded" with a column for each (`::computer-generated-schedule::b01`). The engine prints no computer-generated schedule.
- **A Form 1118 copy the engine cannot compute**: Part I line 1 needs its Schedule A, so every amount carries that copy's reason.

## Proposals for a discussion

1. **Form 1118 reads line 11 itself.** Today Form 1118, Schedule B, Part II, line 7 takes `scheduleJIncome`, a stated answer of each category. Schedule J exports `scheduleJNumeratorOf(figures, categoryKey)`. Joining them means Form 1118's resolver reads Schedule J's figures, and Schedule J's line 1 reads Form 1118's Schedule A: the two resolvers would call each other's pure functions. That changes how Form 1118 is evaluated, so it waits for a person.
2. **Who files from amounts.** With the link joined, Schedule J could also file when Form 1118 shows a category loss or a U.S. loss, as Form 1118 line 7 describes. That changes the must-file rule of the parent form's family.

## Links to join

| Line | From | Exported as | Stated today as |
| --- | --- | --- | --- |
| Form 1118, Schedule B, Part II, line 7 (each category) | Schedule J, Part I, line 11, the category's column | `scheduleJNumeratorOf(info.form1118ScheduleJ, categoryKey)` in `federal/1118-schedule-j/figures.ts` | `scheduleJIncome` on each `corporate_ftc.category.<slug>` |
| Schedule J, Part I, line 1 | Form 1118, Schedule A, totals of column 17, and Schedule B, Part II, line 8c | read from `form1118Figures` (no change to Form 1118) | joined |

The scenario `mandelain` states each `scheduleJIncome` as its line 11; a unit test checks that they agree.

## For docs/law-findings.md

None. The instructions and Regulations section 1.904(g)-3 agree on the order, and on line 10's base: U.S. income "not increased by any recapture of overall foreign loss accounts" (`cfr-26-2025::sec::s1.904(g)-3::h`) is line 6.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header | stated rule (Form 1118's filer) |
| Part I line 1 | stated rule (from Form 1118); column 17 own reading (doubt 1) |
| Part I line 2, line 3 | published example with numbers (Example 1; Regulations Examples 2, 5, 6) |
| Part I line 4 | published example with numbers (Regulations Examples 2, 3); the split of too little U.S. income own reading (doubt 2) |
| Part I line 5 | published example with numbers (Regulations Examples 1, 4, 5) |
| Part I line 6, line 8, line 11 | stated rule (the face's arithmetic); Regulations Example 6 |
| Part I line 7 | published example with numbers (Example 2; Regulations Example 6) |
| Part I line 9 | published example with numbers (Example 3; Regulations Example 6) |
| Part I line 10 | published example with numbers (Regulations Example 6) |
| Labels of column (v), rows 2e, 9e, e | stated rule; the country name own reading (doubt 7) |
| Part II | published example with numbers (Examples 3, 4; Regulations Example 6) |
| Part III | published example with numbers (Example 2; Regulations Example 6); stated additions and reductions stated rule |
| Part IV | published example with numbers (Regulations Example 6); stated additions and reductions stated rule |
| Rounding of shares | own reading (decision 1118-schedule-j-1) |
