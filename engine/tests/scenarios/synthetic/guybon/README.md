# guybon — a made-up railroad engineer and his spouse (synthetic)

Guybon and Corinne Marrack are married and file jointly. They live in Fort Worth, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Guybon works for a railroad. His W-2 leaves boxes 3 to 6 empty and reports the railroad retirement (RRTA) amounts in box 14, with the labels the W-2 instructions give: "RRTA compensation", "Tier 1 tax", "Tier 2 tax", "Medicare tax" and "Additional Medicare Tax". Corinne has an ordinary W-2 with Medicare wages over $200,000. Both made 401(k) deferrals. They take the standard deduction. The return is federal only: Texas has no income tax.

The scenario fills Form 8959 Parts I, III, IV and V. Part I and Part III each use the joint $250,000 threshold on their own: wages and RRTA compensation are not added together (Example 6 of the instructions). The tax reaches Schedule 2 line 11, and the withholding reaches Form 1040 line 25c. The other cases (a Form CT-2, the gaps, Example 6 itself) are unit tests (`tests/unit/federal/8959/`).

Forms that file: Form 1040, Schedule 2, Form 8959.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Brazos Plains Railway (Guybon) | box 1 $252,000, box 2 $55,000, box 12 D $8,000; box 14: RRTA compensation $260,000, Tier 1 tax $10,918.20, Tier 2 tax $6,394.50, Medicare tax $3,770, Additional Medicare Tax $540 |
| W-2, Trinity Bend Analytics (Corinne) | box 1 $270,000, box 2 $60,000, box 3 $176,100, box 4 $10,918.20, box 5 $280,000, box 6 $4,780, box 12 D $10,000 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8959 line 1, 4 | box 5: Corinne only (a railroad W-2 has no box 5) | 280,000 |
| 8959 line 5 | joint threshold | 250,000 |
| 8959 line 6 | 280,000 − 250,000 | 30,000 |
| 8959 line 7 | 30,000 × 0.9% | 270 |
| 8959 lines 8–13 | no self-employment income: blank | — |
| 8959 line 14 | box 14 "RRTA compensation" | 260,000 |
| 8959 line 15 | joint threshold | 250,000 |
| 8959 line 16 | 260,000 − 250,000 | 10,000 |
| 8959 line 17 | 10,000 × 0.9% | 90 |
| 8959 line 18 | 270 + 90 | 360 |
| 8959 line 19 | box 6 | 4,780 |
| 8959 line 20 | line 1 | 280,000 |
| 8959 line 21 | 280,000 × 1.45% | 4,060 |
| 8959 line 22 | 4,780 − 4,060 | 720 |
| 8959 line 23 | box 14 "Additional Medicare Tax" | 540 |
| 8959 line 24 | 720 + 540 | 1,260 |
| Schedule 2 line 11, 21 | 8959 line 18 | 360 |
| 1040 line 1a, 1z, 9, 11a, 11b | 252,000 + 270,000 | 522,000 |
| 1040 line 12e, 14 | joint standard deduction | 31,500 |
| 1040 line 15 | 522,000 − 31,500 | 490,500 |
| 1040 line 16, 18, 22 | 2025 joint rate schedule: 80,398 + 32% × 95,900 | 111,086 |
| 1040 line 23 | Schedule 2 line 21 | 360 |
| 1040 line 24 | 111,086 + 360 | 111,446 |
| 1040 line 25a | 55,000 + 60,000 | 115,000 |
| 1040 line 25c | 8959 line 24 | 1,260 |
| 1040 line 25d, 33 | 115,000 + 1,260 | 116,260 |
| 1040 line 34, 35a | 116,260 − 111,446 | 4,814 |
