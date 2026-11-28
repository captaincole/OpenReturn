# adelorna (synthetic, unverified)

Adelorna and Bram Tolvane are made-up taxpayers. No filed return, benchmark
case or IRS test package stands behind their values. Each Form 540 2EZ line
below was checked by hand against the form and its booklet, then the engine's
output was locked.

## Who they are

- Married filing jointly, full-year California residents (Sacramento). They
  rent their apartment all year.
- Adelorna (43) has a W-2: $70,400 of California wages, $1,450 of California
  tax withheld.
- Bram (67) is retired: a $14,000 pension on a 1099-R, $300 of California tax
  withheld.
- A credit union 1099-INT: $385.50 in box 1, $120 of U.S. savings bond
  interest in box 3. A fund's 1099-DIV: $640.25 of dividends, $410 of capital
  gain distributions.
- Two children, 11 and 8. No one can claim either spouse as a dependent.
- Use tax $14 (the lookup table). Full-year health coverage.
- Contributions: $20 to code 405, $195 to code 423 (a parks pass). The refund
  goes $500 to checking and the rest to savings. Voter information, both
  organ donor boxes, "No" to health care information, a third party designee.

## Documents

No PDF. The W-2, 1099-R, 1099-INT and 1099-DIV are forms Cade already reads.
The renter's credit record, line 6, the contributions, the accounts and the
yes/no choices are stated answers, new fact kinds with no FTB document.

## What it covers

- Form 540 2EZ files on its decision; Form 540 and Schedule CA do not.
- Every amount line of Sides 2 to 4 except lines 23a to 23c (see `chesmal`),
  27's penalty, 29, 31, 33 and 35 (the unit tests cover them).
- The 2EZ Table with two dependents, the senior exemption, the renter's
  credit, use tax, two contributions and a refund split over two accounts.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 7, 8 | 1, 2 | Bram is 65 or older; two children |
| 9 | 70,400 | W-2 box 16 |
| 10 | 386 | 1099-INT box 1, $385.50 rounded; box 3 left out |
| 11 | 640 | 1099-DIV box 1a, $640.25 rounded |
| 12 | 14,000 / 14,000 | 1099-R box 1; Form 1040 line 5b |
| 13 | 410 | 1099-DIV box 2a |
| 16 | 85,836 | 70,400 + 386 + 640 + 14,000 + 410 |
| 17 | 448 | joint table, 85,763–85,862, 2 dependents |
| 18 | 153 | one senior |
| 19 | 120 | joint, 85,836 ≤ 107,988, rented, no homeowner's exemption |
| 20, 21 | 273, 175 | 153 + 120; 448 − 273 |
| 22, 25 | 1,750 | 1,450 + 300 |
| 26 | 14 | stated use tax |
| 28, 30 | 1,736 | 1,750 − 14; no penalty |
| 32 | 1,561 | 1,736 − 175 |
| 34 | 215 | 20 + 195 |
| 36 | 1,346 | 1,561 − 215 |
| 37, 38 | 500, 846 | the stated $500; the rest |
