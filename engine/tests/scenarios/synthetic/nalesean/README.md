# nalesean (synthetic, unverified)

Nalesean Torvane is a made-up taxpayer. No filed return, benchmark case or
answer key stands behind his values. The lines below were checked by hand
against the forms and their instructions, then the engine's output was locked.

## Who he is

- Single, a full-year California resident (Sacramento).
- He runs Tairen Leaf Dispensary, a cannabis retail store, as a sole
  proprietor (Schedule C, cash method, inventory at cost). The store holds a
  DCC Type-10 license, so it is a commercial cannabis activity licensed under
  CA MAUCRSA (the FTB 4197 activity fact).
- The store sells cannabis, a schedule I substance under federal law for all
  of 2025, so it is subject to IRC 280E: he answers yes
  (`subjectToSection280E`). Federal law allows the store no deduction; only the
  cost of the cannabis it sold reduces its income.
- California does not follow 280E for a licensee (R&TC 17209), so his
  California income allows the expenses.
- He paid $164,000 of federal and $13,000 of California estimated tax.

## The store's year

| Item                                      | Amount  |
| ----------------------------------------- | ------- |
| Gross receipts                            | 900,000 |
| Inventory, January 1                      | 60,000  |
| Purchases                                 | 430,000 |
| Inventory, December 31                    | 70,000  |
| Wages                                     | 150,000 |
| Rent                                      | 60,000  |
| Taxes and licenses                        | 25,000  |
| Legal and professional                    | 18,000  |
| Insurance                                 | 12,000  |
| Utilities                                 | 9,000   |
| Supplies                                  | 7,000   |
| Repairs                                   | 5,000   |
| Advertising                               | 4,000   |
| Security guard service (Part V)           | 20,000  |
| Expenses in all                           | 310,000 |

## Documents

None. The store's books and inventory counts are his answers, as for liah.

## What it covers

- Schedule C for a business subject to IRC 280E: Part III and line 4 stay,
  Part II, line 30 and Part V stay blank, and line 29 is line 7 (decisions
  schedule-c-1 and schedule-c-2).
- The larger profit on Schedule 1 line 3, Schedule SE (net earnings are the
  profit as figured for income tax, section 1402(a)), Form 8959, Form 8995-A
  and Form 1040. The wages were deducted on Part II, which 280E disallows, so
  none is allocable to QBI and the W-2 wage limit is 0 (decision qbi-1).
- Schedule CA (540) line 3 column B: the $310,000 of expenses back for a
  licensee (decision schedule-ca-3); Form 540 lines 13 to 19.
- FTB 4197 column (b): the same $310,000, the deductions California allows
  (decision 4197-1).
- Not covered here: a business with no license, the answer unstated, a home
  office, expenses above gross income and a credit of the business (unit
  tests in `tests/unit/federal/schedule-c/section280E.test.ts` and
  `tests/unit/state/ca/schedule-ca/section280E.test.ts`).

## Hand check

| Line                         | Value                      | How                                                                         |
| ---------------------------- | -------------------------- | --------------------------------------------------------------------------- |
| Sch C lines 1, 3             | 900,000                    | the receipts; no returns                                                    |
| Sch C lines 35, 36, 40, 41   | 60,000; 430,000; 490,000; 70,000 | the inventory counts and purchases; 60,000 + 430,000                  |
| Sch C lines 42, 4            | 420,000                    | 490,000 − 70,000                                                            |
| Sch C lines 5, 7, 29, 31     | 480,000                    | 900,000 − 420,000; no expense claimed (IRC 280E)                            |
| Sch C lines 8 to 28, 30, 48  | blank                      | IRC 280E allows no deduction                                                |
| Sch SE lines 2, 3            | 480,000                    | Schedule C line 31                                                          |
| Sch SE lines 4a, 6           | 443,280                    | 480,000 × 92.35%                                                            |
| Sch SE lines 9, 10           | 176,100; 21,836            | the wage base; 176,100 × 12.4% = 21,836.40                                  |
| Sch SE lines 11, 12, 13      | 12,855; 34,691; 17,346     | 443,280 × 2.9% = 12,855.12; the sum; half, 17,345.50 rounded up             |
| Form 8959 lines 8, 12, 13    | 443,280; 243,280; 2,190    | Schedule SE line 6; less the $200,000 threshold; × 0.9% = 2,189.52           |
| Sch 2 lines 4, 11, 21        | 34,691; 2,190; 36,881      | Schedule SE line 12; Form 8959 line 18; the sum                             |
| 1040 lines 8, 9, 10, 11      | 480,000; 480,000; 17,346; 462,654 | Schedule 1 lines 10 and 26                                           |
| 8995-A lines 2, 3            | 462,654; 92,531            | 480,000 − 17,346; × 20% = 92,530.80                                         |
| 8995-A lines 4 to 16         | 0                          | no W-2 wages allocable to QBI (the wage expense is disallowed) and no UBIA; taxable income 446,904 is above 247,300, so line 15 is the W-2 limit, 0 |
| 8995-A lines 33, 36, 39      | 446,904; 89,381; 0         | 462,654 − 15,750; × 20%; the smaller of 0 and 89,381                        |
| 1040 lines 12e, 13a, 14, 15  | 15,750; 0; 15,750; 446,904 | the standard deduction; no QBI deduction; 462,654 − 15,750                  |
| 1040 line 16                 | 125,964                    | 446,904 × 35% − 30,452.75 = 125,963.65 (Tax Computation Worksheet); no AMT: 446,904 − 88,100 gives 95,683 |
| 1040 lines 23, 24            | 36,881; 162,845            | Schedule 2 line 21; 125,964 + 36,881                                        |
| 1040 lines 26, 34            | 164,000; 1,155             | four payments of 41,000; 164,000 − 162,845                                  |
| Sch CA line 3 A, B           | 480,000; 310,000           | Schedule 1 line 3; the expenses 280E took off                               |
| Sch CA lines 15, 27 A; 27 B  | 17,346; 462,654; 310,000   | half the SE tax; federal AGI; line 10 column B                              |
| 540 lines 13, 14, 15, 17     | 462,654; 310,000; 152,654; 152,654 | federal AGI; Schedule CA line 27 column B; the difference; no additions |
| 540 lines 18, 19             | 5,706; 146,948             | the 2025 standard deduction; 152,654 − 5,706                                |
| 540 lines 31, 35             | 10,105                     | 3,201.97 + 9.3% × (146,948 − 72,724) = 10,104.80; the exemption credit is phased out (federal AGI above $252,203) |
| 540 lines 72, 97             | 13,000; 2,895              | the estimated payments; 13,000 − 10,105                                     |
| 4197 Part I (b)              | 310,000                    | Schedule C lines 28 + 30 figured without IRC 280E, California amounts       |
