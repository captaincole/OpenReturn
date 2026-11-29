# liah (synthetic, unverified)

Liah Varrow is a made-up taxpayer. No filed return, benchmark case or answer
key stands behind her values. The lines below were checked by hand against the
forms and their instructions, then the engine's output was locked.

## Known gap: the federal lines are not the law for a cannabis store

Federal law allows no deduction for a business that sells a schedule I
controlled substance (IRC 280E, `usc-26-2025::sec::s280e::text`), and the
Schedule CA (540) instructions say so for commercial cannabis
(`ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04`). The
engine's Schedule C does not apply that rule yet (FTB 4197 QUESTIONS.md item 8;
FTB 3820 QUESTIONS.md, "Pattern change"). So her federal values (Schedule C,
Schedule SE, the QBI deduction, Form 1040) take every store expense, and her
federal tax is too low. Schedule CA line 3 takes the credit in column C; with
280E it would take the expenses less the credit in column B. Line 3's
California amount, and every FTB 3820 line, would stay the same. California
AGI would change through the larger deduction for half of the
self-employment tax.

## Who she is

- Single, a full-year California resident (Oakland, Alameda County).
- She runs a licensed cannabis retail store as a sole proprietor (Schedule C,
  cash method), with a DCC Type-10 license. The store obtained a tentative
  credit reservation (TCR) for the High-Road Cannabis Tax Credit in July 2025.
- The store pays six full-time employees on six payroll rows. It gives them
  group health insurance and a retirement plan.
- The store paid $38,450.25 for guards, cameras and safety gear and $12,600
  for apprenticeship and safety training.
- Her 2024 FTB 3820 line 11 carried $4,200 to 2025.
- She owns part of Harbor Light Dispensary LP. Its K-1 statement passes through
  a $3,412.60 high-road cannabis credit.
- $25,000 of the store's profit is from training it gave in Utah. She paid
  Utah $2,150 on it.
- She paid $88,000 of federal and $24,000 of California estimated tax.

## Documents

None. The payroll register, the TCR confirmation, the K-1 statement and her
2024 returns are not documents the engine reads: their amounts are her
answers. Two simplifications, neither of which touches FTB 3820:

- The store's gross receipts are after the cost of the cannabis it sells. The
  engine's Schedule C has no Part III (cost of goods sold).
- The K-1 partnership's income is left out: the engine has no California K-1,
  so the K-1 tests the credit alone (as `graendal` does).

## What it covers

- FTB 3820 copy 1, the store's own form: Part I items A to E, Worksheet I with
  each branch (a row under the cap, a row capped at $57.75 an hour, a wage over
  $57.75, a total under $24.75, a row with childcare), lines 2 to 6, the
  carryover on line 8, line 10a from Schedule P (540), and line 11.
- FTB 3820 copy 2, the K-1's form: items C and E, line 7, and line 11.
- Schedule P (540) Section A2 line 6, code 246: the tax over TMT limits the
  credit, so column (d) carries the rest.
- Schedule CA (540) line 3 column C (line 6 off the store's deductions) and
  line 5 column C (line 7, the K-1 credit).
- Schedule S line 2 (the tax less the high-road credit) and Form 540 lines 43
  (code 246) and 44 (code 187).
- FTB 4197 Part I columns (c) and (d): the credit from FTB 3820; column (b):
  the deductions less FTB 3820 line 6.
- Not covered here: the $250,000 limit on line 6 (a unit test), a business
  without a TCR (a unit test), and the gaps (unit tests).

## Hand check

| Line                              | Value                        | How                                                                                                                                                              |
| --------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sch C line 31                     | 357,378                      | 1,020,000 − 662,622 (wages 391,300, benefits 32,200, pension 7,872, rent 96,000, insurance 18,000, taxes 42,000, utilities 14,400, supplies 9,800, other 51,050) |
| 1040 lines 11a, 15                | 341,674; 260,739             | 357,378 − 15,704 (half SE tax); less 15,750 and the QBI deduction 65,185                                                                                         |
| Worksheet I, Rennick              | 70,272                       | 62,400 + 6,000 + 1,872 over 2,080 h = $33.78: all of it                                                                                                          |
| Worksheet I, Mirel 1              | 25,880                       | 22,880 + 3,000 over 1,040 h = $24.88, at least $24.75                                                                                                            |
| Worksheet I, Mirel 2              | 29,160                       | 24,960 + 3,000 + 1,200 over 1,040 h = $28.04                                                                                                                     |
| Worksheet I, Daxen                | 120,120                      | wage $55.00; total $62.21, over $57.75: 2,080 × $57.75                                                                                                           |
| Worksheet I, Selene               | 0                            | wage $60.00 is over $57.75                                                                                                                                       |
| Worksheet I, Tobin                | 0                            | 41,860 + 1,000 over 1,820 h = $23.55, under $24.75                                                                                                               |
| 3820 line 1                       | 245,432                      | the sum of column (k)                                                                                                                                            |
| 3820 lines 2, 3, 4                | 38,450; 12,600; 296,482      | 38,450.25 rounded; the training; the sum                                                                                                                         |
| 3820 lines 5, 6                   | 74,121; 74,121               | 296,482 × 25% = 74,120.50, to the nearest dollar; under $250,000                                                                                                 |
| 3820 lines 8, 9                   | 4,200; 78,321                | her 2024 line 11; 74,121 + 4,200                                                                                                                                 |
| 3820 copy 2 lines 7, 9            | 3,413; 3,413                 | 3,412.60 rounded; no carryover                                                                                                                                   |
| Sch CA line 3 col C, line 5 col C | 74,121; 3,413                | 3820 line 6; 3820 copy 2 line 7                                                                                                                                  |
| 540 lines 16, 17, 19              | 77,534; 419,208; 413,502     | 74,121 + 3,413; 341,674 + 77,534; less 5,706                                                                                                                     |
| 540 lines 31, 35                  | 35,315; 35,315               | the rate schedule; no exemption credit at this income                                                                                                            |
| Sch P lines 21, 22, 24            | 419,208; 74,899; 24,102      | AMTI = CA AGI; the exemption after its phase-out; 7% of 344,309                                                                                                  |
| Sch P Part III line 3             | 11,213                       | 35,315 − 24,102                                                                                                                                                  |
| Sch P line 6 (a), (b), (d)        | 81,734; 11,213; 70,521       | 78,321 + 3,413; the tax over TMT; the rest                                                                                                                       |
| 3820 copy 1 line 10a, line 11     | 11,213; 67,108               | own form first; 78,321 − 11,213                                                                                                                                  |
| 3820 copy 2 line 10a, line 11     | 0; 3,413                     | nothing left for it; 3,413 − 0                                                                                                                                   |
| Sch S lines 2, 5, 6, 12           | 24,102; 0.0596; 1,436; 1,436 | 35,315 − 11,213; 25,000 / 419,208; 24,102 × 0.0596; the smaller of 1,436 and 2,150                                                                               |
| 540 lines 43, 44, 48              | 11,213; 1,436; 22,666        | code 246; code 187; 35,315 − 12,649                                                                                                                              |
| 4197 Part I (b)                   | 588,501                      | Schedule C lines 28 + 30 in California amounts: 662,622 − 74,121 (3820 line 6)                                                                                   |
| 4197 Part I (c), (d)              | 74,121; 11,213               | 3820 line 6; 3820 line 10a                                                                                                                                       |
