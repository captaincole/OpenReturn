# alviarin (synthetic, unverified)

Alviarin Sedorne is a made-up taxpayer. No filed return, benchmark case or
answer key stands behind her values. The lines below were checked by hand
against the forms and their instructions, then the engine's output was locked.

## Who she is

- Single, a full-year California resident (Bakersfield).
- A petroleum engineer with $410,000 of W-2 wages.
- She once owned a shop, an oil company, a farm and a drug research firm. Her
  2024 return carried five repealed California credits to 2025: Main Street
  Small Business Tax (240, $3,200), Enhanced Oil Recovery (203, $4,500),
  Employer Child Care Program (189, $6,000), Commercial Solar Electric System
  (196, $15,000) and Orphan Drug (185, $12,000; not a passive activity).
- The farm's farmworker housing closed after 252 of its 360 months; she had
  claimed $45,000 of farmworker housing credit. She sold the diesel refinery
  with two years of the five-year term left; she had claimed $20,000 of
  environmental tax credit.

## Documents

None. The carryovers come from her 2024 FTB 3540, and the recapture inputs
from her credit records. FTB publishes no document for them, so they are her
answers.

## What it covers

- FTB 3540 Part I, all five lines, in the order of use (decision A153): the
  three Section A2 credits, then the two Section B2 credits.
- Schedule P (540) Section A2 lines 6 to 8: the tax over TMT runs out on line
  8, so code 189 carries $2,630. Section B2 lines 16 and 17: the TMT runs out
  on line 17, so code 185 carries $3,704.
- FTB 3540 Part II lines 2a and 2b, and Form 540 line 63.
- Form 540 line 45 (five credits); lines 43 and 44 stay blank.
- The sister scenario `daigian` covers two Section B2 credits with no Schedule
  P (540) and Form 540 lines 43 and 44.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 540 lines 17, 19 | 410,000; 404,294 | wages; less the $5,706 standard deduction |
| 540 lines 31, 35 | 34,366; 34,366 | rate schedule; no exemption credit at this income |
| Sch P lines 21, 22, 23, 24 | 410,000; 77,201; 332,799; 23,296 | AMTI; exemption after phase-out; less; × 7% |
| Sch P Part III line 3 | 11,070 | 34,366 − 23,296 |
| Sch P line 6 (a), (b), (c) | 3,200; 3,200; 7,870 | code 240; all used; 11,070 − 3,200 |
| Sch P line 7 (a), (b), (c) | 4,500; 4,500; 3,370 | code 203; all used; 7,870 − 4,500 |
| Sch P line 8 (a), (b), (c), (d) | 6,000; 3,370; 0; 2,630 | code 189; smaller of 6,000 and 3,370; 0; 6,000 − 3,370 |
| Sch P line 11 | 23,296 | TMT 23,296 + line 8 column (c) 0 |
| Sch P line 16 (a), (b), (c) | 15,000; 15,000; 8,296 | code 196; all used; 23,296 − 15,000 |
| Sch P line 17 (a), (b), (c), (d) | 12,000; 8,296; 0; 3,704 | code 185; smaller of 12,000 and 8,296; 0; 12,000 − 8,296 |
| 3540 lines 1a to 1e (c) | 3,200; 4,500; 6,000; 15,000; 12,000 | 2024 carryovers |
| 3540 lines 1a to 1e (d) | 3,200; 4,500; 3,370; 15,000; 8,296 | Sch P column (b) |
| 3540 lines 1a to 1e (e), (f) | 0; 0 | not a corporation; line 35 under $5,000,000 |
| 3540 lines 1a to 1e (g) | 0; 0; 2,630; 0; 3,704 | (c) − (d) − (e) − (f) |
| 3540 line 2a (a), (b), (c) | 45,000; 0.3000; 13,500 | claimed; (360 − 252) ÷ 360; × |
| 3540 line 2b (a), (b), (c) | 20,000; 0.4000; 8,000 | claimed; 2 ÷ 5; × |
| 540 lines 45, 47, 48 | 34,366; 34,366; 0 | 3,200 + 4,500 + 3,370 + 15,000 + 8,296; total; 34,366 − 34,366 |
| 540 lines 63, 64 | 21,500; 21,500 | 13,500 + 8,000; 0 + 21,500 |
| 540 lines 71, 97, 115 | 33,000; 11,500; 11,500 | W-2 box 17; 33,000 − 21,500 |
