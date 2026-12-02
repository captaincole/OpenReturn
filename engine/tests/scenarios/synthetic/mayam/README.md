# mayam: a part-year resident's California parts and prorated credits on Schedule P (540NR) (synthetic)

Mayam Torvelle is single and divorced. She lived in a rented apartment in Sacramento until July 31, 2025, then moved to Reno, Nevada for good. In March, while still a California resident, she exercised incentive stock options and kept the shares. She has a part-time design job and a small interior design practice. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the instructions, then locked (`verification: "unverified"`).

She states that she is a part-year resident and files Form 540NR. She states the California amount of each income line (Schedule CA (540NR) column E). She also holds interests in three partnerships. Her practice's receipts and her share of the partnerships' receipts come to $1,346,000, so she is not a qualified taxpayer: Part I line 17 and Part II line 27 are blank, and her business adjustments stay in Part I and line 29. Her preparer gives her minimum tax adjustments (Schedule P Part I lines 8 to 13l) and the California part of each. She qualifies for the joint custody head of household credit, and she rented in California for seven full months.

The scenario covers Schedule P (540NR) Part I lines 1, 8 to 15, 19 and 21; Part II lines 22 to 25, 28 to 30, 29b to 29r, 32 and 40 to 45; Part III lines 1 to 3, 11, line 12 (the credit from Form 540NR, the percentage and columns (a) to (c)), line 15 (columns (a) to (c)), 22 and 25; and Form 540NR lines 55, 61, 62, 63, 71 and 74. Section B1 lines 13 and 14, Part I line 17 and Part II lines 27 and 31 (a qualified taxpayer, an NOL) and the other cases are unit tests (`engine/tests/unit/state/ca/schedule-p-540nr/`). No input documents: the facts are the boxes as the forms would print them, and her answers.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Delta Bend Design Studio (Sacramento) | box 1 $21,000, box 15 CA, box 16 $21,000, box 17 $420 |
| 1099-INT, Capitol Mutual Credit Union | box 1 $1,800 |
| Form 3921, Delta Bend Design Studio | 4,000 shares, $5 price, $35 value: a $120,000 spread, held at year end |
| Schedule C, Torvelle Interiors | receipts $46,000, expenses $16,000: profit $30,000 |
| AMTI exclusion (stated) | receipts $1,346,000 ($46,000 practice, $1,300,000 her share of the partnerships'); business taxable income $27,881 (30,000 − 2,119) |
| Part I adjustments (stated), all income / California | 8: 1,800 / 1,200; 9: −900 / −900; 11: 2,500 / 1,000; 12: 1,400 / 1,400; 13a: 300 / 300; 13b: 1,100 / 400; 13c: 2,000 / 2,000; 13d: 1,600 / 600; 13e: −500 / −500; 13f: 700 / 700; 13g: 450 / 150; 13h: 250 / 250; 13i: 350 / 350; 13j: 800 / 800; 13k: 600 / 600; 13l: −400 / −400 |
| California part of the spread (stated) | $120,000 |
| Column E (stated) | line 1a $21,000, line 2b $1,050, line 3 $17,500, line 15 $1,236 |
| Household credit (stated) | joint custody head of household |
| Renter's record (stated) | rent paid, not exempt property, no homeowner's exemption; 7 full months |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1040 line 11b | 21,000 + 1,800 + 30,000 − 2,119 | 50,681 |
| 540NR line 19 | 50,681 − 5,706 standard deduction | 44,975 |
| Sch CA (540NR) Part IV line 1 | 21,000 + 1,050 + 17,500 − 1,236 | 38,314 |
| 540NR line 35 | 38,314 − 5,706 × .7560 (4,314) | 34,000 |
| 540NR line 31 | tax table, single, 44,975 | 1,235 |
| 540NR line 37 | 34,000 × .0275 | 935 |
| 540NR line 42 | 935 − 153 × .7560 (116) | 819 |
| Sch P line 13 | 300 + 1,100 + 2,000 + 1,600 − 500 + 700 + 450 + 250 + 350 + 800 + 600 − 400 | 7,250 |
| Sch P line 14 | 5,706 + 1,800 − 900 + 120,000 + 2,500 + 1,400 + 7,250 | 137,756 |
| Sch P line 17 | receipts of $1,000,000 or more: not a qualified taxpayer | blank |
| Sch P lines 19 and 21 | 137,756 + 44,975 | 182,731 |
| Sch P line 23 | 182,731 − 92,749 | 89,982 |
| Sch P lines 24 and 41 | 89,982 × 7% = 6,298.74 | 6,299 |
| Sch P line 25 | Sch CA (540NR) Part IV line 1 | 38,314 |
| Sch P line 27 | no Part I line 17 | blank |
| Sch P line 28 | 38,314 − 0 | 38,314 |
| Sch P lines 29b to 29r | the stated California parts | as above |
| Sch P line 29 | 120,000 + 7,950 (the California parts) | 127,950 |
| Sch P lines 30, 32 and 40 | 38,314 + 127,950; no NOL; no itemized deductions | 166,264 |
| Sch P line 42 | 6,299 ÷ 182,731 = .034471 | .0345 |
| Sch P line 43 | 166,264 × .0345 = 5,736.11 | 5,736 |
| Sch P line 44 | 540NR line 37 | 935 |
| Sch P line 45 | 5,736 − 935 | 4,801 |
| Part III line 1 | 540NR line 42 | 819 |
| Part III line 2 | line 43 | 5,736 |
| Part III line 3 | 819 − 5,736, not below 0 | 0 |
| Part III line 11 | line 3 is 0: line 1 | 819 |
| Line 12, credit from Form 540NR | (1,235 − 153 + 0) × 30% = 324.6, at most $610 | 325 |
| Line 12, percentage | 540NR line 38: 34,000 ÷ 44,975 = .75597 | .7560 |
| Line 12 (a), (b), (c) | 325 × .7560 = 245.7; smaller of 246 and 819; 819 − 246 | 246, 246, 573 |
| Line 15 (a), (b), (c) | $60 × 7 ÷ 12 (the chart); smaller of 35 and 573; 573 − 35 | 35, 35, 538 |
| Part III lines 22 and 25 | line 45; no Section C credit | 4,801 |
| 540NR line 55 | line 12 column (b) | 246 |
| 540NR line 61 | line 15 column (b) | 35 |
| 540NR lines 62 and 63 | 246 + 35; 819 − 281 | 281, 538 |
| 540NR line 71 | Part III line 25 | 4,801 |
| 540NR line 74 | 538 + 4,801 | 5,339 |
| 540NR lines 104, 121 and 124 | 5,339 − 420 withheld | 4,919 |
