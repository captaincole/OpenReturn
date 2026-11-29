# graendal (synthetic, unverified)

Graendal Sorvane is a made-up taxpayer. No filed return, benchmark case or
answer key stands behind her values. The lines below were checked by hand
against the forms and their instructions, then the engine's output was locked.

## Who she is

- Single, a full-year California resident (near Sanger, Fresno County).
- She grows stone fruit, vegetables and almonds (Schedule F, cash method):
  $270,000 of sales and $150,000 of expenses, no depreciation. The costs of
  growing the produce she gave away are in those expenses.
- She gave five lots of produce to a food bank in 2025. The food bank gave
  her a certificate for each.
- She owns part of Kings Canyon Packers LP. Its K-1 passes through a $612.35
  new donated fresh fruits or vegetables credit.
- Her 2024 FTB 3814 line 7 carried $1,450 to 2025.
- She paid $22,000 of federal and $4,000 of California estimated tax.

## Documents

None. The certificates stay with her: the FTB asks for them "only upon
request". The month's wholesale sales come from her sales records. The K-1
and her 2024 return are not in the engine: their amounts are her answers. The
K-1 income is left out on purpose: the engine has no California K-1, so this
scenario tests the credit alone (as `padan` does).

## What it covers

- FTB 3814 Part I: five rows by date, valued three ways (her own wholesale
  sales of the month, the USDA regional price, the certificate's value). One
  row has cents (bell peppers, $2,613.75), so line 2 rounds the total once.
- Part II lines 1 to 7: her own credit, the K-1 credit and the carryover. The
  tax over TMT limits the credit, so line 7 carries the rest.
- Schedule P (540) Section A2 line 6, code 238.
- Schedule CA (540) line 6 column C (the Schedule F costs, less line 2) and
  line 5 column C (the K-1 credit). The carryover reduces no deduction.
- Form 540 line 43: code 238.
- `haviar` covers Schedule C, Schedule CA line 3, a credit used in full and
  Schedule S line 2.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| Sch F line 34 | 120,000 | 270,000 − 150,000 |
| Sch SE lines 4a, 12, 13 | 110,820; 16,956; 8,478 | 120,000 × 92.35%; × 15.3%; half |
| 1040 line 11a | 111,522 | 120,000 − 8,478 |
| 3814 row a (e) | 6,400 | 8,000 lbs × (41,600 / 52,000) |
| 3814 row b (e) | 5,070 | 6,500 lbs × (27,300 / 35,000) |
| 3814 row c (e) | 5,520 | 12,000 lbs × $0.46 |
| 3814 row d (e) | 2,614 | 4,250 lbs × $0.615 = 2,613.75 |
| 3814 row e (e) | 5,382 | the certificate |
| 3814 Part I line 2, Part II line 1 | 24,986 | 24,985.75, rounded once |
| 3814 lines 2, 3, 4, 5 | 3,748; 612; 1,450; 5,810 | 24,986 × 15% = 3,747.90; 612.35; 2024 line 7; the sum |
| Sch CA line 6 col C, line 5 col C | 3,748; 612 | 3814 line 2; 3814 line 3 |
| 540 lines 16, 17, 19 | 4,360; 115,882; 110,176 | 3,748 + 612; 111,522 + 4,360; less 5,706 |
| 540 lines 31, 35 | 6,685; 6,532 | rate schedule; less 153 |
| Sch P lines 23, 24 | 23,133; 1,619 | 115,882 − 92,749; × 7% |
| Sch P Part III line 3 | 4,913 | 6,532 − 1,619 |
| Sch P line 6 (a), (b), (c), (d) | 5,810; 4,913; 0; 897 | 3814 line 5; smaller of 5,810 and 4,913; 4,913 − 4,913; 5,810 − 4,913 |
| 3814 lines 6a, 6b, 6c, 7 | 4,913; 0; 0; 897 | Sch P line 6 (b); not a corporation; line 35 under $5,000,000; 5,810 − 4,913 |
| 540 lines 43, 47, 48 | 4,913; 4,913; 1,619 | code 238; 6,532 − 4,913 |
| 540 lines 72, 97, 115 | 4,000; 2,381; 2,381 | estimated tax; 4,000 − 1,619 |
