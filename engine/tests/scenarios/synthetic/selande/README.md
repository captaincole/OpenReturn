# selande — positions contrary to regulations on Form 8275-R (synthetic)

Selande Varrowmere is single and lives in Fort Worth, Texas. Every name, amount and position here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`).

She runs a data consulting business (Schedule C). She is also a limited partner in a self-storage partnership; its Schedule K-1 (Form 1065) reports a box 1 loss of $18,400. She takes three positions that are contrary to Treasury regulations and discloses them:

- She deducts the interest on a 2023 income tax deficiency as a business expense (Schedule C line 16b), against Temporary Regulations section 1.163-9T(b)(2)(i)(A).
- She deducts a certificate program (part of Schedule C line 27b), against Regulations section 1.162-5(b)(3)(i).
- She treats the partnership loss as nonpassive, against Temporary Regulations section 1.469-5T(e)(2).

The positions are invented to test the form. The return takes the treatment she claims; the engine does not judge a position.

She takes the standard deduction. The return is federal only: Texas has no income tax. No input documents: the K-1 fact holds the boxes as printed.

Forms that file: Form 1040, Schedules 1, 2, C, E and SE, Forms 172, 8995 and 8275-R (two copies). Form 172 files because the return has a business loss; its line 1 is above 0, so there is no net operating loss.

## What the scenario covers

- Two Forms 8275-R. Copy 1 holds her own two items. Copy 2 holds the partnership item and Part III: "a separate Form 8275-R for items reported by each entity" (`irs-8275r-inst-2025::sec::how-to-file::b01`).
- Column (f) reads the engine line that an item names: Schedule C line 16b on copy 1, Schedule E line 28 column (i) on copy 2. Line 2 states its amount, because the item is only part of line 27b.
- Part IV continues what lines 1 and 2 cannot hold: the column (a) citation of line 1 (20 characters; the box holds 19), the end of line 2's column (c), and the end of each Part II explanation.
- The expected values and the golden PDF check copy 1. Copy 2 is checked in `tests/unit/federal/8275-r/form.test.ts`, with the other branches: more than six items, a foreign entity, a Part IV that overflows, and the gaps of column (f).

## Inputs

| Input | Values |
| --- | --- |
| Schedule C, Varrowmere Data Consulting | receipts $184,000; interest (line 16b) $2,840; legal $3,200; office $1,900; supplies $1,150; other expenses: certificate program $6,500, software $2,400 |
| K-1, Brazos Bend Storage Partners LP (00-0008275) | limited partner; box 1 −$18,400; materially participates (her position); basis $60,000, all at risk |
| Form 8275-R copy 1 | two items: interest (reads Schedule C line 16b), education (states $6,500) |
| Form 8275-R copy 2 | one item: the K-1 loss (reads Schedule E line 28 row A column (i)); Part III: the partnership, calendar 2025, e-file |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8275-R name, number | names and SSN shown on the return | Selande Varrowmere, 400-00-8275 |
| 8275-R foreign entity lines | no foreign entity | blank |
| 8275-R line 1 (a) | 20 characters; the widget holds 19 | See Part IV |
| 8275-R line 1 (b), (d), (e) | stated | Interest; Sch C; 16b |
| 8275-R line 1 (c) | 47 characters a row, two rows | fits in two rows |
| 8275-R line 1 (f) | Schedule C line 16b | 2,840 |
| 8275-R line 2 (a), (b), (d), (e) | stated | 1.162-5(b)(3)(i); Education; Sch C; 27b |
| 8275-R line 2 (c) | two rows, the rest in Part IV | "... course fees" / Part IV row 2 |
| 8275-R line 2 (f) | stated, part of line 27b ($8,900) | 6,500 |
| 8275-R Part II lines 1, 2 | 118 characters on row 1, 121 on rows 2 and 3 | three rows each, the rest in Part IV |
| 8275-R Part IV | Part I entries first, then Part II; each entry starts a row | rows 1 to 10; rows 11 to 28 blank |
| 8275-R Part III (copy 1) | no pass-through item | blank |
| 8275-R copy 2 line 1 (f) | Schedule E line 28 row A column (i) | 18,400 |
| 8275-R copy 2 Part III | stated | the partnership, 00-0008275, 01/01/2025 to 12/31/2025, e-file |
| Schedule C lines 28, 31 | 2,840 + 3,200 + 1,900 + 1,150 + 8,900; 184,000 − 17,990 | 17,990; 166,010 |
| Schedule E line 28 (i), 32, 41 | nonpassive loss, within basis and at risk | 18,400; −18,400; −18,400 |
| 1040 line 8 | Schedule 1 line 10: 166,010 − 18,400 | 147,610 |
| 1040 line 10 | half of the SE tax | 11,728 |
| Schedule 2 / 1040 line 23 | 166,010 × 92.35% = 153,310.24 × 15.3% (below $176,100) | 23,456 |
| 1040 line 11a | 147,610 − 11,728 | 135,882 |
| Form 8995 lines 1i, 5 | Schedule C 166,010 − 11,728 (the K-1 prints no section 199A amounts); 20% | 154,282; 30,856 |
| Form 8995 line 14, 15; 1040 line 13a | 20% of 120,132 (135,882 − 15,750), the smaller | 24,026 |
| Form 172 line 1 | 135,882 − 15,750, above 0: no net operating loss | 120,132 |
| 1040 line 15 | 135,882 − 15,750 − 24,026 | 96,106 |
| 1040 line 16 | tax table 96,100–96,150, single | 16,062 |
| 1040 line 24, 37 | 16,062 + 23,456; no payments | 39,518 |

The rendered Form 8275-R (both copies, `renderScenario.ts` without `--golden`) was opened and each value sits in its box.
