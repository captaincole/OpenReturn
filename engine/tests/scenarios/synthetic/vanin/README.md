# vanin (synthetic, unverified)

Vanin Talmour is a made-up taxpayer. No filed return, benchmark case or
answer key stands behind his values. The lines below were checked by hand
against the forms and their instructions, then the engine's output was locked.

## Who he is

- Single, a full-year California resident (Oakland).
- He runs a bakery (Schedule C, code 311811): $1,300,000 of receipts,
  $1,126,000 of expenses, $620,000 of them wages.
- Seven of his 2025 employees hold an HHTC certificate. The FTB reserved a
  credit for six of them; Jassen's request was late, so he is not claimed.
- He owns part of Brightwater Kitchen Partners LP. Its K-1 passes through a
  $1,250.60 Homeless Hiring Tax Credit.
- His 2024 FTB 3831 line 6 carried $2,000 to 2025.
- He paid $48,000 of federal and $9,000 of California estimated tax.

## Documents

None. The certificates and reservation confirmations stay with him
(Worksheet 1: "Keep for your records"). The K-1 and his 2024 return are not
in the engine: their amounts are his answers. The K-1 income is left out on
purpose: the engine has no California K-1, so this scenario tests the credit
alone.

## What it covers

- FTB 3831 Question A, Worksheet 1 with six rows (every band of the chart,
  a $0 row) and the $30,000 limit on line 1, line 2 (K-1), line 3
  (carryover), line 5a limited by the tax, and line 6.
- Schedule P (540) Section A2 line 6, code 244. The tax over TMT limits the
  credit, so line 6 carries the rest.
- Schedule CA (540) line 3 column C (line 1 off the Schedule C wages) and line
  5 column C (the K-1 credit off the entity's wages).
- Form 540 line 43 (code 244). Lines 44 and 45 stay blank.
- The Schedule F branch is in `willim`.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| Sch C line 31 | 174,000 | 1,300,000 − 1,126,000 |
| Sch SE line 12, 13 | 24,585; 12,293 | 174,000 × 0.9235 = 160,689; × 15.3% (19,925 + 4,660); half |
| 1040 line 11a | 161,707 | 174,000 − 12,293 |
| Worksheet 1 (c) | 10,000; 10,000; 7,500; 5,000; 2,500; 0 | 2,150, 2,000, 1,620, 1,240, 760 and 430 hours in the chart |
| Worksheet 1 line 2, 3831 line 1 | 30,000 | 35,000, limited to 30,000 |
| 3831 lines 2, 3, 4 | 1,251; 2,000; 33,251 | 1,250.60 rounded; 2024 line 6; 30,000 + 1,251 + 2,000 |
| Sch CA line 3 (C), line 5 (C) | 30,000; 1,251 | 3831 line 1; 3831 line 2 |
| 540 lines 16, 17, 19 | 31,251; 192,958; 187,252 | 30,000 + 1,251; 161,707 + 31,251; less 5,706 |
| 540 lines 31, 35 | 13,853; 13,700 | 3,201.97 + (187,252 − 72,724) × 9.3%; less 153 |
| Sch P lines 21, 23, 24 | 192,958; 100,209; 7,015 | AMTI; less 92,749; × 7% |
| Sch P Part III line 3 | 6,685 | 13,700 − 7,015 |
| Sch P line 6 (a), (b), (c), (d) | 33,251; 6,685; 0; 26,566 | 3831 line 4; smaller of 33,251 and 6,685; 6,685 − 6,685; 33,251 − 6,685 |
| 3831 lines 5a, 5b, 5c, 6 | 6,685; 0; 0; 26,566 | Sch P line 6 (b); not a corporation; line 35 under $5,000,000; 33,251 − 6,685 |
| 540 lines 43, 48 | 6,685; 7,015 | code 244; 13,700 − 6,685 |
| 540 lines 72, 97 | 9,000; 1,985 | estimated tax; 9,000 − 7,015 |
