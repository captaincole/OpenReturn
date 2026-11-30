# Schedule J (Form 1118): open questions

Schedule J moves income between the separate categories of Form 1118 and U.S. income when a category has a loss, and it keeps the loss accounts that later income pays back. The instructions are the Rev. December 2020 Instructions for Schedule J (`irs-1118-schj-inst-2025`). The order of the lines is the order of Regulations section 1.904(g)-3 (`cfr-26-2025::sec::s1.904(g)-3::a` to `::h`): the two agree.

## What the engine does

- Part I line 1 comes from Form 1118 itself: columns (i) to (v) are each category's Schedule A total, column (vi) is Schedule B, Part II, line 8c less those amounts (`irs-1118-schj-inst-2025::sec::line-1::b01`). The engine runs Form 1118's own computation (`federal/1118/figures.ts`) and changes nothing there.
- The rest is one fact, `corporate_ftc.schedule_j` (`facts/kinds/corporateFtcScheduleJ.ts`): last year's Part II balances, the Part III and Part IV accounts, the two elections, a section 904(f)(3) flag and the name of the column (v) country. No official document holds it.
- The schedule files by its decision `decisions.scope.must_file_1118_schedule_j`, or when Form 1118 files by its decision and the fact is stated. It sends nothing to Form 1040.
- A box in parentheses holds the amount without its sign. Lines 1, 3, 6, 8 and 11 print a loss with a minus sign.
- A line prints an amount only where it has one; the subtotals print for every column with a category.

## Two texts conflict

1. **Rounding of shares.** Decision 1118-schedule-j-1 (`DECISIONS.md`): each pro rata formula rounded alone can miss the note "The numbers entered across any given line should equal zero" (`irs-1118-schj-inst-2025::sec::line-2::b02`) by a dollar. The engine rounds by running totals.
2. **The balance an account can recapture.** Decision 1118-schedule-j-2 (`DECISIONS.md`): line 7 takes "the applicable line 1 amount in Part III" (`::line-7::b02`), and line 10 "the applicable column(s) in Part IV, line 1" (`::line-10::b01`). Part III and Part IV send the reader to the ordered lists of Regulations sections 1.904(f)-1(e) and 1.904(g)-1(e), which take the only other reduction, the "Pre-recapture reduction for amounts allocated to other taxpayers", off before recapture (`::lines-2-3-and-4::b01`, `cfr-26-2025::sec::s1.904(f)-1::e`, `cfr-26-2025::sec::s1.904(g)-1::e`). The engine uses line 1 less a stated reduction that the additions do not cover. In `mandelain` it moves $3,292 of line 10 from column (iii) to column (v) against the line 1 reading.
3. **"Column 18" of Schedule A.** Line 1: "the income or (loss) from column 18 of the corresponding Schedule A" (`::line-1::b01`). The 2025 Schedule A has 17 columns; column 17 is "Total Income or (Loss) Before Adjustments" (`irs-1118-face-2025::sec::face-header::b03`), and Form 1118 line 7 names "the 'Totals' line of column 17". The engine reads column 17. No dollars change, since no column 18 exists, so the doubt has no decision row.

## Should we do this now

1. **Line 4 when foreign losses exceed U.S. income.** Done, with a default: the losses reduce U.S. income "to the extent thereof" (`cfr-26-2025::sec::s1.904(g)-3::d-2`), and no text says how the U.S. income divides among two loss categories, so each takes a share in proportion to its loss left on line 3. Only the split between two overall foreign loss accounts (Part III line 2) changes, not the total.
2. **Line 9 income.** Done: line 9 recharacterizes "current year income in the separate category" (`::line-9::b01`), and Example 3 puts it "on line 8" (`::line-9::b03`), so the engine reads line 8. Income moved into a category on line 9 does not pay that category's own balances in the same year.
3. **Netting.** Done: two accounts in opposite directions are netted (`::line-2::b02`; `cfr-26-2025::sec::s1.904(g)-3::d-1`) after this year's allocations are added. A prior pair in both directions would have been netted last year, so no dollars change.
4. **Capital gains.** Done, with no adjustment: Part II step 1 adjusts allocations "as required by Regulations section 1.904(b)-1(h)(1)" (`::part-ii::b02`), which applies with a capital gain rate differential, and a corporation has none.
5. **The column (v) label.** Done: the label names the country ("RBT - Country X, Passive", `::computer-generated-schedule::b02`), from the fact's `otherCategoryCountryName`, else Form 1118's two-letter code. No dollars change.
6. **Who files.** Done for stated answers only: Form 1118 line 7 lists when adjustments "must be made" (`irs-1118-inst-2025::sec::line-7::b01`), but the engine files Schedule J only from its fact or its decision. Filing from Form 1118's amounts waits for the pattern change below.
7. **A section 904(f)(3) disposition** (`section904f3Disposition`). Not now: "special ordering rules apply" (`::line-7::b03`; Regulations sections 1.904(f)-2(d)(4), 1.904(g)-3(i) and (j)), and no scenario or common return needs them. Every amount is unsupported; the header prints.
8. **The section 904(g)(5) election with later losses.** Not now: the higher percentage reaches only "pre-2018 unused overall domestic loss" (`::line-10::b02`), and the instructions give no rule for an account that also holds later losses. Every amount is unsupported; with `onlyPre2018Losses: true` the engine uses the percentage.
9. **Two categories in one column** (two "other income" categories). Not now: Schedule J "must be expanded" with a column for each (`::computer-generated-schedule::b01`), a computer-generated schedule that the copies mechanism cannot print, because the extra columns sit on the same page. Every amount is unsupported with that reason.
10. **A Form 1118 copy the engine cannot compute.** Not a gap of this schedule: Part I line 1 needs that copy's Schedule A, so every amount carries the copy's reason.

