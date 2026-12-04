# haman — a mother supported by six children (synthetic)

Haman Tallowmere is single and lives in Spokane, Washington, so the return is federal only. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

His mother, Ilsabet (78), is widowed, lives in her own apartment and files no return. Her support in 2025 was $24,000. No one paid over half of it:

| Supporter | Paid | Share | Listed on Form 2120 |
| --- | --- | --- | --- |
| Haman | $7,200 | 30% | he claims her |
| Brenna (sister) | $3,840 | 16% | row 1, signed |
| Osric (brother) | $3,600 | 15% | row 2, signed |
| Mirelle (sister) | $3,360 | 14% | row 3, signed |
| Corin (brother) | $2,880 | 12% | row 4, signed |
| Pell (brother) | $1,200 | 5% | not over 10%: not listed, no statement |
| Ilsabet's own funds | $1,920 | 8% | not an eligible person |

The siblings together paid 92%. Haman paid over 10%. Each sibling over 10% signed a statement, so Haman claims Ilsabet under a multiple support agreement. She is his mother (no need to live with him) and her gross income is $2,400, under $5,200.

Forms that file: Form 1040, Schedule 8812 (credit for other dependents), Form 2120. The head of household status is not open to him: a parent claimed under a multiple support agreement is not a qualifying person. The published examples (Pub 501) and the limit cases are unit tests (`tests/unit/federal/2120/`).

## Inputs

All are stated answers; there is no input document. The signed statements stay with Haman.

| Input | Amounts |
| --- | --- |
| W-2, Inland Timberworks Mill | box 1 $64,000, box 2 $5,900 |
| Dependent (answer) | Ilsabet, Mother, SSN, citizen, gross income $2,400, multiple support agreement, no joint return |
| Support (answer, `form2120.ilsabet-tallowmere`) | the table above, with each listed sibling's SSN and address |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 2120 header | his name and SSN; the year; the relative | Haman Tallowmere, 400002120, 2025, Ilsabet Tallowmere |
| 2120 rows 1–4 | the other eligible persons over 10%, in the order recorded | Brenna, Osric, Mirelle, Corin, each with SSN and address |
| 2120 (Pell) | 5% is not over 10% | not listed |
| 1040 line 1a, 9, 11a | W-2 box 1 | 64,000 |
| 1040 line 12e | single standard deduction | 15,750 |
| 1040 line 15 | 64,000 − 15,750 | 48,250 |
| 1040 line 16 | tax table, 48,250–48,300, single | 5,555 |
| 8812 line 6, 7 | Ilsabet is another dependent; 1 × $500 | 1; 500 |
| 8812 line 13, 14 | Credit Limit Worksheet A: line 18 tax; smaller of 500 and 5,555 | 5,555; 500 |
| 1040 line 19, 21, 22 | 8812 line 14; 5,555 − 500 | 500; 500; 5,055 |
| 1040 line 25a, 33, 34, 35a | withholding; 5,900 − 5,055 | 5,900; 845 |
