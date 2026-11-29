# maigan — a paid preparer's due diligence checklist (synthetic)

Maigan Harrowmere is a widow and a head of household in Amarillo, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`). The return is federal only: Texas has no income tax.

She is a home health aide (one W-2, $34,000). Her son Tavi is 9. Her daughter Rhea is 19, a full-time first-year college student who lives at home. The IRS disallowed her 2022 EIC after an audit of a child's residency; no ban. A paid preparer, Joren Aldwick, prepares the return. It claims the EIC, the child tax credits, the AOTC and head of household filing status, so he completes Form 8867 with every part.

Forms that file: Form 1040, Schedules 3, EIC and 8812, Form 8863, Form 8862, Form 8867. The rules behind each line are unit tests (`tests/unit/federal/8867/`). The scenario has no Schedule C, so line 8 is N/A; the unit tests cover a Schedule C.

## Inputs

| Input | Values |
| --- | --- |
| W-2, High Plains Home Health | box 1 $34,000, box 2 $900 |
| Form 1098-T, Panhandle Community College (Rhea) | box 1 $3,800, box 8 checked (no PDF: the boxes as printed) |
| Dependents | Tavi (12 months), Rhea (12 months, full-time student) |
| Rhea's 8863 answers | spring $1,800, fall $2,000 + $300 books |
| EIC answers | not a nonresident, not anyone's qualifying child, denied in 2022, no ban |
| Form 8862 line 3 | the denial was about residency (No) |
| Form 8867 preparer | Joren Aldwick, P00088671 |
| Form 8867 answers | every question Yes; line 12 N/A (no child of parents who live apart) |

## Hand check: Form 8867

| Line | Rule | Value |
| --- | --- | --- |
| Header | tax year, name, primary TIN, preparer | 25; Maigan Harrowmere; 400-00-8867; Joren Aldwick, P00088671 |
| Part I boxes | EIC 4,904; Schedule 8812 line 27 1,700; Form 8863 line 7 2,500; head of household | all four checked |
| 1, 3, 4, 5, 6 | the preparer's answers | Yes |
| 2, 7 | not head of household alone, so the preparer's answer | Yes |
| 4a, 4b | line 4 is Yes (the 1098-T showed $3,800, she said $4,100) | Yes |
| 5 list | three documents, in order | 1098-T; school records; bookstore receipt |
| 7a | EIC denial stated, Form 8862 attached (its EIC box checked) | Yes |
| 8 | no Schedule C | N/A |
| 9a, 9b, 9c | the EIC with 2 qualifying children | Yes |
| 10, 11 | Tavi is a child tax credit child | Yes |
| 12 | the preparer's N/A | N/A |
| 13 | the AOTC is claimed | Yes |
| 14 | head of household | Yes |
| 15 | the preparer certifies | Yes |

## Hand check: the credits behind Part I

| Line | Rule | Value |
| --- | --- | --- |
| 1040 lines 1a, 9, 11b | W-2 box 1 | 34,000 |
| 1040 lines 12e, 14 | head of household standard deduction | 23,625 |
| 1040 line 15 | 34,000 − 23,625 | 10,375 |
| 1040 lines 16, 18 | tax table, head of household, 10,350–10,400 | 1,038 |
| 8863 lines 27–30, 1, 7 | 4,100 capped at 4,000: 2,000 + 25% × 2,000 | 2,500 |
| 8863 line 8, 1040 line 29 | 40% × 2,500 | 1,000 |
| 8863 line 19, Schedule 3 lines 3, 8, 1040 line 20 | 1,500, limited to the 1,038 tax | 1,038 |
| 8812 lines 5, 7, 8, 12 | 2,200 (Tavi) + 500 (Rhea) | 2,700 |
| 8812 lines 13, 14, 1040 line 19 | no tax left | 0 |
| 8812 lines 16b, 17 | 1 × 1,700 | 1,700 |
| 8812 lines 18a, 19, 20 | 34,000; − 2,500 = 31,500; × 15% | 4,725 |
| 8812 line 27, 1040 line 28 | smaller of 1,700 and 4,725 | 1,700 |
| 1040 line 27a | EIC, two children, head of household, earned income and AGI 34,000 | 4,904 |
| 1040 line 32 | 4,904 + 1,700 + 1,000 | 7,604 |
| 1040 lines 33–35a | 900 + 7,604 | 8,504 |
