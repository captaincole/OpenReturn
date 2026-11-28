# dav — a business owner who paid family and medical leave (synthetic)

Dav Orrinsby is single and lives in Reno, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`).

Dav owns a print shop (Schedule C). Its written policy pays family and medical leave: 100% of normal wages for a new child, 75% or 60% for the other FMLA purposes. Six employees took paid leave in 2025. He is also a general partner in a guide service. Its Schedule K-1 (Form 1065) reports business income and a paid leave credit (box 15 code BB). He takes the standard deduction. The return is federal only: Nevada has no income tax.

The scenario fills Form 8994 for an individual:

- Questions A to D: Yes. C comes from the employee facts.
- Line 1: each employee's leave wages times the applicable percentage. One employee's leave ran 14 weeks: only 12 count. One employee's leave began before her first anniversary: those 2 weeks do not count. One employee earned $98,000 in 2024: over the $93,000 limit, so he is not a qualifying employee. Schedule C line 26 takes the wages less line 1.
- Line 2: the K-1 credit. Line 3 goes to Form 3800 Part III line 4j, with Part V rows for the two sources, Part II Section C, and Schedule 3 line 6a.

Simplifications: the K-1 prints no box 14 and no section 199A statement, so the partnership income has no self-employment tax and no QBI. A farm employer is in `eldrin`: the engine does not split the self-employment tax deduction between a farm and a business for Form 8995.

Forms that file: Form 1040, Schedules 1, 2, 3, C, E and SE, Forms 3800, 8994 and 8995.

## Inputs

| Input | Amounts |
| --- | --- |
| Schedule C, Orrinsby Print Works | receipts $420,000; wages $210,000; insurance $7,200; rent $36,000; supplies $48,000; utilities $9,600 |
| Policy | A, B, D: yes |
| Mara Holloway | 100%, 6 weeks, 240 hours, paid $7,200; normal $30/hour |
| Petra Voss | 75%, 4 weeks, 160 hours, paid $3,000; normal $25/hour |
| Owen Fairchild | 75%, 14 weeks, 560 hours, paid $8,400; normal $20/hour |
| Ilse Marrow | 100%: 2 weeks before her first anniversary ($1,600), 2 weeks after ($1,600) |
| Garrick Dunmore | 2024 compensation $98,000; 100%, 4 weeks, paid $7,600 |
| Lenna Brightwater | part time; 60%, 3 weeks, 60 hours, paid $720; normal $20/hour |
| K-1, Galena Creek Outfitters LLC (00-0008995) | box 1 $18,000; box 15 BB $650 |

## Documents

The K-1 is a PDF in `docs/`, made by `generate-docs.ts` from the existing Schedule K-1 (Form 1065) generator. The policy and the employee facts come from the payroll records and the leave log the instructions say to keep: no information return prints them.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Applicable percentages | 12.5% + 0.25 × (rate − 50) | 100%: 25%; 75%: 18.75%; 60%: 15% |
| Column (d) | Mara 25% × 7,200; Petra 18.75% × 3,000; Owen 18.75% × (12/14 × 8,400); Ilse 25% × 1,600; Garrick 0; Lenna 15% × 720 | 1,800; 562.50; 1,350; 400; 0; 108 |
| 8994 line 1 | the total, rounded once | 4,221 |
| 8994 line 2, 3 | K-1 box 15 code BB; 4,221 + 650 | 650; 4,871 |
| Schedule C line 26, 28, 31 | 210,000 − 4,221; 7,200 + 36,000 + 48,000 + 9,600 + 205,779; 420,000 − 306,579 | 205,779; 306,579; 113,421 |
| Schedule SE line 4a, 12, 13 | 113,421 × 92.35%; 12,988 + 3,038; half | 104,744; 16,026; 8,013 |
| 1040 line 9, 11a | 113,421 + 18,000; less 8,013 | 131,421; 123,408 |
| 8995 line 1i(c), 15 | 113,421 − 8,013; smaller of 20% × 105,408 and 20% × 107,658 | 105,408; 21,082 |
| 1040 line 15, 16 | 123,408 − 15,750 − 21,082; tax table | 86,576; 13,961 |
| 3800 Part III line 4j (e), (g) | 4,221 + 650 | 4,871 |
| 3800 line 29, 37, 38 | 13,961 − 0; smaller of 13,961 and 4,871 | 13,961; 4,871 |
| Schedule 3 line 6a; 1040 line 22, 24 | 3800 line 38; 13,961 − 4,871; 9,090 + 16,026 | 4,871; 9,090; 25,116 |
