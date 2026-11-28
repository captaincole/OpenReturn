# jori (synthetic, unverified)

Jori Tessaly is a made-up taxpayer. No filed return, benchmark case or answer
key stands behind her values. The lines below were checked by hand against the
forms and their instructions, then the engine's output was locked.

## Who she is

- Single, a full-year California resident (near Visalia).
- She grows citrus (Schedule F, cash method): $240,000 of fruit sales and
  $115,000 of expenses, no depreciation. Her $18,000 of fuel includes the fuel
  for her runs to a food bank.
- She drove 9,250 miles hauling unsold fruit to the food bank, which gave her
  a certificate. She figures FTB 3547 by the mileage method.
- No K-1 credit and no 2024 carryover.
- She paid $26,000 of federal and $8,000 of California estimated tax.

## Documents

None. The food bank's certificate stays with her, and the miles come from
her mileage log.

## What it covers

- FTB 3547 line 1 by the mileage method ($.14 a mile) and line 2 rounded to
  the nearest dollar. The tax over TMT covers the whole credit: line 8 is 0.
- Schedule P (540) Section A2 line 6, code 204, with a balance in column (c).
- Schedule CA (540) line 6 column C: the Schedule F deduction for the same
  costs, less line 2.
- Form 540 line 43: code 204.
- `padan` covers the actual method, Schedule C, a K-1 credit, a carryover and
  a credit limited by the tax.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| Sch F line 34 | 125,000 | 240,000 − 115,000 |
| Sch SE lines 4a, 12, 13 | 115,438; 17,662; 8,831 | 125,000 × 92.35%; × 15.3%; half |
| 1040 line 11a | 116,169 | 125,000 − 8,831 |
| 3547 lines 1, 2 | 1,295; 648 | 9,250 × $.14; 1,295 × 50% = 647.50, rounded |
| 3547 lines 3 to 6 | 0; 648; 0; 648 | no K-1; 648 + 0; no carryover; 648 + 0 |
| Sch CA line 6 col C | 648 | 3547 line 2 |
| 540 lines 17, 19 | 116,817; 111,111 | 116,169 + 648; less 5,706 |
| 540 lines 31, 35 | 6,772; 6,619 | rate schedule; less 153 |
| Sch P lines 23, 24 | 24,068; 1,685 | 116,817 − 92,749; × 7% |
| Sch P Part III line 3 | 4,934 | 6,619 − 1,685 |
| Sch P line 6 (a), (b), (c), (d) | 648; 648; 4,286; 0 | 3547 line 6; smaller of 648 and 4,934; 4,934 − 648; 648 − 648 |
| 3547 lines 7a, 7b, 7c, 8 | 648; 0; 0; 0 | Sch P line 6 (b); not a corporation; line 35 under $5,000,000; 648 − 648 |
| 540 lines 43, 47, 48 | 648; 648; 5,971 | code 204; 6,619 − 648 |
| 540 lines 72, 97, 115 | 8,000; 2,029; 2,029 | estimated tax; 8,000 − 5,971 |
