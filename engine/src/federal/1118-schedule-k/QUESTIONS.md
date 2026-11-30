# Schedule K (Form 1118): open questions

## What the engine does

- Schedule K reconciles one category's foreign tax carryover: last year's line 8 (line 1), the adjustments since (line 2), what this year uses (line 4), what expires (line 5), what this year adds (line 6) and carries back (line 7), and what carries on (line 8).
- It files with Form 1118 (`decisions.scope.must_file_1118`) when a category that can carry over has its answers, the fact `corporate_ftc.category.<slug>.schedule_k` (`facts/kinds/corporateForeignTaxCarryover.ts`). A category with excess foreign taxes this year, or with a carryover stated on Form 1118 (`carryover`), and no answers also files it, and the engine asks for those answers (item 1). Its own decision `decisions.scope.must_file_1118_schedule_k` turns it off, or on for every such category, with or without answers.
- One copy for each category, in the order of Form 1118's copies. A section 951A category gets none.
- Lines 1 to 3 are the filer's stated history. Lines 4 to 8 also read the category's Form 1118, Schedule B, Part II from Form 1118's own figures (decisions 1118-schedule-k-1 and -2). Line 3, column (xiv) goes to Form 1118, Schedule B, Part II, line 5 ("Links to join"); nothing goes to Form 1040.
- Lines 4 to 7 print only an amount above 0, as a negative number where the face says so. Line 3 and line 8 print in each column that has an amount on line 1 or 2, so a carryover used up shows 0 on line 8.

Each item keeps its number.

## Two texts conflict

Each is decided, with a row in `DECISIONS.md` and a `DECISION` comment.

9. **Line 8, column (i)** has no field: it is always 0, because line 5 is a negative number (decision 1118-schedule-k-3, `lines.ts`).
11. **Line 11 or line 13 (from the blind preparer).** A preparer who reads only the Schedule K instructions takes the limitation from Part II line 11, "foreign tax credit limitation (Schedule B, Part II, line 11)" (`irs-1118-schk-inst-2025::sec::who-must-file::b01`), and leaves out the section 960(c) increase on line 12. The engine takes line 13 (decision 1118-schedule-k-1, `figures.ts`). Dollars: a $2,500 line 12 uses $2,500 more carryover. Blind case 11: line 4 column (xiv) −4,000 in the engine, −1,500 by line 11; line 8 column (xiv) $4,000 against $6,500. The statute supports line 13: the increase is an "increase of limitation under subsection (a)" (`usc-26-2025::sec::s904::k`), and the excess limitation is "the limitation for that separate category" over the creditable taxes (`cfr-26-2025::sec::s1.904-2::c-3-i`). For docs/law-findings.md: the Schedule K instructions (Rev. December 2018) name line 11; the statute's limitation includes the increase.
13. **The current year's taxes: line 3 added or taken off.** The instructions say "the sum of Schedule B, Part II, lines 1 through 4"; the face makes line 3 a reduction. The engine takes line 3 off (decision 1118-schedule-k-2, `figures.ts`).

## Should we do this now

1. **Who files with no answers.** The instructions: "any corporation filing Form 1118 that has a foreign tax carryover in the prior tax year, the current tax year, or both must file Schedule K" (`irs-1118-schk-inst-2025::sec::who-must-file::b01`). Done for both years (`filing.ts`). The current year: a category with excess foreign taxes this year files Schedule K and waits for its answers. The prior year: a carryover stated on Form 1118 itself (`carryover`) with no Schedule K answers files Schedule K and asks for the history, since Form 1118 line 5 is "the amount from Schedule K (Form 1118), line 3, column (xiv)" (`irs-1118-inst-2025::sec::line-5::b01`); Form 1118 waits for the same answer. The `moridin` scenario now states its general category's history (2,500 and 1,500, line 3 column (xiv) 4,000) and files Schedule K; its Form 1118 values did not change.
2. **"RBT 951A".** "Do not complete Schedule K for section 951A category income" (`irs-1118-schk-inst-2025::sec::specific-instructions::b01`). The note names the 951A category; the code RBT 951A is section 951A category income resourced by a treaty. Default: no Schedule K for either code. Done; it changes whether a copy prints.
3. **Line 7, the carryback.** "Actual or estimated amount of line 6 to be carried back" (`::line-7::b01`). Done: the engine figures the actual amount, the smaller of line 6 and the first preceding year's unused excess limitation, which the filer states (`priorYearExcessLimitation`). An estimate is not taken. Next year's line 2a corrects any difference.
4. **No room for a carryback.** Line 1 is last year's line 8. An amount there is a carryover the first preceding year could not absorb, so that year had no excess limitation left. With such an amount, or a line 2a amount, a stated excess limitation of that year is a gap. Done, the same check as Schedule B (Form 1116). A line 2a of 0 hides a carryback that matched its estimate; the engine cannot see it.
5. **A negative line 3.** Adjustments larger than a year's carryover leave no rule. Done: the copy is unsupported.
6. **Form 1118 line 5 includes more.** Line 5 adds Schedule I, Part III, line 3 and carrybacks to this year (`irs-1118-face-2025::sec::face-part-ii::b01`). Form 1118 now reads both schedules (joined 2026-11-29). Schedule K uses its own line 3 only: the excess limitation is line 13 less lines 1a to 4, as the definitions say ("the sum of Schedule B, Part II, lines 1 through 4", `::who-must-file::b01`), and line 4 uses Schedule K's years in order. When Schedule I also has a carryover, the instructions do not say which is used first. Default: Schedule K's years take the whole excess limitation. For docs/law-findings.md: the statute treats a section 907(f) carryover as a tax of the year it is carried to, "any tax deemed paid or accrued in such preceding or succeeding taxable year under this subsection shall be considered to be tax paid or accrued in such preceding or succeeding taxable year" (`usc-26-2025::sec::s907::f-3`), which would put Schedule I's part with lines 1a to 4 before Schedule K's years. Dollars: only line 4 and line 8 of Schedule K, when both carryovers exist and the excess limitation is smaller than their sum; Form 1118 line 14 is capped at line 13 either way. No scenario has both.
7. **Special carryover rules.** Oil and gas taxes (section 907(f)), an excess limitation account (section 960(c)(2)) and pre-2018 carryforwards (Regulations section 1.904-2(j)) have their own rules (`irs-1118-inst-2025::sec::carryback-and-carryforward-of-excess-foreign::b02`). Not now: the engine does not see them, so the stated amounts must already follow them.
8. **The Line 1 Reconciliation Worksheet** is only for an amended 2009 credit (`irs-1118-schk-inst-2025::sec::line-1-reconciliation::b01`). Not used for 2025.
10. **The identifying number.** The face has the two boxes of an employer identification number. A section 962 elector has a social security number. Done: a number that is not two digits and seven is a gap on both boxes.
12. **Form 1118 line 5 and line 3, column (xiv), disagree.** "The total amount in line 3, column (xiv) is the adjusted carryover amount from the prior tax year. It is included on Schedule B, Part II, line 5" (`irs-1118-schk-inst-2025::sec::line-3::b01`). Done by the join: Form 1118 line 5 is line 3, column (xiv), plus Schedule I's part, so the two cannot disagree, and the check that made lines 4 to 8 a gap is gone.
14. **More than ten prior years or five other adjustments.** The ten prior-year columns are the law's ten-year carryforward, so no year falls outside them. More than five other adjustments (lines 2c to 2g) make the copy unsupported: the rest go on an attached page, which the engine does not write.

