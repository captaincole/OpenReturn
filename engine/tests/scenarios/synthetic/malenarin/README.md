# malenarin: a nonresident's figured column E on Schedule CA (540NR) (synthetic)

Malenarin Tervayne is single and lives in Ashland, Oregon all of 2025. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the instructions, then locked (`verification: "unverified"`).

She works part time for an engineering firm in Yreka, California, 40% of her days in California. Her trail design practice (Schedule C) earns $16,000 of its $40,000 profit on California trails. She gets a pension from a California county, and alimony under a 2014 agreement. She pays alimony under a 2017 agreement, a SEP contribution, her own health insurance and a traditional IRA contribution. A savings certificate cashed early cost a $180 penalty.

She states that she is a nonresident (`decisions.scope.ca_residency` = `non_resident`) and files Form 540NR. She states column E of three lines: wages $9,600, interest $0, business $16,000. The engine figures column E of the other lines from the instructions (`figuredColumnE.ts`).

The scenario covers Schedule CA (540NR) column E of lines 5b, Section B line 2a and Section C lines 15, 16, 17, 18, 19a and 20, the totals of lines 10, 26 and 27, and Part IV, which reach Form 540NR lines 32 and 35 to 42. Line 4b (an IRA distribution) is in the unit tests: the engine leaves Form 1040 line 4b a gap when the same year has a deductible IRA contribution. Line 14 (moving) needs a part-year resident; it is in the unit tests. No input documents: the facts are the boxes as the documents would print them.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Siskiyou Ridge Engineering Inc (Yreka) | box 1 $24,000, box 16 (CA) $9,600, box 17 $210 |
| 1099-INT, Rogue Valley Credit Union | box 1 $1,250, box 2 $180 |
| 1099-R, Shasta County Employees Retirement Plan | box 1 and 2a $6,000, code 7 |
| Tervayne Trail Design (Schedule C) | receipts $52,000; supplies 5,000, travel 4,000, advertising 3,000 |
| SEP deduction; health premiums; traditional IRA | $5,000; $4,800; $7,000 |
| Alimony received (2014); alimony paid (2017) | $4,800; $12,000 |
| Column E (stated) | line 1a $9,600, line 2b $0, Section B line 3 $16,000 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Schedule SE line 13 | 40,000 × 0.9235 × 15.3% ÷ 2 | 2,826 |
| 1040 line 11a | 76,050 − (2,826 + 5,000 + 4,800 + 180 + 12,000 + 7,000) | 44,244 |
| Sch CA (540NR) line 5b E | a nonresident's pension is not taxable | 0 |
| Sch CA (540NR) line B2a E | a nonresident's alimony is not taxable | 0 |
| Line 10 E | 9,600 + 0 + 0 + 0 + 16,000 | 25,600 |
| Self-employment ratio | line 3 E ÷ line 3 D: 16,000 ÷ 40,000 | 0.4 |
| Line 15 E | 2,826 × 0.4 = 1,130.40 | 1,130 |
| Line 16 E | 5,000 × 0.4 | 2,000 |
| Line 17 E | 4,800 × 0.4 | 1,920 |
| Line 18 E | penalties charged while a resident: none | 0 |
| Line 20 E | lesser of 7,000 and compensation 9,600 + 0 + (16,000 − 1,130 − 2,000) = 22,470 | 7,000 |
| Line 19a E | 12,000 × (25,600 − 12,050) ÷ (44,244 + 12,000) = 12,000 × 13,550 ÷ 56,244 = 2,890.97 | 2,891 |
| Line 26 E | 1,130 + 2,000 + 1,920 + 0 + 2,891 + 7,000 | 14,941 |
| Line 27 E, Part IV line 1, 540NR line 32 | 25,600 − 14,941 | 10,659 |
| Part IV line 3 | 10,659 ÷ 44,244 = 0.24091 | 0.2409 |
| Part IV line 4 | 5,706 × 0.2409 = 1,374.58 | 1,375 |
| Part IV line 5, 540NR line 35 | 10,659 − 1,375 | 9,284 |
| 540NR line 19 | 44,244 − 5,706 | 38,538 |
| 540NR line 31 | tax table, single, 38,451 to 38,550 | 904 |
| 540NR line 36 | 904 ÷ 38,538 | 0.0235 |
| 540NR line 37 | 9,284 × 0.0235 = 218.17 | 218 |
| 540NR line 39 | 153 × (9,284 ÷ 38,538 = 0.2409) = 36.86 | 37 |
| 540NR lines 40 to 74 | 218 − 37 | 181 |
| 540NR line 101 | withholding 210 − 181 | 29 |