## Pattern change

### Proposals for a discussion

1. **Form 1118 reads line 11 itself.** Done (2026-11-29), with no circle: Form 1118's resolver reads this schedule's resolver (`federal/1118/links.ts`), and this schedule's line 1 reads Form 1118's pure figures (`form1118Figures`), never its resolver. Line 1 reads only Schedule A and line 8c, which do not use line 7, so the figures it reads are the ones Form 1118 prints.
2. **Who files from amounts.** Before: Schedule J files only from its own fact or decision. After: with the link joined, it also files when Form 1118 shows a category loss or a U.S. loss, as Form 1118 line 7 describes, which changes the must-file rule of the parent form's family.

## Links to join

| Line | From | Exported as | Stated today as |
| --- | --- | --- | --- |
| Form 1118, Schedule B, Part II, line 7 (each category) | Schedule J, Part I, line 11, the category's column | `figures.numerators` (`scheduleJNumeratorOf` in `federal/1118-schedule-j/figures.ts`) | joined (2026-11-29, `federal/1118/links.ts`); `scheduleJIncome` is read only when the schedule does not file |
| Schedule J, Part I, line 1 | Form 1118, Schedule A, totals of column 17, and Schedule B, Part II, line 8c | read from `form1118Figures` (no change to Form 1118) | joined |

While Schedule J waits, Form 1118 waits for the same answers; a Schedule J gap is the gap of Form 1118 lines 7, 9, 11, 13 and 14 in every category, and of Part III. The scenarios `mandelain`, `narishma` and `tigraine` no longer state `scheduleJIncome`; a unit test (`form.test.ts`) checks that Form 1118 line 7 of each category is the schedule's line 11, and no value changed.

## For docs/law-findings.md

- The instructions and Regulations section 1.904(g)-3 agree on the order, and on line 10's base: U.S. income "not increased by any recapture of overall foreign loss accounts" (`cfr-26-2025::sec::s1.904(g)-3::h`) is line 6.
- Line 7's pointer to "the applicable line 1 amount in Part III" (`irs-1118-schj-inst-2025::sec::line-7::b02`) disagrees with the regulation's order of reductions, which takes the "Pre-recapture reduction for amounts allocated to other taxpayers" before the "Reduction for amounts recaptured" (`cfr-26-2025::sec::s1.904(f)-1::e`; for Part IV `cfr-26-2025::sec::s1.904(g)-1::e`). The statute is silent: section 904(f)(1)(A) caps recapture at "the amount of such loss (to the extent not used under this paragraph in prior taxable years)" (`usc-26-2025::sec::s904::f-1`). Decision 1118-schedule-j-2 follows the regulation, which the instructions themselves cite (`::lines-2-3-and-4::b01`).

## Blind fill (2026-11-29)

A preparer filled 15 cases from the blank form and the instructions only. 22 boxes differ in dollars, in two cases; 5 more differ only as blank against 0 (a Part II balance that nets to zero: the engine leaves it blank).

1. **Case 14, line 7 and Part III.** A foreign branch account of $6,000 with a $500 reduction other than recapture, and a section 951A account of $300, share a $5,100 recapture. The blind fill used the line 1 amount ($6,000): $4,857 and $243. The engine uses $5,500: $4,836 and $264. The texts conflict; decision 1118-schedule-j-2 keeps the engine, with a unit test (`lines.test.ts`).
2. **Case 15, line 2 rounding.** A $1,000 loss shared by three equal incomes. The blind fill gave the last share the remainder ($333, $333, $334); the engine rounds by running totals ($333, $334, $333). No text settles the extra dollar; decision 1118-schedule-j-1 keeps the engine. At most $1 a share moves between columns; each row still adds across to zero.

## Second opinions

- **PolicyEngine-US 2.155.1** (commit `c44636b2b7`, `policyengine_us/variables/gov/irs` and `parameters/gov/irs`): it does not model Form 1118, separate limitation losses, or overall foreign or domestic loss accounts. Its foreign tax credit (`credits/foreign_tax/`) is the individual's credit with one limit. Nothing to compare.
- **IRS Direct File**: it prepares individual returns only and does not file Form 1118. Nothing to compare.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header | stated rule (Form 1118's filer) |
| Part I line 1 | stated rule (from Form 1118); column 17 own reading (Two texts conflict, 3) |
| Part I line 2, line 3 | published example with numbers (Example 1; Regulations Examples 2, 5, 6) |
| Part I line 4 | published example with numbers (Regulations Examples 2, 3); the split of too little U.S. income own reading (Should we do this now, 1); scenario `narishma` (one loss category) |
| Part I line 5 | published example with numbers (Regulations Examples 1, 4, 5); scenario `tigraine` |
| Part I line 6, line 8, line 11 | stated rule (the face's arithmetic); Regulations Example 6 |
| Part I line 7 | published example with numbers (Example 2; Regulations Example 6) |
| Part I line 9 | published example with numbers (Example 3; Regulations Example 6) |
| Part I line 10 | published example with numbers (Regulations Example 6) |
| Labels of column (v), rows 2e, 9e, e | stated rule; the country name own reading (Should we do this now, 5) |
| Part II | published example with numbers (Examples 3, 4; Regulations Example 6) |
| Part III | published example with numbers (Example 2; Regulations Example 6); stated additions and reductions stated rule |
| Part IV | published example with numbers (Regulations Example 6); stated additions and reductions stated rule |
| Rounding of shares | own reading (decision 1118-schedule-j-1) |
| The balance a loss account can recapture | own reading of conflicting texts (decision 1118-schedule-j-2) |
