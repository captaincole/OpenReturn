# Schedule Q (Form 5471): open questions

Schedule Q reports a controlled foreign corporation's income, deductions, taxes and assets by income group. The engine prints one copy for each Schedule Q the filer states for a corporation, then a TOTAL copy when the corporation has two or more separate categories. Every amount is the filer's stated answer from the corporation's books; the engine adds the totals and figures columns (xi) and (xvi). No amount reaches Form 1040.

## Two texts conflict

Each is decided and recorded in `DECISIONS.md`, with a `DECISION` comment above the code (`layout.ts`, `lines.ts`).

1. **5471-schedule-q-1: column (xii) is stated in U.S. dollars.** The engine translates nothing.
2. **5471-schedule-q-2: line 5 adds line 2.** The form prints "Total" below every line; recaptured income can also be in another group.
3. **5471-schedule-q-3: each unit row rounds before a total adds it.** The blind fill added the cents and rounded only the total (Form 1040's rule): two units of 100.50 gave 201, the engine 202. The engine follows the schedule's own instruction, "adding the amounts on lines (1), (2), etc." (`irs-5471-inst-2025::sec::line-1-5::b04`).

### The statute and the instructions

For `docs/law-findings.md`. Decision 5471-schedule-q-3 rounds each unit row before the total adds it, from the schedule's instruction "enter the total for each column by adding the amounts on lines (1), (2), etc." (`irs-5471-inst-2025::sec::line-1-5::b04`). The statute keeps the cents of the parts: section 6102(c), "The provisions of subsections (a) and (b) shall not be applicable to items which must be taken into account in making the computations necessary to determine the amount required to be shown on a form, but shall be applicable only to such final amount" (`usc-26-2025::sec::s6102::c`). Up to 1 unit of the corporation's currency a row. A person decides.

## Should we do this now

Doubts with no conflicting text. Each says what the engine does, and whether more work is due now.

1. **Who completes it.** The chart on page 8 checks Separate Schedule Q for Categories 4, 5a and 5b. The chart is an image; its text block (`irs-5471-inst-2025::sec::schedule-a::b01`) names the row only. A dormant corporation's summary filing completes no Schedule Q (`::dormant-foreign-corporations::b01`). No dollars. Done.
2. **The order of the copies.** Each stated Schedule Q prints in the order stated, then TOTAL. No text sets an order. No dollars. Done.
3. **TOTAL adds the same unit into one row.** "aggregates all amounts listed for each line and column in all other Schedules Q" (`::codes-for-categories-of-income::b01`). Rows with the same unit name, country code and column (xiv) box add into one row; a unit with the box stays apart from the same unit without it, so each total keeps its own rule. No dollars on any total. Done.
4. **TOTAL's lines B, C and E.** Lines B and C name one category's grouping and country, so they stay blank on TOTAL. Line E is checked only when every Schedule Q it adds is for FOGEI or FORI (`::codes-for-passive-groups::b04` asks for a separate Schedule Q for that income). No dollars. Done.
5. **TOTAL's line D.** Both boxes when it adds U.S. and foreign source schedules: "the taxpayer may check both boxes on line D" (`::codes-for-passive-groups::b03`). The engine checks both when both apply. No dollars. Done.
6. **Line 4, column (xv).** Line 4's units print no column (xv). The line 4 total adds the column (xv) of each high-tax unit of lines 1a to 1j that moves there ("plus the sum of amounts excluded from subpart F income under the subpart F high-tax exception ... in the appropriate column on line 4", `::line-4-6::b02`). Changes line 4 column (xv) only when a high-tax unit states a loss allocation; none in the scenario. Done.
7. **Totals print blank, not 0, in a column no row fills.** Columns (xi) and (xvi) always print on a row that exists. Line 5 always prints (xi) and (xvi), so a Schedule Q with nothing to add still has "one or more zero amounts" (`::who-must-file::b01`). No dollars. Done.
8. **A group whose units are all high-tax** prints its total row with 0 in columns (xi) and (xvi): the line has units, and none add. No dollars. Done.
9. **Line 1m, column (i)** takes the code of line C when the row states none: "If code 901j is entered on line A, enter on line 1m, column (i), the country code for the sanctioned country" (`::codes-for-categories-of-income::b01`). No dollars. Done.
10. **Statements not written.** Column (vii) "Other Expenses (attach statement)" and line 1f ("Attach a statement that includes all of the information requested by Schedule Q, line 1f", `::line-1-5::b03`) print their amounts; the engine writes no statement. No dollars. Not now: the engine writes no attached statement for any form yet.
11. **More than two units under a line.** The form prints two unit rows; "add to pages 1 to 4, as appropriate, new lines (3), (4), (5), etc." (`::computer-generated-schedule-q::b01`). The totals add every unit, and row (2) names the gap. Same rule as Form 5471's tables (`federal/5471/copy.ts` overflowGap). Not now: a third row is a computer-generated schedule, which the fixed IRS PDF cannot hold, and a second copy of the schedule would read as a second category.
12. **A TOTAL row of one line with two countries.** Lines 1k, 1l, 1m and 2 have one country code cell. When TOTAL adds the row of two countries, the cell names the gap; the amounts still add. No dollars. Not now: the form gives one cell, and no text says how to name two countries in it.
13. **Line B or C missing.** A passive Schedule Q without its grouping code, or a 901j Schedule Q without its country, keeps the fact in missingInputs; the amounts print. No dollars. Done.
14. **An empty list of schedules** is an answer still missing, not a Schedule Q of zeros. The filer states at least one Schedule Q with its line A code. No dollars. Done.
15. **Amounts in functional currency, rounded to whole units.** The form asks for functional currency (page 1). Each cell rounds to the nearest unit before it adds: decision 5471-schedule-q-3. A few units at most. Done.
16. **Blank or 0 (blind fill, 2026-11-29).** The blind preparer wrote 0 where the engine leaves a cell blank: a group total whose only unit is high-tax (column (ii) of lines 1g and 1h), line 5 column (xii) with no creditable tax, and line 5 column (ii) of a schedule with nothing in it. No text says blank or 0. The engine prints a total only in a column some row fills, and always prints columns (xi) and (xvi) (doubts 7, 8). No dollars. Done.
17. **Line 4, column (xv), from a high-tax unit (blind fill, 2026-11-29).** The blind preparer read `::line-3-5::b01` as moving columns (ii) to (xiii) and (xvi), but carried the unit's column (xv) too, so that line 4 column (xvi) is (xi) less (xv). The engine does the same (doubt 6); both fills agree. Dollars only when a high-tax unit states a loss allocation. Done.

## Pattern change

None. Schedule Q follows the pattern Form 5471 set for its parts: one fact attached to the corporation (`foreign_corporation.<slug>.schedule_q`, built with the parent's part-key helper), and copies from the form's own `spec.ts`. No proposal for a discussion.

## Links to join

Schedule Q sends no amount to Form 1040. `form5471ScheduleQGroupTotals(inputs)` in `copies.ts` gives each corporation's income groups added across all its Schedules Q (the same sum as TOTAL). When the receiving worksheet or schedule has rules, it can read them instead of a stated answer. Not joined to Worksheet A (2026-11-29): the engine computes no Worksheet A line. Form 5471 Schedule I lines 1e to 1h are the stated results of lines 53, 57, 61 and 67 (`federal/5471/incomeBindings.ts`), and each of those lines comes after the worksheet's own steps (the de minimis and full inclusion tests, the high-tax exception, the deductions), so the group totals have no line to replace without new worksheet rules.

| Receiving line | Comes from (Schedule Q) |
| --- | --- |
| Form 5471 Worksheet A line 1a (dividends, interest, rents, royalties, annuities) | line 1a column (ii) |
| Worksheet A line 1b (income equivalent to interest) | line 1e column (ii) |
| Worksheet A lines 1c, 1g, 1h (notional principal contracts, payments in lieu of dividends, personal service contracts) | line 1f column (ii), split by the line 1f statement |
| Worksheet A line 1d (foreign currency gain) | line 1d column (ii) |
| Worksheet A line 1e (commodities) | line 1c column (ii) |
| Worksheet A line 1f (certain property transactions) | line 1b column (ii) |
| Worksheet A lines 3, 4, 6 (sales, services, insurance) | lines 1g, 1h, 1j column (ii) |
| Worksheet A lines 13b, 13d, 13e (expenses of foreign personal holding company income) | lines 1a to 1f columns (iii), (iv), and (v) to (x) |
| Worksheet A lines 13i, 14f, 15f, 16f (high-tax exception) | the units of lines 1a to 1j with column (xiv) checked |
| Worksheet A lines 19, 20, 21 | lines 1k, 1l, 1m column (ii) |
| Form 5471 Schedule I lines 1e to 1h | Worksheet A lines 53, 57, 61, 67 (the parent's stated answers today) |
| Schedule I-1 line 7 (taxes of the tested income group, dollars) | line 3 column (xii) (also Form 1118 Schedule D column 8, `irs-1118-inst-2025`) |
| Schedule I-1 line 6 (tested income) | line 3 column (xi), in functional currency |
| Form 1118 Schedule C column 6 (corporate) | column (xvi) of each subpart F income group |

## Second opinions

- **Blind fill (2026-11-29).** A preparer filled 15 cases from the blank form and the instructions only. 86 of 93 cells agree. Five differ only as blank against 0 (doubt 16). Two differ by 1 unit, from rounding (decision 5471-schedule-q-3).
- **PolicyEngine-US 2.155.1** (commit c44636b2b7): it does not model Form 5471, controlled foreign corporations, subpart F or tested income. No variable or parameter names them, so there is nothing to compare.
- **IRS Direct File:** it does not support a shareholder of a foreign corporation, and no checkout is in the repository. Not compared.
- **Page check (2026-11-29).** Every printed cell of the three naean copies, Schedule 1 line 8n and Form 1040 worked again by hand from the instructions and the facts; all agree.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header names and numbers | Stated rule (`::specific-instructions-for-schedule-q::b01`) |
| Lines A to E | Stated rule; TOTAL's lines B, C, E own reading (doubts 4, 5) |
| Unit rows, all columns but (xi), (xvi) | Stated answers |
| Columns (xi) and (xvi), every row | Stated rule (the column headings) |
| Lines 1a to 1j, 3 and 4 totals | Published example with numbers (`::line-1-5::b05`, `::line-4-6::b02`) |
| Line 4 column (xv) | Own reading (doubt 6); the blind fill agrees |
| Rounding before a total adds | Decision 5471-schedule-q-3 |
| Line 5 | Decision 5471-schedule-q-2 |
| Column (xii) | Decision 5471-schedule-q-1 |
| TOTAL copy | Stated rule; unit merge own reading (doubt 3) |
| Row (2) with more than two units, TOTAL country code of two countries | Unsupported (doubts 11, 12) |
