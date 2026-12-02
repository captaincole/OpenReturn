# kwamesa (synthetic, unverified)

Kwamesa Tallowford is a made-up taxpayer. No filed return, benchmark case or
IRS test package stands behind her values. A person checked each line below by
hand against the form and its instructions, then locked the engine's output.

## Who she is

- Single, a full-year California resident (Chico).
- A W-2 from a farm cooperative: $68,000 wages, $2,900 California withholding.
- She closed her produce business in 2024. No Schedule C is on the 2025 return.
- She sold the business's refrigerated van for $41,000. Cost $40,000. The
  federal schedule took the special allowance ($40,000); California allows
  none, so its depreciation was $25,000.
- She sold an orchard parcel in 2023 on installments, in the 7th year after
  she acquired it in 2017 (section 1252 recapture ends in the 10th year). In
  2025 she got $20,000. $6,000 of section 1252 recapture is left. Her
  California basis is $70,000, not $80,000 (an older exchange).
- She traded two business properties in like-kind exchanges, both inside
  California:
  - A storage lot (basis $100,000; California $112,000) for a lot worth
    $110,000 and $15,000 cash.
  - A packing shed site with fixed bins (basis $60,000, $18,000 of section
    1245 depreciation) for a lot worth $260,000 and $30,000 cash, with $4,000
    of exchange costs. The same basis on both returns.
- No net section 1231 losses in the five years before.

## Documents

None. The bill of sale, the sale contract and the exchange closing statements
have no official form: each amount is a stated answer.

## What it covers

- Schedule D-1 line 4 (FTB 3805E line 26), line 5 (Form 8824 with California
  amounts), line 15 (FTB 3805E line 25) and line 16 (Form 8824 line 21).
- Schedule D-1 Part III and lines 6, 7, 13, 17, 18b, 19, 20 and 21a.
- Schedule CA line 4 column B (line 21a) and line 7a column B.
- Schedule D (540) line 1, the Schedule D-1 row.
- Lines 3, 14 and 18a stay blank: no Form 4684 Section B amount.
- Unit tests cover the rest: an FTB 3805E row on line 10, gaps and the
  California recapture wait (`tests/unit/state/ca/schedule-d-1/received.test.ts`).

## Hand check

| Line | Value | How |
| --- | --- | --- |
| Form 6252 line 19, 24, 25, 26 | 0.5600; 11,200; 6,000; 5,200 | (200,000 − 88,000) / 200,000; 20,000 × 0.56; recapture left; 24 − 25 |
| FTB 3805E line 19, 24, 25, 26 | 0.6100; 12,200; 6,000; 6,200 | (200,000 − 78,000) / 200,000; 20,000 × 0.61; recapture left; 24 − 25 |
| Form 8824, storage lot, lines 17–23 | 125,000; 100,000; 25,000; 15,000; 15,000 | 110,000 + 15,000; basis; 17 − 18; smaller of cash and gain |
| Same lot, California basis | 125,000 − 112,000 = 13,000 recognized | smaller of 15,000 and 13,000 |
| Form 8824, shed site, lines 21, 22 | 18,000; 8,000 | smaller of 18,000 and 26,000 + 210,000; 26,000 − 18,000 |
| D-1 line 4 | 6,200 | FTB 3805E line 26 |
| D-1 line 5 | 21,000 | 13,000 + 8,000 (federal 4797 line 5: 23,000) |
| D-1 lines 23–28b, van | 41,000; 40,000; 25,000; 15,000; 26,000; 25,000; 25,000 | California depreciation 25,000 |
| D-1 lines 33, 34, 35, 6 | 26,000; 25,000; 1,000; 1,000 | |
| D-1 line 7 | 28,200 | 6,200 + 21,000 + 1,000; no line 8 losses |
| D-1 lines 13, 15, 16, 17, 18b | 25,000; 6,000; 18,000; 49,000; 49,000 | |
| D-1 lines 19, 20, 21a | 64,000; 49,000; 15,000 | federal 4797 line 18b (40,000 + 6,000 + 18,000); line 18b; 19 − 20 |
| Federal 4797 line 7, Schedule D line 16 | 29,200 | 5,200 + 23,000 + 1,000 |
| 1040 lines 9, 15, 16 | 161,200; 145,450; 25,127 | 68,000 + 29,200 + 64,000; − 15,750; 20,747 on 116,250 plus 15% of 29,200 |
| Schedule D (540) lines 1, 10, 11, 12a | 28,200; 29,200; 28,200; 1,000 | D-1 line 7; federal line 7a; California gain; 10 − 11 |
| Schedule CA line 4 col B, line 7a col B | 15,000; 1,000 | D-1 line 21a; Schedule D (540) line 12a |
| Form 540 lines 17, 19, 31 | 145,200; 139,494; 9,412 | 161,200 − 16,000; − 5,706; rate schedule |
