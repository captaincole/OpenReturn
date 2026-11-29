# naean — a minority owner of an English company, with Schedule Q (synthetic)

Naean Corrowfield is single and lives in Reno, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She is a sensor engineer (one W-2). She owns 12% of Harrowgate Instruments Limited, an English instrument maker that a foreign group controls. The company is a controlled foreign corporation, and she is not related to the group: an unrelated section 958(a) U.S. shareholder of a foreign-controlled CFC, Category 5b. So her Form 5471 completes page 1 and Schedule I, and she attaches separate Schedule Q (the chart on page 8 of the instructions). The company has a branch in Dublin, a second tested unit. Its books are in pounds sterling. She takes the standard deduction. The return is federal only: Nevada has no income tax.

The Schedule Q amounts are her stated answers from the income group schedules the company sends its U.S. shareholders. Column (xii) is stated in U.S. dollars (decision 5471-schedule-q-1). Her Schedule I amounts are her adviser's Worksheet A results; Schedule Q sends nothing to Form 1040.

Forms that file: Form 1040, Schedule 1, Form 5471, Schedule Q (three copies: GEN, PAS, TOTAL). The expected values check the first copy; the TOTAL copy is checked in the unit tests.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Truckee Meadows Sensor Works Inc | box 1 $145,000, box 2 $24,800 |
| Harrowgate: category, stock | 5b; 12% of the voting stock |
| Harrowgate: Schedule I | 1e $6,180, 1f $16,070, 1g $4,780, 1h $2,380 |
| Schedule Q, general category, foreign source | 1g (two units, the English unit high-tax), 1h, 1k, 2, 3 (two units, the English unit high-tax), 4 (two units) (`corporation.ts`) |
| Schedule Q, passive category, grouping iv | 1a (two units), 1b, 1c, 1d, 1e, 1f |

## Hand check (first copy, GEN; amounts in pounds, column (xii) in dollars)

| Line | Rule | Value |
| --- | --- | --- |
| 1g(1) (xi) | 180,000 − (60,000 + 4,000 + 2,000 + 3,000 + 6,000 + 26,250) | 78,750 |
| 1g(2) (xi); (xvi) | 240,000 − 127,000; less (xv) 10,000 | 113,000; 103,000 |
| 1g total | row (2) only: row (1) is high-tax (`::line-1-5::b04`) | (ii) 240,000, (xi) 113,000, (xvi) 103,000 |
| 1h (xi) | 60,000 − 29,375 | 30,625 |
| 1k (xi) | 8,000 − 1,000 − 1,750 | 5,250 |
| 2 (xi); (xvi) | (ii), with no deduction column; less (xv) 2,000 | 12,000; 10,000 |
| 3(1) (xi) | 1,400,000 − 1,068,000 | 332,000 |
| 3 total | row (2) only: row (1) has the GILTI high-tax exclusion (`::line-3-5::b01`) | (ii) 900,000, (xi) 220,750, (xii) 42,000 |
| 4 (ii) | 50,000 + 20,000 + 1g(1) 180,000 + 3(1) 1,400,000 (`::line-4-6::b01`) | 1,650,000 |
| 4 (x) | 6,000 + 1,250 + 26,250 + 105,000 | 138,500 |
| 4 (xi) | 1,650,000 − 1,211,250 | 438,750 |
| 4 (xiii) | 400,000 + 120,000 + 900,000 + 3,200,000 | 4,620,000 |
| 5 (ii) | 1g + 1h + 1k + 2 + 3 + 4 = 240,000 + 60,000 + 8,000 + 12,000 + 900,000 + 1,650,000 (decision 5471-schedule-q-2) | 2,870,000 |
| 5 (xii) | 20,500 + 5,900 + 2,300 + 42,000 (line 4 has none) | 70,700 |
| 5 (xi); (xvi) | 2,870,000 − 2,049,625; less (xv) 12,000 | 820,375; 808,375 |
| Schedule 1 line 8n | Schedule I 1e + 1f + 1g + 1h | 29,410 |
