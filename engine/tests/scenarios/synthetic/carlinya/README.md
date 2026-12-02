# carlinya — two HSAs under one family plan (synthetic, unverified)

Carlinya and Lewin Oskarsen are a made-up married couple in Spokane, Washington. They file jointly. Every name and amount is invented. Washington has no income tax, so the scenario is federal only.

Both have their own HSA under Carlinya's family HDHP. So the return has two Forms 8889, one for each spouse (`irs-8889-inst-2025::sec::specific-instructions::b01`). The engine evaluates the first copy (Carlinya's); Lewin's copy is in the rendered PDF and its lines are locked in `tests/unit/federal/8889/form.test.ts`.

- Carlinya turned 65 on July 20, 2025, and kept working; she delayed Medicare, so she was eligible all year. Her HSA paid out $4,800: $800 went into her other HSA (a rollover), $2,900 paid medical bills, and $1,100 did not. $700 of that came out before her birthday.
- Lewin is 59. He joined the family plan on December 1, 2024, and contributed the full 2024 amount under the last-month rule. In September 2025 he moved $2,000 from his IRA to his HSA (a qualified HSA funding distribution). On December 15, 2025, he left the plan for his new employer's plan, so he failed both testing periods.
- The couple put 60% of the family limit on Carlinya's HSA.

There is no 1099-R for Lewin's IRA transfer, so Form 1040 line 4a is blank. With one, line 4b would be a gap: it does not yet leave a funding distribution out (`federal/8889/QUESTIONS.md`, Pattern change).

## What it covers

Form 8889 lines 1 to 21 except line 4 (no Archer MSA), across the two copies: the family split on line 6, line 7 for each spouse, line 10, the rollover on line 14b, a partial line 15, line 17a with a partial line 17b, and Part III (lines 18 to 21). Schedule 1 lines 8f and 13, Schedule 2 lines 17c and 17d, Schedule 1-A (Carlinya's senior deduction) and Form 1040.

## Hand check

| Line | Carlinya | Lewin | How |
| --- | --- | --- | --- |
| 1 | family | family | stated |
| 2 | 2,500 | 1,000 | stated |
| 3 | 8,550 | 8,550 | family, all year; married, so the $1,000 is on line 7 (`::line-3::b03`) |
| 5 | 8,550 | 8,550 | line 3 (no line 4) |
| 6 | 5,130 | 3,420 | 60% and 40% of 8,550 (`::line-6::b01`) |
| 7 | 1,000 | 1,000 | 55 or older, married, family all 12 months (`::line-7::b01`) |
| 8 | 6,130 | 4,420 | 6 + 7 |
| 9 | 3,000 | 1,200 | each W-2, box 12 code W |
| 10 | — | 2,000 | stated |
| 11 | 3,000 | 3,200 | 9 + 10 |
| 12 | 3,130 | 1,220 | 8 − 11 |
| 13 | 2,500 | 1,000 | smaller of 2 and 12 |
| 14a, 14b, 14c | 4,800, 800, 4,000 | 0 | 1099-SA box 1; the rollover |
| 15 | 2,900 | — | stated |
| 16 | 1,100 | 0 | 14c − 15 |
| 17a | checked | — | she turned 65 in 2025 (`::exceptions-to-the-additional-20-tax::b01`) |
| 17b | 140 | — | 20% of the $700 paid before her birthday |
| 18 | — | 4,721 | 5,150 − (8,300 × 50% + 1,000) ÷ 12 = 5,150 − 429.17 (`::line-18::b01`) |
| 19 | — | 2,000 | the funding distribution |
| 20 | 0 | 6,721 | 18 + 19 |
| 21 | — | 672 | 10% of 6,721 |

- Schedule 1 line 8f: 1,100 + 6,721 = 7,821. Line 13: 2,500 + 1,000 = 3,500.
- Schedule 2 line 17c: 140. Line 17d: 672. Line 21: 812.
- Form 1040: wages 130,000; line 9 137,821; AGI 134,321. Standard deduction 33,100 ($31,500 and $1,600 for Carlinya at 65) and the Schedule 1-A senior deduction of $6,000: taxable income 95,221. Tax 10,950 (10% of 23,850 and 12% of the rest at the table's midpoint 95,225), plus 812 = 11,762. Withholding 11,500; owed 262.

Verification: unverified. The values are engine output checked by hand.