## Pattern change

None.

## Links to join

Form 1118 reads this from the schedule (joined 2026-11-29, `federal/1118/links.ts`).

| Form 1118 line | From | Export | Form 1118's own answer |
| --- | --- | --- | --- |
| Schedule B, Part II, line 5 | Line 3, column (xiv), plus Schedule I (Form 1118), Part III, line 3 | `scheduleKPartOf(facts, decisions, category)` in `links.ts` (and `scheduleKLine3ColumnXiv`, `form1118Line5FromScheduleK`) | `carryover`, read only when this schedule does not file for the category |

The part is line 3, column (xiv), when the category has answers; Form 1118 waits while they are missing or not well formed, and while a stated `carryover` has no history (item 1); a copy this schedule cannot compute (item 5, item 14, the no-room check of item 4) is the gap of Form 1118 lines 5, 6 and 14 and of Part III. In a category with excess foreign taxes and no answers, Form 1118 lines 5 and 6 wait and line 14 is line 13 (Form 1118's QUESTIONS.md, item 20). The `sevanna` scenario no longer states `carryover`; its Form 1118 values did not change.

Schedule K reads from Form 1118, with no change to it: Part II lines 1a, 1b, 2, 3, 4 and 13 of the category's copy (`partIIReading` in `figures.ts`, from `resolve1118Info`). A gap on line 3 or line 13 (from Schedule I or Schedule J) is the gap of lines 4 to 8. Neither read is a loop: line 3 needs only the stated history, and lines 1a to 4 and 13 do not use line 5. The who-files rules both forms use are pure functions in `filing.ts`.

## Proposals for a discussion

None. No larger change is needed.

## Second opinions

- **PolicyEngine-US** 2.155.1 (commit c44636b2b7): not modeled. Its foreign tax credit (`variables/gov/irs/credits/foreign_tax/`) is the individual's Form 1116 credit, the smaller of the foreign taxes and the tax before credits, with no carryover, no carryback and no Form 1118. Nothing to compare.
- **IRS Direct File**: not compared; it has no foreign tax credit carryover and no corporate return.
- **Blind fill** (14 cases): one dollar difference, case 11, the limitation line (item 11 above). Nine blank-against-0 cells: the blind fill writes 0 on line 4 in a column with a carryover and none used, and on line 5 when column (i) is used up; the engine leaves them blank by the printed-zero rule. No dollars change.
- **Schedule B (Form 1116)**: the individual's form of the same shape. The order of use, the line 5 sign and the no-room check agree. It prints 0 in empty columns of lines 1 and 4; this schedule leaves them blank, by the printed-zero rule. No dollars change.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header, lines a to c | stated rule |
| Line 1, lines 2a to 2g | stated rule (stated answers); line 2a published example |
| Line 3 and the total columns | published example (line 2a) and the face's arithmetic |
| Line 4 | published example with numbers (Schedule K line 4; Pub. 514 Example 2) |
| Line 5 | stated rule; sign own reading (1118-schedule-k-3) |
| Line 6 | stated rule; the taxes and limit own reading (1118-schedule-k-1, -2) |
| Line 7 | published example (Pub. 514 Example 1); the input own reading (item 3) |
| Line 8 | the face's arithmetic |
