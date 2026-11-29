# selucia — Schedule A (Form 8992), twelve CFCs (synthetic)

Selucia and Davram Marrowind are married and file jointly. They live in Houston, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand, then locked (`verification: "unverified"`).

Each has a W-2. Selucia also owns stock in twelve controlled foreign corporations (CFCs). She is their U.S. shareholder, so she files Schedule A (Form 8992). Each CFC is one stated answer, `cfc_tested_item.<slug>`, with the amounts of its Schedule I-1 (Form 5471) in U.S. dollars and her pro rata share of each. The return is federal only: Texas has no income tax.

Schedule A never files alone, so the couple answer `decisions.scope.must_file_8992` = true and Form 8992 files with it. Form 8992 has no rules yet: its lines are blank, and the inclusion ($1,000,124, Part II line 5 by Schedule A's own computation) does not reach Schedule 1 line 8o or Form 1040. Schedule A sends nothing to Form 1040 itself. `expected.ts` locks only the Form 1040 lines the inclusion does not change; total income, tax and the refund below are what the engine prints today, and they change when Form 8992 gets its rules.

Forms that file: Form 1040, Form 8992 (no rules yet), Schedule A (Form 8992) (page 1 and one continuation sheet).

## What it covers

- Ten CFCs on page 1 and two on the continuation sheet, with the sheet's own totals.
- Eight tested income CFCs and four tested loss CFCs; shares of 50%, 60%, 80% and 100%.
- Cents: a share of $304,400.32 and a tested loss of $40,000.80.
- A prior name in column (a); EINs and reference IDs in column (b).
- QBAI on tested income CFCs only; tested loss QBAI amounts on tested loss CFCs only.
- Tested interest income and expense on both kinds.
- Column (k) to four places, and column (l) from Form 8992, Part II, line 5.
- A joint return: both names as the person filing, Selucia as the U.S. shareholder, her SSN in item B.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Total (c) | 420,000 + 380,500.40 + 615,250 + 210,000 + 95,000 + 512,000 + 88,000 + 164,000 | 2,484,750 |
| Total (d) | 150,000 + 60,000 + 40,000.80 + 25,000 | 275,001 |
| Total (e) | 420,000 + 304,400.32 + 307,625 + 126,000 + 95,000 + 256,000 + 70,400 + 164,000 = 1,743,425.32 | 1,743,425 |
| Total (f) | 150,000 + 36,000 + 40,000.80 + 25,000 | 251,001 |
| Total (g) | sum of QBAI | 5,900,000 |
| Total (h) | 25,000 + 4,800 + 3,000 + 2,000 | 34,800 |
| Total (i) | 8,000 + 6,000 + 2,000 + 1,500 + 10,000 + 3,000 + 500 | 31,000 |
| Total (j) | 30,000 + 12,500 + 4,000 + 1,200 + 45,000 + 22,000 + 5,000 + 9,000 | 128,700 |
| Form 8992 Part I line 3 | 1,743,425 − 251,001 | 1,492,424 |
| Form 8992 Part II line 2 | 10% of 5,900,000 | 590,000 |
| Form 8992 Part II line 3c | 128,700 − 31,000 | 97,700 |
| Form 8992 Part II line 4 | 590,000 − 97,700 | 492,300 |
| Form 8992 Part II line 5 | 1,492,424 − 492,300 | 1,000,124 |
| Row 1 (k), (l) | 420,000 / 1,743,425 = 0.24090 → 0.2409; × 1,000,124 = 240,929.87 | 0.2409; 240,930 |
| Row 2 (k), (l) | 304,400 / 1,743,425 = 0.17460 → 0.1746; 174,621.65 | 0.1746; 174,622 |
| Row 4 (k), (l) | 307,625 / 1,743,425 = 0.17645 → 0.1764; 176,421.87 | 0.1764; 176,422 |
| Row 6 (k), (l) | 0.07227 → 0.0723; 72,308.97 | 0.0723; 72,309 |
| Row 7 (k), (l) | 0.05449 → 0.0545; 54,506.76 | 0.0545; 54,507 |
| Row 9 (k), (l) | 0.14684 → 0.1468; 146,818.20 | 0.1468; 146,818 |
| Row 10 (k), (l) | 0.04038 → 0.0404; 40,405.01 | 0.0404; 40,405 |
| Sheet row 1 (k), (l) | 0.09407 → 0.0941; 94,111.67 | 0.0941; 94,112 |
| Total (k), (l) | the ratios add to 1.0000; 1,000,124 × 1.0000 | 1.0000; 1,000,124 |
| Sheet totals | rows 11 and 12 only | (c) 164,000; (d) 25,000; (i) 3,500; (l) 94,112 |
| 1040 line 1a, 9, 11a | W-2 box 1: 180,000 + 60,000 | 240,000 |
| 1040 line 12e | joint standard deduction | 31,500 |
| 1040 line 15 | 240,000 − 31,500 | 208,500 |
| 1040 line 16 | 2,385 + 8,772 + 24,145 + 24% × 1,800 | 35,734 |
| 1040 line 25a | W-2 box 2: 32,000 + 6,500 | 38,500 |
| 1040 line 34, 35a | 38,500 − 35,734 | 2,766 |

Row 1 with the exact ratio would be $240,935: decision 8992-schedule-a-1 in `engine/src/federal/8992-schedule-a/DECISIONS.md`.
