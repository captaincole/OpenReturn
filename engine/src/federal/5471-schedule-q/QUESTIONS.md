# Schedule Q (Form 5471): open questions

Schedule Q reports a controlled foreign corporation's income, deductions, taxes and assets by income group. The engine prints one copy for each Schedule Q the filer states for a corporation, then a TOTAL copy when the corporation has two or more separate categories. Every amount is the filer's stated answer from the corporation's books; the engine adds the totals and figures columns (xi) and (xvi). No amount reaches Form 1040.

## Two texts conflict

Both are decided and recorded in `DECISIONS.md`, with a `DECISION` comment above the code (`layout.ts`).

1. **5471-schedule-q-1: column (xii) is stated in U.S. dollars.** The engine translates nothing.
2. **5471-schedule-q-2: line 5 adds line 2.** The form prints "Total" below every line; recaptured income can also be in another group.

## Doubts with no conflicting text

1. **Who completes it.** The chart on page 8 checks Separate Schedule Q for Categories 4, 5a and 5b. The chart is an image; its text block (`irs-5471-inst-2025::sec::schedule-a::b01`) names the row only. A dormant corporation's summary filing completes no Schedule Q (`::dormant-foreign-corporations::b01`). No dollars.
2. **The order of the copies.** Each stated Schedule Q prints in the order stated, then TOTAL. No text sets an order. No dollars.
3. **TOTAL adds the same unit into one row.** "aggregates all amounts listed for each line and column in all other Schedules Q" (`::codes-for-categories-of-income::b01`). Rows with the same unit name, country code and column (xiv) box add into one row; a unit with the box stays apart from the same unit without it, so each total keeps its own rule. No dollars on any total.
4. **TOTAL's lines B, C and E.** Lines B and C name one category's grouping and country, so they stay blank on TOTAL. Line E is checked only when every Schedule Q it adds is for FOGEI or FORI (`::codes-for-passive-groups::b04` asks for a separate Schedule Q for that income). No dollars.
5. **TOTAL's line D.** Both boxes when it adds U.S. and foreign source schedules: "the taxpayer may check both boxes on line D" (`::codes-for-passive-groups::b03`). The engine checks both when both apply. No dollars.
6. **Line 4, column (xv).** Line 4's units print no column (xv). The line 4 total adds the column (xv) of each high-tax unit of lines 1a to 1j that moves there ("plus the sum of amounts excluded from subpart F income under the subpart F high-tax exception ... in the appropriate column on line 4", `::line-4-6::b02`). Changes line 4 column (xv) only when a high-tax unit states a loss allocation; none in the scenario.
7. **Totals print blank, not 0, in a column no row fills.** Columns (xi) and (xvi) always print on a row that exists. Line 5 always prints (xi) and (xvi), so a Schedule Q with nothing to add still has "one or more zero amounts" (`::who-must-file::b01`). No dollars.
8. **A group whose units are all high-tax** prints its total row with 0 in columns (xi) and (xvi): the line has units, and none add. No dollars.
9. **Line 1m, column (i)** takes the code of line C when the row states none: "If code 901j is entered on line A, enter on line 1m, column (i), the country code for the sanctioned country" (`::codes-for-categories-of-income::b01`). No dollars.
10. **Statements not written.** Column (vii) "Other Expenses (attach statement)" and line 1f ("Attach a statement that includes all of the information requested by Schedule Q, line 1f", `::line-1-5::b03`) print their amounts; the engine writes no statement. No dollars.
11. **More than two units under a line.** The form prints two unit rows; "add to pages 1 to 4, as appropriate, new lines (3), (4), (5), etc." (`::computer-generated-schedule-q::b01`). The totals add every unit, and row (2) names the gap. Same rule as Form 5471's tables (`federal/5471/copy.ts` overflowGap).
12. **A TOTAL row of one line with two countries.** Lines 1k, 1l, 1m and 2 have one country code cell. When TOTAL adds the row of two countries, the cell names the gap; the amounts still add. No dollars.
13. **Line B or C missing.** A passive Schedule Q without its grouping code, or a 901j Schedule Q without its country, keeps the fact in missingInputs; the amounts print. No dollars.
14. **An empty list of schedules** is an answer still missing, not a Schedule Q of zeros. The filer states at least one Schedule Q with its line A code. No dollars.
15. **Amounts in functional currency, rounded to whole units.** The form asks for functional currency (page 1). Each cell rounds to the nearest unit before it adds (CLAUDE.md rounding), as Form 5471 does. A few units at most.

## Links to join

Schedule Q sends no amount to Form 1040. `form5471ScheduleQGroupTotals(inputs)` in `copies.ts` gives each corporation's income groups added across all its Schedules Q (the same sum as TOTAL). When the receiving worksheet or schedule has rules, it can read them instead of a stated answer.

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

## Proposals for a discussion

None.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header names and numbers | Stated rule (`::specific-instructions-for-schedule-q::b01`) |
| Lines A to E | Stated rule; TOTAL's lines B, C, E own reading (doubts 4, 5) |
| Unit rows, all columns but (xi), (xvi) | Stated answers |
| Columns (xi) and (xvi), every row | Stated rule (the column headings) |
| Lines 1a to 1j, 3 and 4 totals | Published example with numbers (`::line-1-5::b05`, `::line-4-6::b02`) |
| Line 4 column (xv) | Own reading (doubt 6) |
| Line 5 | Decision 5471-schedule-q-2 |
| Column (xii) | Decision 5471-schedule-q-1 |
| TOTAL copy | Stated rule; unit merge own reading (doubt 3) |
| Row (2) with more than two units, TOTAL country code of two countries | Unsupported (doubts 11, 12) |
