# jaichim — a made-up futures and straddle trader (synthetic)

Jaichim Ostrel is single and lives in Houston, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

He has one W-2, two Form 1099-Bs that report section 1256 contracts (boxes 8–11), and a foreign currency forward with no 1099-B. He also held four straddle positions and three positions at the end of 2025. He made no mixed straddle election. He does not carry his net section 1256 contracts loss back (box D unchecked). He takes the standard deduction. The return is federal only: Texas has no income tax.

The scenario fills all three parts of Form 6781: Part I with the box D question answered no, Part II with a loss deferred by unrecognized gain on both kinds of row, and Part III. Its results reach Schedule D lines 4 and 11 and the tax on Form 1040. The published examples are unit tests (`tests/unit/federal/6781/`).

Forms that file: Form 1040, Schedule D, Form 6781.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Gulfport Marine Survey | box 1 $88,000, box 2 $9,800 |
| 1099-B, Cedar Ridge Futures LLC | box 8 ($15,600), box 9 $1,200, box 10 ($2,900), box 11 ($19,700) |
| 1099-B, Saltmarsh Clearing Corp | box 8 $6,250, box 11 $6,250 |
| Euro FX forward, no 1099-B (stated) | ($2,130) |
| Straddle: E-mini futures, the section 1256 part (stated) | sold $48,300, cost $52,700, unrecognized gain on the offsetting fund $3,100 |
| Straddle: Brightwater Mining stock, short term (stated) | sold $7,800, cost $9,950, unrecognized gain on the offsetting stock $650 |
| Straddle: gold forward, short term (stated) | sold $12,400, cost $10,100 |
| Straddle: Halvard Steel stock, long term (stated) | sold $18,900, cost $11,600 |
| Year-end positions (stated) | Tamsin $21,600 / $18,500; Ostrander $9,400 / $8,750; Pellow $4,880 / $4,610 |
| Elections A, B, C (stated) | none |
| Box D (stated) | no carryback |

## Input documents

The two 1099-Bs are made documents in `docs/`: `01-1099-b-cedar-ridge-futures.pdf` and `02-1099-b-saltmarsh-clearing.pdf`. `generate-docs.ts` renders them with `documents/form1099BFutures.ts`, the generator of the hollis scenario, from the same objects `facts.ts` holds. The straddles, the year-end positions, the elections and the box D answer have no official IRS document: they are stated answers. The W-2 has no PDF.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 6781 line 1 rows | Cedar Ridge box 11; Saltmarsh box 11; the forward | (19,700); 6,250; (2,130) |
| 6781 line 2 (b), (c) | add each column | 21,830; 6,250 |
| 6781 line 3 | 6,250 − 21,830 | (15,580) |
| 6781 line 10 row 1 | (f) 52,700 − 48,300; (h) 4,400 − 3,100 | 4,400; 3,100; 1,300 |
| 6781 line 4 | the deferred part of the section 1256 loss: smaller of (f) and (g) | 3,100 |
| 6781 line 5 | (15,580) + 3,100 | (12,480) |
| 6781 line 6 | box D not checked: "enter -0-" | 0 |
| 6781 line 7 | (12,480) + 0 | (12,480) |
| 6781 line 8 | 12,480 × 40% | (4,992) |
| 6781 line 9 | 12,480 × 60% | (7,488) |
| 6781 line 10 row 2 | (f) 9,950 − 7,800; (h) 2,150 − 650 | 2,150; 650; 1,500 |
| 6781 line 11a, 11b | short-term row 2 only; row 1 goes in Part I | (1,500); blank |
| 6781 line 12 | 12,400 − 10,100; 18,900 − 11,600 | 2,300; 7,300 |
| 6781 line 13a, 13b | by term | 2,300; 7,300 |
| 6781 line 14 | (c) − (d) of each position (a recognized loss exists) | 3,100; 650; 270 |
| Schedule D line 4, line 7 | (4,992) − 1,500 + 2,300 | (4,192) |
| Schedule D line 11, line 15 | (7,488) − 0 + 7,300 | (188) |
| Schedule D line 16 | (4,192) + (188) | (4,380) |
| Schedule D line 21 | the smaller of the loss and $3,000 | 3,000 |
| 1040 line 7a | Schedule D line 21, as a loss | (3,000) |
| 1040 line 9, 11a | 88,000 − 3,000 | 85,000 |
| 1040 line 12e | single standard deduction | 15,750 |
| 1040 line 15 | 85,000 − 15,750 | 69,250 |
| 1040 line 16 | tax table, 69,250–69,300, single | 10,155 |
| 1040 line 37 | 10,155 − 9,800 withheld | 355 |

Box D note: a carryback is never figured. The net section 1256 contracts loss is also limited by the capital loss carryover with line 6 at zero, from a separate Schedule D the engine does not figure. Here that carryover is 1,380 (4,380 − 3,000), so a carryback of more than 1,380 would be wrong. The engine makes any box D election a gap (`federal/6781/QUESTIONS.md`, question 1).
