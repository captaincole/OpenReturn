# falendre — a made-up homeowner with a seller-financed home (synthetic)

Falendre Corvanne is single. She lives in Dripping Springs, Texas, and works as a structural engineer. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She bought her home in 2023 from its owner, Oren Thackeray, who financed the sale himself and sends no Form 1098. So her Schedule A shows line 8b with his name, SSN and address next to it. A credit union home equity loan, all spent on an addition, has a Form 1098 (line 8a). Her uncle lent her $30,000 on the home: $18,000 went to a new roof and $12,000 paid off her car. So she checks the line 8 box. She figured the deductible part of the uncle's interest herself ($820), and line 8b takes it with the seller's interest. Texas has no income tax, so she deducts general sales taxes. She itemizes. The return is federal only.

The scenario covers the two Schedule A fields that were last to get rules: the line 8 box and the seller's identification next to line 8b. The cases it cannot show (the box for the Form 1098 loan, interest on another borrower's Form 1098, missing answers) are unit tests (`tests/unit/federal/schedule-a/line8.test.ts`).

Forms that file: Form 1040, Schedule A.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Balcones Structural Partners | box 1 $168,000, box 2 $27,500 |
| Form 1098, Hill Country Federal Credit Union | box 1 $4,180, box 2 $62,000, box 3 03/15/2024; all used for the home |
| Seller note, Oren Thackeray (SSN 400-00-5512) | interest $14,350; no Form 1098 |
| Uncle's loan, no Form 1098 | deductible interest $820; part paid off a car |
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
| Sch A line 8a | the Form 1098 box 1, a loan all used for the home | 4,180 |
| Sch A line 8b | 14,350 + 820 | 15,170 |
| Next to line 8b | the seller's name, SSN, address (`line-8b::b02`) | Oren Thackeray, 400-00-5512, 88 Pecan Hollow Lane, Wimberley, TX 78676 |
| Sch A line 8e, 10 | 4,180 + 15,170 | 19,350 |
| Sch A line 11, 12, 13, 14 | 2,400; 450; 0; total | 2,400; 450; 0; 2,850 |
| Sch A line 17 | 0 + 10,550 + 19,350 + 2,850 | 32,750 |
| 1040 line 12e | Schedule A line 17 | 32,750 |
| 1040 line 15 | 168,000 − 32,750 | 135,250 |
| 1040 line 16 | 2025 single rate schedule: 17,651 + 24% × (135,250 − 103,350) | 25,307 |
| 1040 line 25a, 33 | W-2 box 2 | 27,500 |
| 1040 line 34, 35a | 27,500 − 25,307 | 2,193 |
