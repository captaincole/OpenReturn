# liah (synthetic, unverified)

Liah Varrow is a made-up taxpayer. No filed return, benchmark case or answer
key stands behind her values. The lines below were checked by hand against the
forms and their instructions, then the engine's output was locked.

## Section 280E

Her store sells cannabis, a schedule I substance under federal law, so IRC
280E allows it no federal deduction (`usc-26-2025::sec::s280e::text`). Her
store earns FTB 3820's credit as a Type-10 retailer, so the engine applies the
rule without a separate answer (decision facts-2): Schedule C claims none of
the store's expenses, and the larger profit raises her self-employment tax and
removes her QBI deduction. California does not follow 280E for a licensed
cannabis business (R&TC 17209), so Schedule CA line 3 column B gives the
expenses back, and her California income changes only by the larger deduction
for half of the self-employment tax.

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
- She paid $88,000 of federal and $24,000 of California estimated tax. She
  sized the federal payments without section 280E, so she owes $287,330 with
  the return. The payments are below 110% of her 2024 tax ($90,200), but no
  Part II box of Form 2210 applies, so the engine files no Form 2210 and
  leaves any penalty to the IRS.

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
- Schedule CA (540) line 3 column B (the expenses IRC 280E took off, decision
  schedule-ca-4) and column C (line 6 off the store's deductions; K-1 line 7
  reduces deductions at the entity level, so line 5 column C is blank).
- Schedule C under IRC 280E (no Part II amount), Schedule SE, Form 8959 and
  Form 8995-A on the larger profit; no W-2 wages count for the QBI wage limit
  (decision qbi-1).
- Schedule S line 2 (the tax less the high-road credit) and Form 540 lines 43
  (code 246) and 44 (code 187).
- FTB 4197 Part I columns (c) and (d): the credit from FTB 3820; column (b):
  the deductions less FTB 3820 line 6.
- Not covered here: the $250,000 limit on line 6 (a unit test), a business
  without a TCR (a unit test), and the gaps (unit tests).

## Hand check

| Line                          | Value                        | How                                                                                                                                                              |
| ----------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sch C lines 29, 31            | 1,020,000                    | the receipts; IRC 280E: no expense is claimed (Part II and Part V blank)                                                                                         |
| Sch SE lines 4a, 12, 13       | 941,970; 49,153; 24,577      | 1,020,000 × 92.35%; 21,836 + 27,317 (941,970 × 2.9%); half                                                                                                       |
| 8959 line 13, Sch 2 line 21   | 6,678; 55,831                | (941,970 − 200,000) × 0.9% = 6,677.73; 49,153 + 6,678                                                                                                            |
| 8995-A lines 2, 4, 39         | 995,423; 0; 0                | 1,020,000 − 24,577; no W-2 wages allocable to QBI (qbi-1); above the threshold the deduction is the W-2 limit, 0                                                  |
| 1040 lines 11a, 15            | 995,423; 979,673             | 1,020,000 − 24,577 (half SE tax); less 15,750, no QBI deduction                                                                                                  |
| 1040 lines 16, 24, 37         | 319,499; 375,330; 287,330    | 188,769.75 + 37% × (979,673 − 626,350) = 319,499.26; + 55,831; less 88,000 of payments                                                                          |
| Worksheet I, Rennick          | 70,272                       | 62,400 + 6,000 + 1,872 over 2,080 h = $33.78: all of it                                                                                                          |
| Worksheet I, Mirel 1          | 25,880                       | 22,880 + 3,000 over 1,040 h = $24.88, at least $24.75                                                                                                            |
| Worksheet I, Mirel 2          | 29,160                       | 24,960 + 3,000 + 1,200 over 1,040 h = $28.04                                                                                                                     |
| Worksheet I, Daxen            | 120,120                      | wage $55.00; total $62.21, over $57.75: 2,080 × $57.75                                                                                                           |
| Worksheet I, Selene           | 0                            | wage $60.00 is over $57.75                                                                                                                                       |
| Worksheet I, Tobin            | 0                            | 41,860 + 1,000 over 1,820 h = $23.55, under $24.75                                                                                                               |
| 3820 line 1                   | 245,432                      | the sum of column (k)                                                                                                                                            |
| 3820 lines 2, 3, 4            | 38,450; 12,600; 296,482      | 38,450.25 rounded; the training; the sum                                                                                                                         |
| 3820 lines 5, 6               | 74,121; 74,121               | 296,482 × 25% = 74,120.50, to the nearest dollar; under $250,000                                                                                                 |
| 3820 lines 8, 9               | 4,200; 78,321                | her 2024 line 11; 74,121 + 4,200                                                                                                                                 |
| 3820 copy 2 lines 7, 9        | 3,413; 3,413                 | 3,412.60 rounded; no carryover                                                                                                                                   |
| Sch CA line 3 col B           | 662,622                      | the expenses 280E took off: wages 391,300, benefits 32,200, pension 7,872, rent 96,000, insurance 18,000, taxes 42,000, utilities 14,400, supplies 9,800, other 51,050 |
| Sch CA line 3 col C           | 74,121                       | 3820 line 6 (K-1 line 7 reduces deductions at the entity level)                                                                                                  |
| 540 lines 15, 16, 17, 19      | 332,801; 74,121; 406,922; 401,216 | 995,423 − 662,622; 74,121; 332,801 + 74,121; less 5,706                                                                                                     |
| 540 lines 31, 35              | 34,049; 34,049               | 30,986.19 + 10.3% × (401,216 − 371,479) = 34,049.10; no exemption credit at this income                                                                          |
| Sch P lines 21, 22, 24        | 406,922; 77,970; 23,027      | AMTI = CA AGI; the exemption after its phase-out; 7% of 328,952                                                                                                  |
| Sch P Part III line 3         | 11,022                       | 34,049 − 23,027                                                                                                                                                  |
| Sch P line 6 (a), (b), (d)    | 81,734; 11,022; 70,712       | 78,321 + 3,413; the tax over TMT; the rest                                                                                                                       |
| 3820 copy 1 line 10a, line 11 | 11,022; 67,299               | own form first; 78,321 − 11,022                                                                                                                                  |
| 3820 copy 2 line 10a, line 11 | 0; 3,413                     | nothing left for it; 3,413 − 0                                                                                                                                   |
| Sch S lines 2, 5, 6, 12       | 23,027; 0.0614; 1,414; 1,414 | 34,049 − 11,022; 25,000 / 406,922; 23,027 × 0.0614; the smaller of 1,414 and 2,150                                                                               |
| 540 lines 43, 44, 48          | 11,022; 1,414; 21,613        | code 246; code 187; 34,049 − 12,436                                                                                                                              |
| 4197 Part I (b)               | 588,501                      | Schedule C lines 28 + 30 figured without IRC 280E, California amounts: 662,622 − 74,121 (3820 line 6)                                                            |
| 4197 Part I (c), (d)          | 74,121; 11,022               | 3820 line 6; 3820 line 10a                                                                                                                                       |
