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
- In winter she runs a fruit stand in St. George, Utah. $20,000 of her farm
  profit is from it, and she filed a Utah nonresident return: Utah tax is $860.
- She paid $26,000 of federal and $8,000 of California estimated tax.

## Documents

None. The food bank's certificate stays with her, and the miles come from
her mileage log. The Utah return is not in the engine: its amounts are her
answers.

## What it covers

- FTB 3547 line 1 by the mileage method ($.14 a mile) and line 2 rounded to
  the nearest dollar. The tax over TMT covers the whole credit: line 8 is 0.
- Schedule P (540) Section A2 line 6, code 204, with a balance in column (c).
- Schedule CA (540) line 6 column C: the Schedule F deduction for the same
  costs, less line 2.
- Form 540 line 43: code 204.
- Schedule S line 2: Form 540 line 35 less the FTB 3547 credit ("Form 540,
  line 48 (without other state tax credit and PTE elective tax credit)"), and
  Form 540 line 44: the other state tax credit, code 187.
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
| Sch S lines 1, 2, 3, 4 | 20,000; 5,971; 20,000; 116,817 | the fruit stand; 6,619 − 648 (FTB 3547); line 1; 540 line 17 |
| Sch S lines 5, 6 | 0.1712; 1,022 | 20,000 / 116,817; 5,971 × 0.1712 |
| Sch S lines 7 to 12 | 860; 20,000; 20,000; 1.0000; 860; 860 | Utah tax; line 1; Utah AGI; 20,000 / 20,000; 860 × 1.0000; smaller of 1,022 and 860 |
| Sch P line 20 (a), (b), (c) | 860; 860; 5,111 | Sch S line 12; smaller of 860 and 5,971; 5,971 − 860 |
| 540 lines 43, 44 | 648; 860 | code 204; code 187 |
| 540 lines 47, 48 | 1,508; 5,111 | 648 + 860; 6,619 − 1,508 |
| 540 lines 72, 97, 115 | 8,000; 2,889; 2,889 | estimated tax; 8,000 − 5,111 |
