# eldrin — a farmer who paid family and medical leave (synthetic)

Eldrin Halvorsen is single and lives near Ocala, Florida. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`).

Eldrin owns a hay farm (Schedule F). Its written policy pays family and medical leave: 100% of normal wages for a new child, 75% for the other FMLA purposes. Two hired hands took paid leave in 2025. He takes the standard deduction. The return is federal only: Florida has no income tax.

The scenario is the farm side of Form 8994: line 1 lowers Schedule F line 22, labor hired ("Reduce your deduction by the amounts claimed on ... Form 8994", Schedule F instructions, line 22). `dav` has the business side and the K-1; the engine does not split the self-employment tax deduction between a farm and a business for Form 8995, so one taxpayer cannot hold both.

Forms that file: Form 1040, Schedules 1, 2, 3, F and SE, Forms 3800, 8994 and 8995.

## Inputs

| Input | Amounts |
| --- | --- |
| Schedule F, hay farming | sales $180,000; labor hired $64,000; fertilizers $9,000; fuel $7,500; repairs $5,500; utilities $2,600 |
| Policy | A, B, D: yes |
| Corin Ashby | 100%, 8 weeks, 320 hours, paid $5,760; normal $18/hour |
| Tavi Rendel | 75%, 3 weeks, 120 hours, paid $1,440; normal $16/hour |

## Documents

None. The policy and the employee facts come from the payroll records and the leave log the instructions say to keep: no information return prints them.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Column (d) | Corin 25% × 5,760; Tavi 18.75% × 1,440 | 1,440; 270 |
| 8994 line 1, 3 | the total; no line 2 | 1,710; 1,710 |
| Schedule F line 22, 33, 34 | 64,000 − 1,710; 9,000 + 7,500 + 62,290 + 5,500 + 2,600; 180,000 − 86,890 | 62,290; 86,890; 93,110 |
| Schedule SE line 4a, 12, 13 | 93,110 × 92.35%; 10,662 + 2,494; half | 85,987; 13,156; 6,578 |
| 1040 line 11a | 93,110 − 6,578 | 86,532 |
| 8995 line 1i(c), 15 | 93,110 − 6,578; smaller of 20% × 86,532 and 20% × 70,782 | 86,532; 14,156 |
| 1040 line 15, 16 | 86,532 − 15,750 − 14,156; tax table | 56,626; 7,372 |
| 3800 Part III line 4j (e); line 38 | line 1; smaller of 7,372 and 1,710 | 1,710; 1,710 |
| Schedule 3 line 6a; 1040 line 22, 24 | 1,710; 7,372 − 1,710; 5,662 + 13,156 | 1,710; 5,662; 18,818 |
