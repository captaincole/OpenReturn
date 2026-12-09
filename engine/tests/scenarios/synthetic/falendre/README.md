# falendre — a made-up homeowner with a seller-financed home (synthetic)

Falendre Corvanne is single. She lives in Dripping Springs, Texas, and works as a structural engineer. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She bought her home in 2023 from its owner, Oren Thackeray, who financed the sale himself and sends no Form 1098. So her Schedule A shows line 8b with his name, SSN and address next to it. A credit union home equity loan, all spent on an addition, has a Form 1098 (line 8a). Her uncle lent her $30,000 on the home: $18,000 went to a new roof and $12,000 paid off her car. So she checks the line 8 box, and Pub. 936 Table 1 figures the deductible part of all her mortgage interest from the average balances. Texas has no income tax, so she deducts general sales taxes. She itemizes. The return is federal only.

The scenario covers the line 8 box, the seller's identification next to line 8b, and Pub. 936 Table 1 on lines 8a and 8b. The cases it cannot show (interest on another borrower's Form 1098, a loan over the debt limit, missing answers) are unit tests (`tests/unit/federal/schedule-a/line8.test.ts`, `mortgageLimit.test.ts`).

Forms that file: Form 1040, Schedule A.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Balcones Structural Partners | box 1 $168,000, box 2 $27,500 |
| Form 1098, Hill Country Federal Credit Union | box 1 $4,180, box 2 $62,000, box 3 03/15/2024; all used for the home |
| Seller note, Oren Thackeray (SSN 400-00-5512) | interest $14,350; no Form 1098 |
| Uncle's loan, no Form 1098 | interest paid $1,370; part paid off a car |
| Pub. 936 Table 1 average balances | grandfathered 0; before December 16, 2017: 0; after December 15, 2017: 282,700 (seller 205,000, credit union 59,700, the roof part of the uncle's loan 18,000); all mortgages 294,200 |
| Real estate taxes | $7,900 |
| General sales taxes (elected) | $2,650 |
| Gifts | cash $2,400; clothing $450 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Sch A line 1 | no medical expenses | 0 |
| Sch A line 2, 3, 4 | AGI; × 7.5%; line 1 − line 3, not below 0 | 168,000; 12,600; 0 |
| Sch A line 5a | general sales taxes by election | 2,650 |
| Sch A line 5b, 5c | real estate; personal property | 7,900; 0 |
| Sch A line 5d, 5e | 2,650 + 7,900; under the $40,000 cap (MAGI under $500,000) | 10,550; 10,550 |
| Sch A line 7 | line 5e | 10,550 |
| Sch A line 8 box | the uncle's loan went partly to a car (`line-8::b01`) | checked |
| Pub. 936 Table 1 lines 6, 11 | no debt before 2018: 0; smaller of 750,000 and 0 + 282,700 | 0; 282,700 |
| Pub. 936 Table 1 line 14 | 282,700 ÷ 294,200, rounded to three places | 0.961 |
| Sch A line 8a | the Form 1098 box 1 × 0.961: 4,180 × 0.961 = 4,016.98 | 4,017 |
| Sch A line 8b | (14,350 + 1,370) × 0.961 = 15,106.92 | 15,107 |
| Next to line 8b | the seller's name, SSN, address (`line-8b::b02`) | Oren Thackeray, 400-00-5512, 88 Pecan Hollow Lane, Wimberley, TX 78676 |
| Sch A line 8e, 10 | 4,017 + 15,107 | 19,124 |
| Sch A line 11, 12, 13, 14 | 2,400; 450; 0; total | 2,400; 450; 0; 2,850 |
| Sch A line 17 | 0 + 10,550 + 19,124 + 2,850 | 32,524 |
| 1040 line 12e | Schedule A line 17 | 32,524 |
| 1040 line 15 | 168,000 − 32,524 | 135,476 |
| 1040 line 16 | 2025 single rate schedule: 17,651 + 24% × (135,476 − 103,350) | 25,361 |
| 1040 line 25a, 33 | W-2 box 2 | 27,500 |
| 1040 line 34, 35a | 27,500 − 25,361 | 2,139 |
