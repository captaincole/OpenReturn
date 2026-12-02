# kerene — a made-up California filer with three additional taxes (synthetic)

Kerene Ostravel is single and lives in Sacramento, California, all of 2025. She is 44. Every name, number and address here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She works for a survey firm. She cashed out a 401(k) from an earlier job, and $1,800 of it paid medical bills above 7.5% of her AGI (exception 05). She took $3,000 from a SIMPLE IRA she joined in 2024, so the payout falls in the first two years (code S). She took $2,500 from an Archer MSA and spent $900 of it on medical care. She states that no Coverdell ESA, 529 plan or ABLE account paid her anything.

The scenario fills FTB 3805P Parts I and III and checks that the tax reaches Form 540 line 63. Part II and the signature area are blank by the form's own rule: no education or ABLE amount is in her income, and the form goes with Form 540. The case with an education or ABLE amount is a gap, tested in `tests/unit/state/ca/3805p/partII.test.ts`.

Forms that file: Form 1040, Schedule 1, Schedule 2, Form 5329, Form 8853, Schedule CA (540), FTB 3805P, Form 540.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Delta Meridian Surveying | box 1 $84,000, box 2 $9,800; box 16 $84,000, box 17 $3,900 |
| 1099-R, Granite Peak (401(k)) | box 1 and 2a $10,000, box 4 $2,000, code 1; box 14 CA $500 |
| Exception 05 on that 1099-R | $1,800 |
| 1099-R, Tule Fog Savings Bank (SIMPLE IRA) | box 1 and 2a $3,000, box 4 $300, code S, IRA/SEP/SIMPLE checked |
| 1099-SA, Sutter Basin Health Trust | box 1 $2,500, code 1, Archer MSA |
| Archer MSA medical expenses | $900 |
| Coverdell ESA, QTP or ABLE amount in income | no |

## Input documents

None are in `docs/`. The W-2, 1099-R and 1099-SA types already have generators and readers; this scenario tests the forms, not the reading.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8853 line 8 | 2,500 − 900 | 1,600 |
| 5329 line 4 | 10% × 11,200 + 15% more on the code S 3,000 | 1,570 |
| 1040 line 11a | 84,000 + 3,000 + 10,000 + 1,600 | 98,600 |
| 3805P line 1 | 10,000 + 3,000 | 13,000 |
| 3805P line 2 | exception 05 | 1,800, "05" |
| 3805P line 3 | 13,000 − 1,800 | 11,200 |
| 3805P line 4 | 6% × 3,000 + 2½% × 8,200 = 180 + 205 | 385 |
| 3805P lines 5–8 | no education or ABLE amount in income | blank |
| 3805P line 9 | Form 8853 line 8 | 1,600 |
| 3805P line 10b | 12.5% × 1,600 | 200 |
| 3805P signature area | filed with Form 540 | blank |
| 540 line 63 | 385 + 200 | 585 |
| 540 line 64 | 4,925 + 585 | 5,510 |
| 540 line 71 | 3,900 + 500 | 4,400 |
| 540 line 111 | 5,510 − 4,400 | 1,110 |
