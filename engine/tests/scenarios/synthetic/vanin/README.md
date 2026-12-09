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
- Schedule CA (540) line 3 column C (line 1 off the Schedule C wages; the K-1
  credit reduces the partnership's own wage deduction at the entity level).
- Form 540 line 43 (code 244). Lines 44 and 45 stay blank.
- The Schedule F branch is in `willim`.

## Hand check

| Line                            | Value                                  | How                                                                           |
| ------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------- |
| Sch C line 31                   | 174,000                                | 1,300,000 − 1,126,000                                                         |
| Sch SE line 12, 13              | 24,585; 12,293                         | 174,000 × 0.9235 = 160,689; × 15.3% (19,925 + 4,660); half                    |
| 1040 line 11a                   | 161,707                                | 174,000 − 12,293                                                              |
| Worksheet 1 (c)                 | 10,000; 10,000; 7,500; 5,000; 2,500; 0 | 2,150, 2,000, 1,620, 1,240, 760 and 430 hours in the chart                    |
| Worksheet 1 line 2, 3831 line 1 | 30,000                                 | 35,000, limited to 30,000                                                     |
| 3831 lines 2, 3, 4              | 1,251; 2,000; 33,251                   | 1,250.60 rounded; 2024 line 6; 30,000 + 1,251 + 2,000                         |
| Sch CA line 3 (C)               | 30,000                                 | 3831 line 1 (line 2 reduces the entity's own wage deduction)                  |
| 540 lines 16, 17, 19            | 30,000; 191,707; 186,001               | 30,000; 161,707 + 30,000; less 5,706                                          |
| 540 lines 31, 35                | 13,737; 13,584                         | 3,201.97 + (186,001 − 72,724) × 9.3%; less 153                                |
| Sch P lines 21, 23, 24          | 191,707; 98,958; 6,927                 | AMTI; less 92,749; × 7%                                                       |
| Sch P Part III line 3           | 6,657                                  | 13,584 − 6,927                                                                |
| Sch P line 6 (a), (b), (c), (d) | 33,251; 6,657; 0; 26,594               | 3831 line 4; smaller of 33,251 and 6,657; 6,657 − 6,657; 33,251 − 6,657       |
| 3831 lines 5a, 5b, 5c, 6        | 6,657; 0; 0; 26,594                    | Sch P line 6 (b); not a corporation; line 35 under $5,000,000; 33,251 − 6,657 |
| 540 lines 43, 48                | 6,657; 6,927                           | code 244; 13,584 − 6,657                                                      |
| 540 lines 72, 97                | 9,000; 2,073                           | estimated tax; 9,000 − 6,927                                                  |
