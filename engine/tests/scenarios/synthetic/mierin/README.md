# mierin (synthetic, unverified)

Mierin Talvane is a made-up taxpayer. No filed return, benchmark case or IRS
test package stands behind her values. A person checked each line below by
hand against Form 8582 and its instructions, then locked the engine's output.

## Who she is

- Single, Tampa, Florida (no state return). W-2 wages $142,000.
- Rental A, a duplex she manages (active participation, Part IV): Schedule E
  profit $6,000. She sold its washer and dryer at a $2,000 gain, all
  depreciation recapture (Form 4797 Part III, then line 13 in Part II).
- Rental B, a condo in a resort rental pool (no active participation, Part V):
  Schedule E loss $9,000, carryover $3,000. She sold its furniture at a $1,500
  loss (held over a year: Form 4797 line 2) and a television at an $800 loss
  (held under a year: line 10).
- Rental C, a cottage with the same manager (Part V): Schedule E profit
  $2,000, carryover $1,500. She sold its furniture at a $3,000 loss (line 2).

## Documents

None. The W-2 has no PDF; the rentals, the sales and the carryovers are her
answers (last year's Form 8582 is not read).

## What it covers

- Form 8582 Parts IV and V with Form 4797 amounts (part-iv-2::b01–b02).
- Part VII with two activities whose losses are on two or more forms, so both
  use Part IX instead of Part VIII (parts-viii-and-ix::b01).
- Part IX with three forms (B) and with a zero column (b) (C), one copy for
  each activity. The golden PDF holds copy 1 (B); copy 2 (C) is in the unit
  tests (`tests/unit/federal/8582/part9Allocation.test.ts`).
- Schedule E line 22 from Part IX column (e) of the Schedule E form, also for
  C, which has income on line 21.
- Form 4797 takes the allowed loss from Part IX column (e) on line 2 or 10,
  "PAL" to the left (`4797/passiveLimit.ts`;
  `how-to-report-allowed-losses::b05`). The unallowed 1,515 (786 + 419 + 1,310)
  stays off Form 4797 and carries forward in Part VII. Schedule 1 line 4 takes
  line 18b, so Form 1040 totals. Form 172 files by its fallback (a rental
  loss); only its line 1 has an amount.
- Not covered: Part II and Part VI. With a passive rental's Form 4797 amount,
  line 6 is a named gap (`8582/magiGap.ts`), and Form 4797 lines 7 to 18b take
  that gap.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| Sch E line 21 A, B, C | 6,000, −9,000, 2,000 | 30,000 − 24,000; 14,000 − 23,000; 12,000 − 10,000 |
| 4797 line 2 B, C | −1,500, −3,000 | 500 − (6,000 − 4,000); 400 − (7,000 − 3,600) |
| 4797 line 10 B | −800 | 1,200 − (2,400 − 400) |
| 4797 line 13 A | 2,000 | gain 2,600 − 600, under the 2,400 of depreciation |
| 8582 Part IV A | (a) 8,000, (d) 8,000 | 6,000 + 2,000 |
| 8582 Part V B | (b) 11,300, (c) 3,000, (e) 14,300 | 9,000 + 1,500 + 800 |
| 8582 Part V C | (a) 2,000, (b) 3,000, (c) 1,500, (e) 2,500 | income and loss on two forms, apart |
| 8582 lines 1a, 1d | 8,000, 8,000 | Part IV totals |
| 8582 lines 2a–2d | 2,000, 14,300, 4,500, −16,800 | Part V totals |
| 8582 line 3 | −8,800 | 8,000 − 16,800; line 1d is income, so no Part II |
| 8582 lines 10, 11 | 10,000, 10,000 | 8,000 + 2,000 |
| 8582 Part VII | B 14,300, 0.85119, 7,490; C 2,500, 0.14881, 1,310 | 14,300 / 16,800; 8,800 × ratio, C the remainder |
| 8582 Part IX B (b) | 12,000, 1,500, 800 | 9,000 + 3,000; 1,500; 800 |
| 8582 Part IX B (c) | 0.83916, 0.10490, 0.05594 | each over 14,300; the last the remainder |
| 8582 Part IX B (d) | 6,285, 786, 419 | 7,490 × ratio; the last the remainder |
| 8582 Part IX B (e) | 5,715, 714, 381; total 6,810 | line 1a less (d); 14,300 − 7,490 |
| 8582 Part IX C (copy 2) | Sch E: 1,500, 2,000, 0, 0.00000, 0, 1,500; 4797: 3,000, 0, 3,000, 1.00000, 1,310, 1,690 | column (b) 0 makes (d) 0 (part-ix::b01) |
| Sch E line 22 B, C | 5,715, 1,500 | Part IX column (e) of Schedule E |
| Sch E lines 24–26 | 8,000, 7,215, 785 | 6,000 + 2,000; 5,715 + 1,500 |
| Allowed in all | 10,000 | 6,810 + 3,190 = line 11 |
| 4797 line 2 (g) B, C | −714, −1,690 | Part IX column (e) of Form 4797 Part I: 1,500 − 786; 3,000 − 1,310 |
| 4797 line 10 (g) B | −381 | Part IX column (e) of Form 4797 Part II: 800 − 419 |
| 4797 line 7, line 11 | −2,404, (2,404) | −714 − 1,690; a loss, so line 11 |
| 4797 lines 17, 18b | −785, −785 | −381 − 2,404 + 2,000 (line 13); no line 18a |
| Sch 1 lines 4, 5, 10 | −785, 785, 0 | line 18b; Schedule E line 41; −785 + 785 |
| 1040 lines 8, 9, 10, 11a, 11b | 0, 142,000, 0, 142,000, 142,000 | Sch 1 line 10; 142,000 + 0; no adjustments |
| 1040 lines 15, 16 | 126,250, 23,147 | 142,000 − 15,750; 2025 single rates: 1,192.50 + 4,386 + 12,072.50 + 24% × 22,900 = 23,147 |
| 1040 lines 18, 22, 24 | 23,147 | no Schedule 2 or credits |
| 1040 lines 33, 37 | 21,500, 1,647 | W-2 box 2; 23,147 − 21,500 |
| Form 172 line 1 | 126,250 | AGI 142,000 less the standard deduction 15,750 |

Net passive amount: the 10,000 of passive income less the 10,000 allowed is 0,
which is Schedule 1 line 10 (Schedule E's 785 and Form 4797's −785).
