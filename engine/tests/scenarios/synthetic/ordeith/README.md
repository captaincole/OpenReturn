# ordeith — the extraterritorial income exclusion on two old contracts (synthetic)

Ordeith Varrowcombe is single and lives in Spokane, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the Form 8873 instructions, then locked (`verification: "unverified"`). The return is federal only: Washington has no income tax.

She runs a survey equipment leasing and engineering firm (Schedule C, no goods sold). She also has a royalty from survey software she wrote (Schedule E, portfolio). In 2025 she still has receipts from foreign contracts signed before 2005: the firm's leases and services (2004) and the software license (2003). The exclusion was repealed for transactions after 2004, so only such old contracts can still qualify. She has no input documents: she states every amount from her books.

The scenario files two Forms 8873. The first, the firm's, takes the 15% of foreign trade income method (line 38) and has a boycott and bribe reduction, so lines 46 to 51 are filled. Its line 52 goes on a Part V row of Schedule C. The second, the royalty's, takes the foreign sale and leasing income method (line 44 equals line 45), with no reduction. Its line 52 goes on Schedule E line 19. The golden checks the first copy; the unit test (`tests/unit/federal/8873/form.test.ts`) checks the second. Part III (marginal costing) and line 17 need goods sold, which a Schedule C the engine fills cannot have; the unit tests cover them.

Forms that file: Form 1040, Schedules 1, 2, C, E and SE, Form 8995, Form 8873 (two copies).

## Inputs

| Input | Amounts |
| --- | --- |
| Business, Varrowcombe Survey and Engineering | receipts $190,000; contract labor $60,000, rent $12,000, insurance $6,000, travel $9,000, supplies $8,000 |
| Royalty, survey software license | royalties $20,000; legal and professional fees $2,500 |
| Form 8873, the firm | leases $75,000; lease services $15,000; engineering $50,000; managerial $10,000; foreign economic processes $22,500; other expenses $95,000 (a), $87,500 (b); line 50 $1,250; elections on lines 1 and 2 |
| Form 8873, the royalty | license (a lease) $20,000; other expenses $2,500 in each column |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8873 line 4a | both forms' receipts, $170,000, are $5 million or less | Yes |
| 8873 lines 8, 11 | same amount in both columns | 75,000; 15,000 |
| 8873 line 15 | 75,000 + 15,000 + 50,000 + 10,000 | 150,000 |
| 8873 line 16 | 75,000 + 15,000 + 22,500 | 112,500 |
| 8873 line 18 (a), (b) | no cost of goods sold | 150,000; 112,500 |
| 8873 line 20 | 150,000 − 95,000 | 55,000 |
| 8873 line 21 | 112,500 − 87,500 | 25,000 |
| 8873 lines 37, 38 | line 20; 15% | 55,000; 8,250 |
| 8873 lines 39, 40, 41, 42 | line 15; 1.2%; 2 × line 38; smaller | 150,000; 1,800; 16,500; 1,800 |
| 8873 lines 43, 44 | line 21; 30% | 25,000; 7,500 |
| 8873 line 45 | greatest of 38, 42, 44 (no Part III) | 8,250 |
| 8873 line 5b | line 44 is not line 45, so the product line prints | Survey equipment leases and engineering services |
| 8873 line 46 | 8,250 ÷ 55,000 (line 37), 3 places | 0.150 |
| 8873 lines 47, 48 | line 19 (a); 95,000 × 0.150 | 95,000; 14,250 |
| 8873 lines 49, 50, 51 | 8,250 + 14,250; stated; 22,500 − 1,250 | 22,500; 1,250; 21,250 |
| 8873 line 52 | 21,250 − 14,250 | 7,000 |
| Second 8873 lines 15, 16, 20, 21 | 20,000 in both columns, less 2,500 | 20,000; 20,000; 17,500; 17,500 |
| Second 8873 lines 38, 42, 44, 45, 52 | 2,625; smaller of 240 and 5,250; 30% of 17,500; greatest; no reduction | 2,625; 240; 5,250; 5,250; 5,250 |
| Schedule C line 48, 27b | Part V row "Extraterritorial income exclusion from Form 8873" | 7,000 |
| Schedule C line 28 | 95,000 + 7,000 | 102,000 |
| Schedule C line 31 | 190,000 − 102,000 | 88,000 |
| Schedule E line 19 | "Form 8873" | 5,250 |
| Schedule E lines 20, 21 | 2,500 + 5,250; 20,000 − 7,750 | 7,750; 12,250 |
| Schedule SE line 4a, 12 | 88,000 × 92.35%; 12.4% + 2.9% | 81,268; 12,434 |
| Schedule 1 lines 3, 5, 10 | Schedule C; Schedule E | 88,000; 12,250; 100,250 |
| Schedule 1 line 15 | half of 12,434 | 6,217 |
| 1040 line 11a | 100,250 − 6,217 | 94,033 |
| 1040 line 12e | single standard deduction | 15,750 |
| 1040 line 13a | Form 8995: 20% of (88,000 − 6,217); 20% of 78,283 is smaller | 15,657 |
| 1040 line 15 | 94,033 − 15,750 − 15,657 | 62,626 |
| 1040 line 16 | tax table, single, 62,600–62,650 | 8,692 |
| 1040 lines 23, 24, 37 | Schedule SE; 8,692 + 12,434; no payments | 12,434; 21,126; 21,126 |
