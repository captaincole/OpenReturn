# chesmal (synthetic, unverified)

Chesmal and Teodor Arvenna are made-up taxpayers. No filed return, benchmark
case or IRS test package stands behind their values. Each Form 540 2EZ line
below was checked by hand against the form and its booklet, then the engine's
output was locked.

## Who they are

- Married filing jointly, full-year California residents (Fresno). They rent
  their apartment all year.
- Chesmal (23) has a W-2: $21,500 of California wages, $45 of California tax
  withheld. She was in Fresno County foster care from 14 to 18 and consents
  to the CDSS check. Teodor (24) is a student with no income.
- One son, Pell, 3. No one can claim either spouse as a dependent.
- No use tax. Full-year coverage (Medi-Cal).

## Documents

No PDF. The W-2 is a form Cade already reads; the rest are stated answers.

## What it covers

- FTB 3514 files with Form 540 2EZ (its fallback now counts the 2EZ), and its
  three credits reach lines 23a, 23b and 23c.
- Line 17 at 0 below the joint table's first row, the renter's credit with no
  tax to reduce, line 26 at 0 with the "no use tax owed" box, and a refund.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 8 | 1 | Pell |
| 9, 16 | 21,500 | W-2 box 16 |
| 17 | 0 | joint table, 0–37,862 |
| 19, 20 | 120 | joint, rented, no homeowner's exemption |
| 21 | 0 | 0 − 120, not below 0 |
| 22 | 45 | W-2 box 17 |
| 23a | 344 | FTB 3514 line 20 |
| 23b | 1,189 | FTB 3514 line 28: a child under 6 |
| 23c | 1,189 | FTB 3514 line 39: a former foster youth aged 18 to 25 |
| 25 | 2,767 | 45 + 344 + 1,189 + 1,189 |
| 26 | 0 | no use tax; "No use tax is owed" checked |
| 28, 30, 32, 36 | 2,767 | no use tax, no penalty, no tax, no contribution |
