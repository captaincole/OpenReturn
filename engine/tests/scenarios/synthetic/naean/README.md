# naean — a minority owner of an English company, with Schedule Q (synthetic)

Naean Corrowfield is single and lives in Reno, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She is a sensor engineer (one W-2). She owns 12% of Harrowgate Instruments Limited, an English instrument maker that a foreign group controls. The company is a controlled foreign corporation, and she is not related to the group: an unrelated section 958(a) U.S. shareholder of a foreign-controlled CFC, Category 5b. So her Form 5471 completes page 1 and Schedule I, and she attaches separate Schedule Q (the chart on page 8 of the instructions). The company has a branch in Dublin, a second tested unit. Its books are in pounds sterling. She takes the standard deduction. The return is federal only: Nevada has no income tax.

The Schedule Q amounts are her stated answers from the income group schedules the company sends its U.S. shareholders. Column (xii) is stated in U.S. dollars (decision 5471-schedule-q-1). Her Schedule I amounts are her adviser's Worksheet A results; Schedule Q sends nothing to Form 1040.

The Dublin branch's income is tested income; the English unit's is not, because the company applies the GILTI high-tax exclusion to it (the column (xiv) box on Schedule Q line 3(1)). She owns her stock directly (Category 5b), so she attaches separate Schedule I-1 and figures her GILTI inclusion on Form 8992 and its Schedule A. Form 8992 Part II line 5 goes to Schedule 1 line 8o.

Forms that file: Form 1040, Schedule 1, Form 5471, Schedule Q (three copies: GEN, PAS, TOTAL), Schedules I-1 and P (Form 5471), Form 8992 and Schedule A (Form 8992). The expected values check the first copy of Schedule Q; the TOTAL copy is checked in the unit tests. The goldens also hold Schedule I-1, Schedule A and Form 8992.

## Schedule I-1: what the answers rest on

Schedule Q's income groups give every line; where they state too little, the plainest consistent amount is used (`corporation.ts`).

- Line 1, "Enter the CFC's gross income" (`irs-5471-inst-2025::sec::line-1-4::b01`): the gross income of the subpart F income groups and the tested units, £2,850,000. It leaves out the residual group (£70,000), which is "not of a type that is included in one of the subpart F income groups or a tested income group" (`::line-4-6::b01`) and has no exclusion line on Schedule I-1, and the recaptured subpart F income, which adds no gross income.
- Line 2b, subpart F gross income "computed after application of the high-tax exception" (`::line-2b-2::b01`): the groups that are not high-taxed, £370,000.
- Line 2c, the income excluded by the subpart F high-tax exception, "include amounts excluded from tested income under Regulations section 1.951A-2(c)(7)" (`::line-2c::b01`): the English unit's sales income and tested income, £1,580,000.
- Lines 5, 7 and 9a: the Dublin tested unit's expenses, taxes and interest from Schedule Q line 3(2).
- Line 8 (QBAI): no tangible property is stated (a Category 5b filer files no Schedule F), so QBAI is 0 and the inclusion is her whole share of tested income.
- Schedule A: she holds 12% of the stock all year, so her shares are 12% of the Schedule I-1 dollars, kept to the cent.

## What still waits

Schedule P (Form 5471) waits for its answers. It sends no amount to Form 1040.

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

## Hand check: Schedule I-1, Form 8992 and Form 1040

| Line | Rule | Value |
| --- | --- | --- |
| Sch I-1 line 1 | 480,000 + 8,000 + 2,300,000 + 62,000 | 2,850,000 |
| Sch I-1 line 2b, 2c, 3 | 240,000 + 60,000 + 8,000 + 62,000; 180,000 + 1,400,000 | 370,000; 1,580,000; 1,950,000 |
| Sch I-1 line 4, 5 | 2,850,000 − 1,950,000; 560,000 + 10,000 + 8,000 + 30,000 + 40,000 + 31,250 | 900,000; 679,250 |
| Sch I-1 line 6 | 900,000 − 679,250 (Schedule Q line 3, (xi)); ÷ 0.759 (IRS 2025 average) = 290,843.21 | £220,750; $290,843 |
| Sch I-1 line 7 | 31,250 ÷ 0.759 | $41,173 |
| Sch I-1 line 9a, 9d | 10,000 + 8,000; ÷ 0.759 | £18,000; $23,715 |
| Sch A row 1 (e), (j) | 12% of 290,843 and 23,715 | 34,901.16; 2,845.80 |
| 8992 Part I line 1, 3 | Sch A line 1 (e) | 34,901 |
| 8992 Part II line 2 | no QBAI | blank |
| 8992 Part II line 3a, 3c | Sch A line 1 (j) | 2,846 |
| 8992 Part II line 4 | 0 − 2,846; if zero or less, 0 | 0 |
| 8992 Part II line 5 | 34,901 − 0 | 34,901 |
| Schedule 1 line 8n | Schedule I 1e + 1f + 1g + 1h | 29,410 |
| Schedule 1 line 8o | Form 8992 Part II line 5 | 34,901 |
| Schedule 1 line 9, 10 | 29,410 + 34,901 | 64,311 |
| 1040 line 1a, 1z | W-2 box 1 | 145,000 |
| 1040 line 8 | Schedule 1 line 10 | 64,311 |
| 1040 line 9, 11a | 145,000 + 64,311 | 209,311 |
| 1040 line 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 209,311 − 15,750 | 193,561 |
| 1040 line 16 | single rates: 17,651 + (193,561 − 103,350) × 24% = 39,301.64 | 39,302 |
| 1040 line 25a, 33 | W-2 box 2 | 24,800 |
| 1040 line 37 | 39,302 − 24,800 | 14,502 |

The rendered Schedule I-1, Schedule A and Form 8992 were read: every value sits in its box.
