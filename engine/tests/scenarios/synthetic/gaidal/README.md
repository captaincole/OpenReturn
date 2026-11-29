# gaidal — a partnership's Form 8825 (synthetic)

Gaidal Venncastle is single and lives in Austin, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand, then locked (`verification: "unverified"`).

She is a land surveyor with one W-2. She also manages Larkspur Bend Rentals LP, a partnership with eight rental properties, and she prepares its Form 8825. Form 8825 belongs to the partnership's Form 1065, which the engine does not prepare. The decision `decisions.scope.must_file_8825` files it. The return is federal only: Texas has no income tax.

Form 8825 sends nothing to her Form 1040. Her share of the partnership would reach her return on a Schedule K-1; this scenario has none.

Forms that file: Form 1040, Form 8825 (pages 1 and 2).

## What it covers

- Eight properties: page 1 holds A to D, page 2 holds E to H with the letters written in.
- Every type code but 6, with code 8 and its description ("8 Parking garage").
- Column (c) codes C, D (with a description) and G.
- Every expense line on page 1; blank lines on page 2 (the land lot has no depreciation).
- A vacation rental with personal-use days.
- Line 21: a Form 4797 gain of the partnership. Line 22a: three K-1s it received, one a loss, with cents.
- A net loss on line 23.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 2c, A to H | 2a + 2b | 24,150; 63,040; 32,450; 84,200; 4,800; 36,000; 23,775; 9,670 |
| 18, A to H | lines 3 to 17, each rounded (6,420.55 → 6,421; 7,272.73 → 7,273) | 24,029; 71,561; 44,190; 89,830; 2,865; 33,486; 36,950; 21,190 |
| 19, A to H | 2c − 18 | 121; −8,521; −11,740; −5,630; 1,935; 2,514; −13,175; −11,520 |
| 20a | sum of line 2c | 278,085 |
| 20b | sum of line 18, in parentheses | 324,101 |
| 21 | the partnership's Form 4797 | 12,450 |
| 22a | 4,210.40 − 1,830.15 + 2,600 = 4,980.25 | 4,980 |
| 23 | 278,085 − 324,101 + 12,450 + 4,980 | −28,586 |
| 1040 line 1a, 9, 11a | W-2 box 1 | 84,000 |
| 1040 line 12e | single standard deduction | 15,750 |
| 1040 line 15 | 84,000 − 15,750 | 68,250 |
| 1040 line 16 | tax table, 68,250–68,300 single | 9,935 |
| 1040 line 25a | W-2 box 2 | 9,500 |
| 1040 line 37 | 9,935 − 9,500 | 435 |

Line 16: the row's midpoint is 68,275. 10% of 11,925 is 1,192.50; 12% of 36,550 is 4,386; 22% of 19,800 is 4,356. The sum, 9,934.50, rounds to 9,935.
