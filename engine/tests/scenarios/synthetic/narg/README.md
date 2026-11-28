# narg (synthetic, unverified)

Narg Holloway is a made-up taxpayer. No filed return, benchmark case or
answer key stands behind her values. The lines below were checked by hand
against the forms and their instructions, then the engine's output was locked.

## Who she is

- Single, a full-year California resident (San Diego).
- One W-2: $280,000 of wages. $30,000 of it is for weeks on a Denver
  project. She filed a Colorado nonresident return, and Colorado tax is $1,320.
- She gave $20,000 to the College Access Tax Credit Fund. Her CEFA
  certificate (CATC-25-04417) allows a $10,000 credit, 50% of the gift.
- She owns shares of Point Loma Coatings, Inc., an S corporation that gave to
  the fund too. Its K-1 passes through a $1,500 credit.
- Her 2024 FTB 3592 carried $2,500 to 2025.
- She owns part of Otay Mesa Storage LLC, which elected to pay the PTE
  elective tax: a $3,000 credit.
- She itemizes. Her cash gifts on Schedule A are $13,000: $3,000 to a food
  bank, and the $20,000 College Access gift less its $10,000 credit
  (Publication 526: a state tax credit above 15% cuts the deduction).

## Documents

None. The CEFA certificate is a letter, not an FTB form, so its amounts are
her answers. The K-1s and the Colorado return are not in the engine either.
The K-1 income is left out on purpose: this scenario tests the credits and
the gift.

## What it covers

- FTB 3592 lines 1a to 6a from a certificate, a K-1 credit and a carryover.
- The credit is code 235 in Schedule P (540) Section B2: line 16 takes it
  before the other state tax credit (B3) and the PTE credit (B4).
- Schedule S line 2 leaves the College Access credit out with the others.
- Schedule CA (540) line 11 column B takes the $10,000 College Access part of
  the cash gifts off: California allows no deduction for the gift.
- Three credits: Form 540 line 45 holds them; lines 43 and 44 stay blank.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| Sch A lines 7, 10, 11, 17 | 32,760; 16,000; 13,000; 61,760 | 25,760 + 7,000 (under the $40,000 cap); Form 1098; gifts; the sum |
| 1040 lines 15, 16 | 218,240; 46,900 | 280,000 − 61,760; 2025 single rates |
| Sch CA line 11 (A), (B) | 13,000; 10,000 | Schedule A line 11; the College Access part |
| Sch CA lines 17 (B), 18 | 35,760; 26,000 | 25,760 + 10,000; 61,760 − 35,760 |
| Sch CA line 29 | 24,332 | 26,000 less 6% of (280,000 − 252,203) = 1,668 |
| 540 lines 19, 31, 32, 35 | 255,668; 20,216; 81; 20,135 | 280,000 − 24,332; rate schedule; 153 less 12 steps of 6; 20,216 − 81 |
| 3592 lines 1a, 2, 3, 4, 5 | 10,000; 1,500; 11,500; 2,500; 14,000 | certificate; K-1; 1a + 2; 2024 line 7; 3 + 4 |
| Sch P line 16 (a), (b), (c) | 14,000; 14,000; 6,135 | 3592 line 5; smaller of 14,000 and line 11's 20,135; 20,135 − 14,000 |
| 3592 lines 6a, 6b, 6c, 7 | 14,000; 0; 0; 0 | Sch P line 16 (b); not a corporation; tax under $5,000,000; 14,000 − 14,000 |
| Sch S lines 2, 5, 6, 12 | 6,135; 0.1071; 657; 657 | 20,135 − 14,000; 30,000 / 280,000; 6,135 × 0.1071; smaller of 657 and 1,320 |
| Sch P lines 20, 21 (c) | 5,478; 2,478 | 6,135 − 657; 5,478 − 3,000 |
| 540 lines 45, 48 | 17,657; 2,478 | 14,000 + 657 + 3,000; 20,135 − 17,657 |
| 540 line 115 | 19,922 | 22,400 withheld − 2,478 |
