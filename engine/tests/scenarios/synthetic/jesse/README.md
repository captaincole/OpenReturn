# jesse — Schedule B (Form 1116) with excess foreign taxes (synthetic)

Jesse Halloran is single and lives in Tampa, Florida. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She is a naval architect. Her employer sent her to Osaka for three months, and Japan taxed those wages at 30%: general category income, taxed more than the credit's limit. She carries unused foreign tax from earlier years and states it by year from her 2024 Schedule B. The 2024 carryback to 2023 turned out $50 larger than last year's estimate, so line 2a takes $50 off the 2024 column. Form 1116 and Schedule B file once each. The return is federal only: Florida has no income tax.

This year has excess foreign taxes, so no carryover is used (line 4 is blank). The 2015 carryover expires (line 5). This year's excess is line 6. None of it goes back to 2024 (line 7 is 0): 2024 had excess foreign taxes of its own (line 1, column (xii), and its carryback to 2023), so it was not an excess limitation year. All of line 6 goes forward (line 8). `ilyena` covers a carryover that is used.

No input documents: the facts are the W-2's boxes and the stated answers.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Gulfline Marine Systems | box 1 $120,000 (the Osaka wages in it) |
| Stated Japanese tax (general) | wages $30,000; tax $9,000 (JPY 1,350,000) |
| Carryover by year (2024 line 8) | 2015 $450; 2020 $800; 2024 $300 |
| Line 2a | last year's estimate $200, the actual $250 |
| Carryback to 2024 | $0 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1040 line 15, 16 | 120,000 − 15,750; tax on 104,250 | 104,250; 17,867 |
| 1116 lines 3f, 3g, 7 | 30,000 / 120,000; 15,750 × 0.25; 30,000 − 3,938 | 0.25; 3,938; 26,062 |
| 1116 lines 19, 21 | 26,062 / 104,250 = 0.2500; × 17,867 | 0.25; 4,467 |
| Sch B line 1 | last year's line 8 by year | 450 (i), 800 (vi), 1,250 (vii, viii); 300 (xii); 1,550 |
| Sch B line 2a (xii) | 200 − 250 | −50 |
| Sch B line 3 | line 1 + line 2a | 450 (i), 800 (vi), 1,250; 250 (xii); 1,500 |
| 1116 lines 10, 11, 24 | Sch B line 3 (xiv); 9,000 + 1,500; smaller of 10,500 and 4,467 | 1,500; 10,500; 4,467 |
| Sch B line 4 | no excess limitation | blank |
| Sch B line 5 | 2015 expires | −450 |
| Sch B line 6 | 9,000 − 4,467 | 4,533 |
| Sch B line 7 | stated carryback; 2024 had no excess limitation | 0 |
| Sch B line 8 | 800 (vi, vii, viii); 250 (xii); 4,533 − 0 (xiii) | 4,533 (xiii); 5,583 |
| Schedule 3 line 1, 1040 line 22 | Form 1116 line 35; 17,867 − 4,467 | 4,467; 13,400 |
