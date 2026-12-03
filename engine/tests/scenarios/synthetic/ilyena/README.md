# ilyena — two Schedules B (Form 1116): a carryover used, a carryover that expires (synthetic)

Ilyena Corvane is single and lives in Austin, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She is a materials scientist. Her employer sent her to Stuttgart for four months, and Germany taxed those wages: general category income. Her brokerage account holds Canadian government bonds: passive category interest, with Canadian tax withheld. Both categories carry unused foreign tax from earlier years, and she states it by year from her 2024 Schedules B. So Form 1116 files twice and Schedule B files twice, one copy for each category. The return is federal only: Texas has no income tax.

- Passive: the credit's limit is more than this year's tax, so the carryover is used, oldest year first (line 4). Lines 2a to 2c adjust it first: last year's estimated carryback was too high, Canada refunded part of the 2019 tax, and an audit raised 2021.
- General: this year's tax is more than the limit. The 2015 carryover expires (line 5), and this year's excess is carried forward (line 8). Nothing goes back to 2024 (line 7 is 0): the 2015, 2018 and 2023 carryovers outlived 2024, so they used up its excess limitation first.

`jesse` covers one category with excess foreign taxes and a negative line 2a. The golden PDF and the expected values of Schedule B are copy 0, the passive copy; the unit tests (`tests/unit/federal/1116-schedule-b/form.test.ts`) check the general copy.

No input documents: the facts are the boxes as the W-2 and the 1099-INT would print them, and the stated answers.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Lonestar Alloy Research | box 1 $160,000 (the Stuttgart wages in it) |
| 1099-INT, Bluebonnet Brokerage | box 1 $9,500; box 6 $380; box 7 Canada |
| Stated German tax (general) | wages $40,000; tax $12,000 (EUR 11,040) |
| Passive carryover by year (2024 line 8) | 2016 $350; 2019 $420; 2021 $600; 2024 $250 |
| Passive adjustments | 2a: estimate $100, actual $60; 2b: 2019 −$70; 2c "2021 audit": 2021 +$30 |
| General carryover by year | 2015 $700; 2018 $1,200; 2023 $900 |
| Carryback to 2024 | passive $0; general $0 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1040 line 15, 16 | 169,500 − 15,750; tax on 153,750 | 153,750; 29,747 |
| Passive 1116 lines 3f, 3g, 7 | 9,500 / 169,500 = 0.0560; 15,750 × 0.056; 9,500 − 882 | 0.056; 882; 8,618 |
| Passive 1116 lines 19, 21 | 8,618 / 153,750 = 0.0561; × 29,747 | 0.0561; 1,669 |
| Passive Sch B line 1 | last year's line 8 by year | 0, 350, 0, 0, 420, 0 / 770; 600, 0, 0, 250; 1,620 |
| Passive Sch B line 2a (xii) | 100 − 60 | 40 |
| Passive Sch B lines 2b (v), 2c (ix) | stated | −70; 30 "2021 audit" |
| Passive Sch B line 3 | line 1 + line 2 | 350 (ii), 350 (v), 700 (vii); 630 (ix), 290 (xii); 1,620 |
| Passive 1116 lines 10, 11, 24 | Sch B line 3 (xiv); 380 + 1,620; smaller of 2,000 and 1,669 | 1,620; 2,000; 1,669 |
| Passive excess limitation | 1,669 − 380 | 1,289 |
| Passive Sch B line 4 | oldest first: 350, 350, then 589 of 630 | −350 (ii), −350 (v), −700 (vii, viii); −589 (ix); −1,289 |
| Passive Sch B line 5 | 2015 had nothing | 0 |
| Passive Sch B line 8 | line 3 + line 4 | 41 (ix), 290 (xii), 0 (xiii); 331 |
| General 1116 lines 3f, 3g, 7 | 40,000 / 169,500 = 0.2360; 15,750 × 0.236; 40,000 − 3,717 | 0.236; 3,717; 36,283 |
| General 1116 lines 10, 21, 24 | Sch B line 3 (xiv); 29,747 × 0.236; smaller of 14,800 and 7,020 | 2,800; 7,020; 7,020 |
| General Sch B lines 1, 3 | stated | 700 (i), 1,200 (iv), 1,900 (vii); 900 (xi); 2,800 |
| General Sch B line 5 | 2015 expires | −700 |
| General Sch B line 6 | 12,000 − 7,020 | 4,980 |
| General Sch B line 7 | stated carryback; 2024 had no room left | 0 |
| General Sch B line 8 | 1,200 (iv), 1,200 (vii, viii); 900 (xi); 4,980 − 0 (xiii) | 4,980 (xiii); 7,080 |
| Part IV, Schedule 3 line 1 | 1,669 + 7,020 | 8,689 |
| 1040 line 22 | 29,747 − 8,689 | 21,058 |

## Form 6251 (added 2026-12-02)

Form 6251 files by its own lines: line 7 ($21,164) is more than line 10 ($21,058), statement 1 of who must file. Line 8, the AMT foreign tax credit, is line 35 of the AMT Forms 1116, figured without the simplified limitation election (decision 6251-2): line 3a is 0 (no standard deduction for the AMT), so lines 6 are 0; line 18 is Form 6251 line 4 ($169,500) and line 20 is line 7 ($21,164). General: 40,000 / 169,500 = 0.2360 × 21,164 = 4,995, below its 12,000 of tax. Passive: 9,500 / 169,500 = 0.0560 × 21,164 = 1,185, so line 24 is its 380 of tax. Line 8 is 5,375 and line 9 is 15,789, below line 10, so line 11 is 0. The facts state no AMT foreign tax credit carryovers (`prior_year.amt_foreign_tax_carryover_passive` and `_general`, 0), since the regular carryovers are above 0.

The minimum tax is 0 after the credit, so Form 1040 keeps the values it had before Form 6251 filed (line 18 $29,747, line 22 $21,058, line 24 $21,058, line 34 $3,942). Schedule 2 files: its lines 2 and 3 and Form 1040 line 17 print 0. The scenario lists Form 6251 and Schedule 2 so its test covers this.
