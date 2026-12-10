# daerid — a made-up couple who sell their main home (synthetic)

Daerid and Lyra Ashwell are married and file jointly. They live in Bellevue, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Each spouse has one W-2. In June 2014 they bought a house in Seattle for $780,000 and spent $95,000 on a new roof and kitchen. They lived in it as their main home until they sold it on July 18, 2025 for $1,520,000. The escrow company sent a Form 1099-S. Their selling expenses (agents' commissions, the real estate excise tax, escrow fees) were $98,400, none of them on the form. Both owned and lived in the home for more than 2 of the last 5 years, neither sold another home in the 2 years before, and the home had no business or rental use. So they exclude $500,000 of the $546,600 gain, and $46,600 is a long-term capital gain.

The sale is a Form 8949 row in Part II, box F (no Form 1099-B), with codes E and H. The taxable gain is net investment income, so Form 8960 files; the excluded gain is not. Their wages are over $250,000, so Form 8959 files too. They take the standard deduction (no mortgage). Washington has no income tax, so the return is federal only.

Forms that file: Form 8949, Schedule D, Form 8959, Form 8960, Schedule 2, Form 1040.

## Inputs

| Input | Amounts or answer |
| --- | --- |
| W-2, Cascade Freight Systems (Daerid) | box 1 $245,000, box 2 $58,000, box 6 $3,957.50 |
| W-2, Puget Sound Pediatrics (Lyra) | box 1 $182,000, box 2 $38,000, box 6 $2,639 |
| Form 1099-S, Lakeshore Escrow Services | box 1 2025-07-18, box 2 $1,520,000 |
| The home sale (stated) | acquired 06/16/2014, adjusted basis $875,000, selling expenses $98,400, main home |
| Exclusion answers (stated) | ownership and residence met by both, no exclusion in the 2 years before, no depreciation, no nonqualified use |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8949 row 1 (d) | the proceeds on the Form 1099-S (`irs-8949-inst-2025::sec::part-ii::b18`) | 1,520,000 |
| 8949 row 1 (e) | 780,000 + 95,000 | 875,000 |
| 8949 row 1 (f) | E (expenses not on the form) and H (exclusion), in order (`part-ii::b29`, `b33`, `b34`) | EH |
| 8949 row 1 (g) | −(98,400 + 500,000), as the instructions' example (`part-ii::b30`) | (598,400) |
| 8949 row 1 (h), line 2, Schedule D line 10, 15, 16 | 1,520,000 − 875,000 − 598,400 | 46,600 |
| exclusion | both spouses meet the tests, joint return (`irs-1040sd-inst-2025::sec::sale-of-your-home::b01`) | 500,000 |
| 1040 line 1a, 1z | 245,000 + 182,000 | 427,000 |
| 1040 line 7a | Schedule D line 16 | 46,600 |
| 1040 line 9, 11a, 11b | 427,000 + 46,600 | 473,600 |
| 1040 line 12e, 14 | standard deduction, joint | 31,500 |
| 1040 line 15 | 473,600 − 31,500 | 442,100 |
| 1040 line 16 | QDCG worksheet: tax on 395,500 = 395,500 × 32% − 45,874 = 80,686; 46,600 × 15% = 6,990 | 87,676 |
| 8959 line 6, 7 | (427,000 − 250,000) × 0.9% | 177,000; 1,593 |
| 8959 line 19, 21, 22 | 3,957.50 + 2,639 = 6,596.50; 427,000 × 1.45% = 6,191.50; difference | 6,597; 6,192; 405 |
| 8960 line 5a, 8, 12 | the taxable gain only | 46,600 |
| 8960 line 15 | 473,600 − 250,000 | 223,600 |
| 8960 line 16, 17 | smaller of 46,600 and 223,600, × 3.8% (1,770.80) | 46,600; 1,771 |
| Schedule 2 line 21, 1040 line 23 | 1,593 + 1,771 | 3,364 |
| 1040 line 24 | 87,676 + 3,364 | 91,040 |
| 1040 line 25a, 25c, 25d, 33 | 58,000 + 38,000; Form 8959 line 24 | 96,000; 405; 96,405 |
| 1040 line 34, 35a | 96,405 − 91,040, refunded | 5,365 |

The unit tests (`tests/unit/federal/schedule-d/homeSale.test.ts`, `homeSaleGaps.test.ts`) change this couple's answers for the other outcomes: a single return, a spouse who did not live there, a loss, no Form 1099-S, and each named gap.
