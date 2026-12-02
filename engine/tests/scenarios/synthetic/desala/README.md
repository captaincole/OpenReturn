# desala — a REIT/PTP loss carried into 2025 (synthetic)

Desala and Halvor Tarrowind are married and file jointly. They live in Austin, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`). The return is federal only: Texas has no income tax.

Desala owns a furniture restoration shop (Schedule C). It is not a specified service. Halvor is a hospital administrator, paid by W-2. Their taxable income before the QBI deduction is above the joint phase-in range, so the shop's deduction is limited by its W-2 wages and property. A REIT fund paid them $3,000 of section 199A dividends. Last year's Form 8995-A carried a $5,000 REIT/PTP loss into 2025.

The scenario covers the three Form 8995-A fields that had no rule:

- The name line: both spouses on a joint return.
- Line 29: the $5,000 carryforward, a stated answer (`qbi.reit_ptp_loss_carryforward`).
- Line 40: the $2,000 that still carries to 2026.

Line 30 is 0 here. The branch where the dividends are larger than the carryforward (line 30 above 0, line 40 is 0) is in the unit tests (`tests/unit/federal/8995-a/reitPtp.test.ts`).

Forms that file: Form 1040, Schedules 1, 2, B, C and SE, Forms 8959, 8960 and 8995-A.

## Inputs

| Input | Amounts |
| --- | --- |
| Restoration shop (the shop's books) | receipts $520,000; wages $60,000; rent $36,000; supplies $140,000; insurance $12,000; utilities $8,000; W-2 wages paid $60,000; UBIA $200,000 |
| W-2, Barton Creek Regional Hospital (Halvor) | box 1 $380,000; box 2 $96,000; box 6 $7,130 |
| 1099-DIV, Larkfield Realty Income Fund | box 1a $3,000; box 5 $3,000 |
| REIT/PTP loss carryforward (last year's Form 8995-A line 40) | $5,000 |
| Estimated tax payments (federal) | 4 × $18,000 |

## Input documents

- `docs/01-1099-div-larkfield-realty.pdf`: Form 1099-DIV, made by `generate-docs.ts` with the existing 1099-DIV generator. It is not a new type of document.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Schedule C lines 28, 31 | 12,000 + 36,000 + 140,000 + 8,000 + 60,000; 520,000 − 256,000 | 256,000; 264,000 |
| Schedule SE lines 4a, 10, 11, 13 | × 0.9235; 176,100 × 12.4%; × 2.9%; half of 28,906 | 243,804; 21,836; 7,070; 14,453 |
| 8995-A name | joint return | Desala Tarrowind and Halvor Tarrowind |
| 8995-A lines 2, 3 | 264,000 − 14,453; × 20% | 249,547; 49,909 |
| 8995-A lines 4 to 10 | 60,000; 30,000; 15,000; 200,000; 5,000; 20,000; greater of 30,000 and 20,000 | 30,000 on line 10 |
| 8995-A lines 11, 13, 15, 16, 27 | smaller of 49,909 and 30,000; above the range, no Part III | 30,000 |
| 8995-A line 28 | 1099-DIV box 5 | 3,000 |
| 8995-A line 29 | the stated carryforward, in parentheses | 5,000 |
| 8995-A lines 30, 31 | 3,000 − 5,000, at least 0; × 20% | 0; 0 |
| 8995-A lines 32, 33, 35, 36 | 30,000 + 0; 632,547 − 31,500; no capital gain; × 20% | 30,000; 601,047; 601,047; 120,209 |
| 8995-A lines 37, 39 | smaller of 30,000 and 120,209 | 30,000 |
| 8995-A line 40 | 5,000 − 3,000, in parentheses | 2,000 |
| 8959 lines 7, 13, 18 | 130,000 × 0.9%; 243,804 × 0.9%; sum | 1,170; 2,194; 3,364 |
| 8960 line 17 | 3,000 × 3.8% | 114 |
| 1040 lines 9, 11a | 380,000 + 3,000 + 264,000; − 14,453 | 647,000; 632,547 |
| 1040 lines 12e, 13a, 15 | joint standard deduction; Form 8995-A line 39; 632,547 − 61,500 | 31,500; 30,000; 571,047 |
| 1040 line 16 | joint rate schedule: 114,462 + 35% × (571,047 − 501,050) | 138,961 |
| 1040 lines 23, 24 | 28,906 + 3,364 + 114; 138,961 + 32,384 | 32,384; 171,345 |
| 1040 lines 25d, 26, 37 | 96,000 + 1,620; 72,000; 171,345 − 169,620 | 97,620; 72,000; 1,725 |

Without the carryforward, line 30 would be 3,000, line 31 600, and Form 1040 line 13a 30,600: $210 less tax.
