# Schedule A (Form 8978) — open questions

Sources: `irs-8978-inst-2025` (Rev. December 2024, which covers Schedule A) and the form face `irs-8978-scha-face-2025` (Rev. January 2023). Block ids below are in `irs-8978-inst-2025::sec` unless named. Schedule A is now the one list of the adjustments: Form 8978 reads its totals (`rows.ts`, `columnTotals`), and the rows moved here from `federal/8978/scheduleA.ts`.

## Two texts conflict

- **8978-schedule-a-1. The tracking number of an AAR statement.** The column's rule gives the tracking number first (`specific-instructions-for-schedule-a::b01`, `b02`). The AAR paragraph says to "enter the employer identification number of the entity that issued the Form 8986" (`completing-form-8978-and-schedule-a::b04`), and names no field. Decided: the column's rule for every statement (`DECISIONS.md`, `rows.ts`). No dollars.
- **A23. The Form 8986 column that holds the amount.** Decided earlier (column (g), the change net of modifications); the comment moved with the rows to `rows.ts`, and the row's "Where" cell in `docs/rule-decisions.md` now names that file.

## Should we do this now

Each item is a default with no conflicting text. Items 1 to 9 are done; item 10 is not, for the reason it gives.

1. **The part of a row with no direct effect on taxable income.** "Schedule K-3 (Form 1065) adjustments that do not directly increase or decrease a partner's taxable income should be reported with a zero amount" (`specific-instructions-for-schedule-a::b01`). The text names no part. Done: such a row (Schedule K-3, and the Schedule K-1 lines the box table marks "none") prints in line 1 with 0. No dollars. The blind fill read it another way: it left off the Schedule K-1 rows that change no taxable income (line 6b, qualified dividends, a part of line 6a; line 19, distributions), because line 1 asks for the adjustments "that affect taxable income" (`line-1-income-enter-all-the-adjustments-individually-from::b01`), and it put the Schedule K-3 row at 0 in line 5 next to the foreign tax credit change it goes with. The note names only Schedule K-3 rows and no part. The engine keeps every Form 8986 row on the schedule, so no row of the statement drops out of sight; lines 2, 4 and 6 are the same either way.
2. **The code letter.** "Enter the description of the item that corresponds to the Schedule K-1 or Schedule K-3 line number and title, as reflected in columns (a) and (b) of Form 8986, Part V" (`::b01`). Done: "Schedule K-1, line 13, Other deductions", with no code from column (c). Two rows of one line with two codes print the same words. No dollars.
3. **The order of the lines.** The instructions give none. Done: column (a) first; in a column, the Form 8986 rows in the order recorded, then the partner-level amounts in the order entered. No dollars.
4. **One line for the same item in two years.** Bill "enters ... the capital gain/loss adjustments ... on Schedule A (Form 8978), lines 1a and 1b, respectively" (`example-2-completing-form-8978-and-schedule-a-for::b02`): his 2021 and 2022 amounts share line 1b. Done: a row with the same description and tracking number as a line above, in a column that line leaves blank, shares that line. No dollars.
5. **Whole dollars.** Each row prints in whole dollars, and lines 2, 4 and 6 add the printed rows ("add lines 1a through 1g", the form face). Before, Form 8978 kept the cents of the rows and rounded the column total once. Changes dollars by $1 at most for a column with cents on a Form 8986; no scenario has cents there.
6. **A second Schedule A.** "If all of the adjustments from Forms 8986 cannot fit on one Schedule A ..., multiple Schedules A can be attached. If more than one Schedule A is needed, enter the totals from all Schedule A lines 2, 4, and 6 on the corresponding Form 8978 lines 1b, 3b, and 9b" (`completing-form-8978-and-schedule-a::b03`). Done: each part holds seven lines; an eighth starts another schedule with the same box and columns; each schedule's lines 2, 4 and 6 total its own lines. A used column prints 0 in a part with no lines on that schedule, as Form 8978 prints every line of a used column. No dollars.
7. **One schedule for each Form 8978.** "Include a Schedule A for each Form 8978" (`example-3-completing-forms-8978-and-schedules-a-for::b03`), and the AAR form is completed first (`example-2-completing-form-8978-and-schedule-a-for::b05`). Done: the schedules follow the Forms 8978, the AAR one first, four years to a schedule. No dollars.
8. **A missing year fact.** Its partner-level amounts are unknown. Done: that column's Form 8986 rows print, its lines 2, 4 and 6 are blank, and the schedule asks for the year fact, as Form 8978 does. No dollars.
9. **The header.** Name and TIN as on Form 8978 (the taxpayer's SSN on a joint return); each column's "Tax Year Ended" is 12/31 of a calendar year, as on Form 8978. No dollars.
10. **Foreign corporate partners.** The ECI and FDAP split (`example-3-completing-forms-8978-and-schedules-a-for::b03`) is for corporations; the engine files individual returns. Not applied.

## Second opinions

- **Blind fill (2026-11-29).** Fourteen cases filled by hand from the blank schedule and the instructions. Every schedule count and every line 2, 4 and 6 matched. One case differs in line counts only: the statement with lines 6a, 6b, 19 and a Schedule K-3 row (engine: four rows in line 1 and one in line 5; blind: one and two). No dollars; see default 1. The blind preparer's doubt on the Form 8986 column (g) or (h) is decision A23.
- **PolicyEngine-US 2.154.4** (commit 8769cc75bc, 2026-11-28). It does not model Form 8978 or Schedule A: its credit-limit parameters say "6l (Form 8978, not modeled)", and nothing reads Form 8986. Nothing to compare.
- **IRS Direct File.** Not compared: its scope has no partnership K-1 income. The repository names no other reference implementation.

## Pattern change

- **Schedule A is the one list of the adjustments.** Before, Form 8978 sorted the Form 8986 rows and the partner-level amounts in its own `scheduleA.ts`, and no Schedule A printed. After, `federal/8978-schedule-a/rows.ts` holds the rows, the schedule prints them, and Form 8978 lines 1b, 3b and 9b read its totals (`columnTotals`); no value of `vandene` or `harine` changed, and both now lock their Schedule A.
- **A one-line multiline widget shrinks its text.** Before, the renderer shrank only single-line text, so the 12-point-high Adjustments widget printed "Schedule K-1, line 1," and hid the rest. After, a multiline widget too low for a second line gets the font size that fits the text on one line (`render/fillFromCatalog.ts`, `holdsOneLine`); field values do not change, so no golden test changes.

## Proposals for a discussion

None.

## Unsupported cases

None of its own. Every line is unsupported when Form 8978 is a gap (a Form 1041 statement, a Part V line the box table does not know, a review year of 2025 or later), and when the schedule files by decision with no Form 8986 furnished in 2025.

Every catalog field has a rule.

## Confidence

| Field group                                           | Confidence                                                                                                           |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Who files; one schedule for each Form 8978, AAR first | published example (Example 3)                                                                                        |
| Header: name, TIN, source boxes, tax year ended       | stated rule                                                                                                          |
| Lines 1a–1g, 3a–3g, 5a–5g: Adjustments column         | published example (`specific-instructions-for-schedule-a::b01`, Example 4); own reading for the code letter (item 2) |
| Tracking Number column                                | stated rule; decision 8978-schedule-a-1                                                                              |
| Row amounts and their part                            | published examples with numbers (Examples 2 and 4); own reading for zero rows (item 1)                               |
| Lines 2, 4, 6                                         | published examples with numbers (Example 2: 7,000 and -3,000; Example 4: 80)                                         |
| A second schedule past seven lines                    | stated rule; own reading for the totals of each schedule (item 6)                                                    |
| Line order and shared lines                           | own reading (items 3, 4)                                                                                             |
