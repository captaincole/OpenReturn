# tenobia — a made-up engineering firm with key-person life insurance (synthetic)

Tenobia and Corvin Quillmarsh are married and file jointly. They live in Amarillo, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Tenobia owns a civil engineering firm (Schedule C) with 14 employees at the end of 2025. The firm owns life insurance on 4 of them, all issued after August 17, 2006, and it is the beneficiary. So she is a policyholder and files Form 8925. One engineer signed her consent 14 months before her policy was issued. A consent is valid only for a contract issued within a year after it was signed, so line 4a is "No". Corvin is a surveyor for the county, paid by W-2. The return is federal only: Texas has no income tax.

Form 8925 computes nothing and sends no amount to another form. The premiums are not in the firm's expenses. No employee died, so no death benefit is on the return. The engine does not compute the income from a death benefit of such a contract (`engine/src/federal/8925/QUESTIONS.md`).

The scenario fills every line of Form 8925 except the two lines for a policyholder other than the one above, and the "Yes" box. A spouse's business cannot show them in a scenario yet: the engine does not compute a spouse's Schedule SE or a spouse's qualified business income. The unit tests check those lines (`tests/unit/federal/8925/`).

Forms that file: Form 1040, Schedule 1, Schedule 2, Schedule C, Schedule SE, Form 8995, Form 8925.

## Inputs

| Input | Amounts |
| --- | --- |
| Engineering firm (the firm's books) | receipts $980,000; wages $700,000; rent $72,000; supplies $30,000; insurance $18,000; utilities $12,000 |
| W-2, Potter County (Corvin) | box 1 $68,000, box 2 $5,400 |
| Life insurance (payroll, policies, consents) | 14 employees; 4 insured; $2,750,000 in force; 1 without a valid consent |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8925 names, number | joint return names; Tenobia's SSN | Tenobia Quillmarsh & Corvin Quillmarsh; 400-00-8925 |
| 8925 policyholder lines | Tenobia is the policyholder named above | blank |
| 8925 type of business | the firm's activity | Civil engineering services |
| 8925 line 1 | employees at December 31 | 14 |
| 8925 line 2 | of line 1, insured under contracts issued after August 17, 2006 | 4 |
| 8925 line 3 | insurance in force on them | 2,750,000 |
| 8925 line 4a | one consent is not valid | No |
| 8925 line 4b | employees without a valid consent | 1 |
| Schedule C line 28, 31 | 18,000 + 72,000 + 30,000 + 12,000 + 700,000; 980,000 − 832,000 | 832,000; 148,000 |
| Schedule SE line 4a | 148,000 × 0.9235 | 136,678 |
| Schedule SE lines 10, 11, 12, 13 | 12.4%, 2.9%, sum, half | 16,948; 3,964; 20,912; 10,456 |
| Form 8995 line 1i(c), 5 | 148,000 − 10,456; × 20% | 137,544; 27,509 |
| Form 8995 lines 11, 14, 15 | 205,544 − 31,500; × 20%; smaller of 27,509 and 34,809 | 174,044; 34,809; 27,509 |
| 1040 lines 1a, 8, 9 | W-2; Schedule 1 line 10; total | 68,000; 148,000; 216,000 |
| 1040 lines 10, 11a | half of SE tax; 216,000 − 10,456 | 10,456; 205,544 |
| 1040 lines 12e, 13a, 15 | joint standard deduction; QBI; 205,544 − 59,009 | 31,500; 27,509; 146,535 |
| 1040 line 16 | joint rate schedule: 11,157 + 22% × (146,535 − 96,950) | 22,066 |
| 1040 lines 23, 24 | Schedule 2 line 21 (SE tax); 22,066 + 20,912 | 20,912; 42,978 |
| 1040 lines 25a, 37 | withheld; 42,978 − 5,400 | 5,400; 37,578 |
