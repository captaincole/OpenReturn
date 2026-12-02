# caraline — a minister with a small business on the nonfarm optional method (synthetic)

Caraline Wendmoor is single and lives in Lubbock, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She is the minister of a congregation. The IRS approved her Form 4361, so her ministerial pay owes no SE tax. Her W-2 shows the salary in box 1 and nothing in boxes 3 to 6.

She also tunes pianos (Schedule C). The business earned $2,400 on $9,000 of receipts. She elects the nonfarm optional method: she had $400 or more of net earnings in 2023 and 2024, and she used the method twice before. The return is federal only: Texas has no income tax. There are no input documents: the facts are the W-2 boxes, the business's books and her answers.

Forms that file: Form 1040, Schedules 1, 2, C and SE, Form 8995.

## What it covers

- Schedule SE line A: an approved Form 4361 and $400 or more of other net earnings.
- Part II, the nonfarm optional method: lines 16 and 17, and line 4b.
- Line 2 skipped for the method, so line 3 and line 4a are 0.
- The tax on Schedule 2 line 4, the deduction on Schedule 1 line 15.

Church employee income (lines 5a and 5b) and the farm optional method (line 15) are in the unit tests (`tests/unit/federal/schedule-se/`). With either one next to a business, Form 8995 would need a split of line 13 that no instruction gives (QUESTIONS.md).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Caprock Valley Fellowship | box 1 $31,500; box 2 $1,800; boxes 3 to 6 empty |
| Business, Wendmoor Piano Service | receipts $9,000; supplies $2,350, repairs $1,800, insurance $950, utilities $1,500 |
| Answers | Form 4361 approved; no exempt business; nonfarm optional method; regularly self-employed; 2 earlier years |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Sch C line 31 | 9,000 − 6,600 | 2,400 |
| Nonfarm tests | 2,400 < 7,840; 2,400 < 72.189% × 9,000 = 6,497; regular; 2 < 5 | all pass |
| SE line 16 | 7,240 − line 15 (blank) | 7,240 |
| SE line 17 | smaller of 2/3 × 9,000 = 6,000 and 7,240; not under 2,400 × 92.35% = 2,216 | 6,000 |
| SE lines 2, 3, 4a | line 2 skipped; 0; 0 | blank; 0; 0 |
| SE lines 4b, 4c | line 15 + line 17; 0 + 6,000 | 6,000; 6,000 |
| SE line A | Form 4361 and line 4c ≥ 400 | checked |
| SE line 6 | 6,000 + 0 | 6,000 |
| SE lines 8a, 9 | no box 3; 176,100 − 0 | 0; 176,100 |
| SE line 10 | 6,000 × 12.4% | 744 |
| SE line 11 | 6,000 × 2.9% | 174 |
| SE line 12 | 744 + 174 | 918 |
| SE line 13 | 918 × 50% | 459 |
| Sch 2 line 4 | SE line 12 | 918 |
| Sch 1 line 15 | SE line 13 | 459 |
| 1040 line 11a | 31,500 + 2,400 − 459 | 33,441 |
| 8995 line 1 (c) | 2,400 − 459 | 1,941 |
| 8995 line 15 | 20% × 1,941 = 388.2 | 388 |
| 1040 line 15 | 33,441 − 15,750 − 388 | 17,303 |
| 1040 line 16 | tax table, single, 17,300–17,350 | 1,841 |
| 1040 line 24 | 1,841 + 918 | 2,759 |
| 1040 line 37 | 2,759 − 1,800 withheld | 959 |
