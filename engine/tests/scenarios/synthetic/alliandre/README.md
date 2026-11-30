# alliandre — GILTI from a Form 5471 Schedule I-1 (synthetic)

Alliandre Marivaine is single and lives in Nashville, Tennessee. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She is an optical engineer (one W-2). She owns 15% of Kaasveld Precisie B.V., a Dutch maker of precision optics that a German group controls. The company is a controlled foreign corporation through the group's U.S. subsidiary, and she is not related to the group: an unrelated section 958(a) U.S. shareholder of a foreign-controlled CFC, Category 5b. So her Form 5471 completes page 1 and Schedule I, and she attaches separate Schedule I-1 (the chart on page 8 of the instructions). The company's books are in euros. It has no subpart F income: all of its income is tested income.

She is a U.S. shareholder, so she figures her GILTI inclusion on Form 8992 and its Schedule A. Schedule A reads the company from her Form 5471: its name, its reference ID ("the reference ID number on Form 5471 and the reference ID number used on Schedule A ... must be the same", `irs-8992-inst-2025::sec::schedule-a::b03`) and column (c), "the U.S. dollar amount of tested income ... from line 6 of Schedule I-1" (`::b03`). Her pro rata shares (columns (e) to (j), "as determined under Regulations section 1.951A-1(d)") are on no form the engine computes, so she states them: her adviser's 15% of each Schedule I-1 amount. Form 8992 Part II line 5 goes to Schedule 1 line 8o and Form 1040 line 8. She takes the standard deduction. The return is federal only: Tennessee has no income tax.

Separate Schedules P and Q also file for a Category 5b filer. Their answers are not stated, so each lists its fact as a missing input; neither sends an amount to Form 1040.

Forms that file: Form 1040, Schedule 1, Form 5471, Schedule I-1 (Form 5471), Schedule P (Form 5471), Schedule Q (Form 5471), Form 8992, Schedule A (Form 8992). The goldens hold Form 5471, Schedule I-1, Schedule A, Form 8992, Schedule 1 and Form 1040.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Cumberland Optics Inc | box 1 $152,000, box 2 $26,400 |
| Kaasveld: category, stock | 5b; 15% of the voting stock |
| Kaasveld: Schedule I | no amounts |
| Kaasveld: Schedule I-1 (EUR) | gross income 4,200,000; deductions 3,180,000; taxes 255,000; quarter closes 2,100,000, 2,140,000, 2,180,000, 2,220,000; interest expense 90,000; interest income 12,000 |
| Schedule A shares | (e) $172,686, (g) $365,688, (i) $2,032, (j) $15,237 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Sch I-1 line 6 | 4,200,000 − 3,180,000; ÷ 0.886 (IRS 2025 average, decision 5471-schedule-i-1-1) | €1,020,000; $1,151,242 |
| Sch I-1 line 7 | 255,000 ÷ 0.886 | $287,810 |
| Sch I-1 line 8 | (2,100,000 + 2,140,000 + 2,180,000 + 2,220,000) ÷ 4; ÷ 0.886 | €2,160,000; $2,437,923 |
| Sch I-1 line 9d, 10c | 90,000 ÷ 0.886; 12,000 ÷ 0.886 | $101,580; $13,544 |
| Sch A row 1 (a), (b), (c) | Form 5471 name and reference ID; Sch I-1 line 6 | Kaasveld Precisie B.V.; KAASVELD2016; 1,151,242 |
| Sch A row 1 (e), (g), (i), (j) | her shares: 15% of 1,151,242, 2,437,923, 13,544, 101,580 | 172,686; 365,688; 2,032; 15,237 |
| 8992 Part I line 1, 3 | Sch A line 1 (e) | 172,686 |
| 8992 Part II line 2 | 10% of 365,688 | 36,569 |
| 8992 Part II line 3c | 15,237 − 2,032 | 13,205 |
| 8992 Part II line 4 | 36,569 − 13,205 | 23,364 |
| 8992 Part II line 5 | 172,686 − 23,364 | 149,322 |
| Sch A row 1 (k), (l) | 172,686 ÷ 172,686; 1.0000 × 149,322 | 1.0000; 149,322 |
| Schedule 1 line 8o, 9, 10 | Form 8992 Part II line 5 | 149,322 |
| 1040 line 9, 11a | 152,000 + 149,322 | 301,322 |
| 1040 line 15 | 301,322 − 15,750 | 285,572 |
| 1040 line 16 | single rates: 57,231 + (285,572 − 250,525) × 35% = 69,497.45 | 69,497 |
| 1040 line 37 | 69,497 − 26,400 | 43,097 |

The rendered Form 8992 and Schedule A were read page by page: every value sits in its box.
