# bornhald — two controlled foreign corporations, their Schedules M and GILTI (synthetic)

Bornhald Ashcombe is single and lives in Bellevue, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She owns Ashcombe Marine Supply Inc., a Washington corporation, and draws a salary from it (one W-2). She also controls two foreign companies:

- **Cascadia Rigging Ltd.**, a British Columbia maker of marine rigging. She owns 60%. Her brother Corlan, a U.S. citizen, owns 40%. Its books are in Canadian dollars.
- **Ashcombe Trading (Hong Kong) Limited**, her wholly owned sourcing company. Its books are in U.S. dollars.

Both are controlled foreign corporations, and she is in Categories 4 and 5a for each. So she files two Forms 5471 and two Schedules M (`irs-5471-inst-2025::sec::schedule-m::b01`). Both companies earn active business income only, so neither has a subpart F amount on Schedule I. That active income is tested income. She owns the stock of both directly, so she attaches a separate Schedule I-1 to each Form 5471 and figures her GILTI inclusion on Form 8992 and its Schedule A, one row per company. Form 8992 Part II line 5 goes to Schedule 1 line 8o. Neither company made a distribution, so each Schedule R has no row. She takes the standard deduction. The return is federal only: Washington has no income tax.

Forms that file: Form 1040, Schedule 1, Form 5471, Schedules E, G-1, H, I-1, J, M, P, Q and R (Form 5471; two copies each), Form 8992 and Schedule A (Form 8992). The golden PDFs hold the first copy of Form 5471, Schedule M and Schedule I-1, Schedule A, Form 8992, Schedule 1 and Form 1040; Schedule A row 2 checks the second Schedule I-1, and the unit tests check the second Schedule M.

## Schedule I-1: what the answers rest on

Each company's books give every line; where they state too little, the plainest consistent amount is used (`corporations.ts`).

- Line 1, "Enter the CFC's gross income" (`irs-5471-inst-2025::sec::line-1-4::b01`): Schedule C line 10. No line 2 exclusion: no subpart F income, no related-party dividend, no high-tax election.
- Line 5, "the deductions (including taxes) properly allocable to the amount on line 4" (`::line-5-4::b01`): Schedule C lines 11 to 21a.
- Line 7: all of each company's income tax is on tested income.
- Line 8 (QBAI): the scenario states no quarter closes. They are the Schedule F depreciable property less its depreciation (lines 8a and 8b), on a straight line from the start to the end of the year; Cascadia's at the 1.398 average.
- Lines 9a and 10a: each company's interest. Cascadia's interest income is the Hong Kong company's interest to it (Schedule M line 11, column (d)), which section 954(c)(6) keeps out of subpart F income.
- Schedule A: one class of stock, held all year, so her shares are 60% of Cascadia's Schedule I-1 dollars (kept to the cent) and 100% of the Hong Kong company's.

## What still waits

Schedules E, G-1 (the cost sharing arrangement), H, J, P and Q of each company wait for their answers. None sends an amount to Form 1040.

## What the Schedules M cover

The Schedule M answers are her statements from each company's related-party ledger, in its own currency (`transactions.ts`). The engine translates Cascadia's Canadian dollars at the IRS 2025 yearly average, 1.398 per U.S. dollar (decision 5471-schedule-m-1), and prints "CAD 1.3980". The Hong Kong company prints its U.S. dollars as they are, with "USD 1.0000".

- Column (b), Bornhald: she bought rigging for her own boat, rented the company's flat, and owed a small balance. Nothing is paid to her: a payment to her would be income on her own return.
- Column (c), her Washington company: most of the trade, fees, loan guarantees and balances.
- Column (d), her other foreign company: cost sharing, platform contributions, inventory, interest and a loan. Each company's column (d) mirrors the other's.
- Column (e), Corlan: a patent, engineering fees, and a loan with its interest.
- Column (f) stays empty: no corporation controls either company.
- Lines 9, 10, 12, 24, 25 and 27 stay empty: neither company paid or received dividends or insurance premiums. The unit tests cover them.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Ashcombe Marine Supply Inc. | box 1 $118,000, box 2 $19,400 |
| Cascadia: Form 5471 | Categories 4 and 5a; 6,000 of 10,000 shares; Schedules C and F in CAD and USD (`corporations.ts`) |
| Cascadia: Schedule M | 40 amounts in CAD over lines 1 to 34 (`transactions.ts`) |
| Hong Kong company: Form 5471 | Categories 4 and 5a; 1,000 of 1,000 shares; Schedules C and F in USD |
| Hong Kong company: Schedule M | 17 amounts in USD |

## Hand check

Cascadia's Schedule M (copy 1). Each box is the Canadian amount divided by 1.398, kept to the cent, then rounded to the dollar.

| Line | Rule | Value |
| --- | --- | --- |
| 1 (b); (c) | 4,200 / 1.398; 1,860,000 / 1.398 | 3,004; 1,330,472 |
| 2 (c), 3 (c) | 75,000 / 1.398; 40,000 / 1.398 | 53,648; 28,612 |
| 4 (d), 5 (d) | 120,000 / 1.398; 210,000 / 1.398 | 85,837; 150,215 |
| 6 (c); (d) | 96,000 / 1.398; 54,000 / 1.398 | 68,670; 38,627 |
| 7 (c) | 33,000 / 1.398 | 23,605 |
| 8 (b); (c) | 9,000 / 1.398; 64,000 / 1.398 | 6,438; 45,780 |
| 11 (d), 13 (c) | 18,000 / 1.398; 6,500 / 1.398 | 12,876; 4,650 |
| 14 (c); (d) | (22,000 + 5,600) / 1.398; 8,400 / 1.398 | 19,742; 6,009 |
| 15 (b) | 3,004 + 6,438 | 9,442 |
| 15 (c) | 1,330,472 + 53,648 + 28,612 + 68,670 + 23,605 + 45,780 + 4,650 + 19,742 | 1,575,179 |
| 15 (d) | 85,837 + 150,215 + 38,627 + 12,876 + 6,009 | 293,564 |
| 16 (c); (d) | 430,000 / 1.398; 515,000 / 1.398 | 307,582; 368,383 |
| 17 (c), 18 (e) | 58,000 / 1.398; 120,000 / 1.398 | 41,488; 85,837 |
| 19 (d), 20 (d) | 45,000 / 1.398; 160,000 / 1.398 | 32,189; 114,449 |
| 21 (c); (e) | 72,000 / 1.398; 45,000 / 1.398 | 51,502; 32,189 |
| 22 (c); (d) | 27,500 / 1.398; 19,000 / 1.398 | 19,671; 13,591 |
| 23 (c); (d) | 38,000 / 1.398; 61,000 / 1.398 | 27,182; 43,634 |
| 26 (c); (e) | 3,600 / 1.398; 9,000 / 1.398 | 2,575; 6,438 |
| 28 (c), 29 (c) | 4,000 / 1.398; 14,000 / 1.398 | 2,861; 10,014 |
| 30 (c) | 307,582 + 41,488 + 51,502 + 19,671 + 27,182 + 2,575 + 2,861 + 10,014 | 462,875 |
| 30 (d) | 368,383 + 32,189 + 114,449 + 13,591 + 43,634 | 572,246 |
| 30 (e) | 85,837 + 32,189 + 6,438 | 124,464 |
| 31 (c); (d) | 118,000 / 1.398; 16,800 / 1.398 | 84,406; 12,017 |
| 32 (c); (e) | 50,000 / 1.398; 200,000 / 1.398 | 35,765; 143,062 |
| 33 (b); (c); (d) | 1,500, 195,000, 24,000, each / 1.398 | 1,073; 139,485; 17,167 |
| 34 (d) | 300,000 / 1.398 | 214,592 |

The Hong Kong company's Schedule M (copy 2) prints its dollars as stated. Line 15: (c) 212,000 + 18,000 = 230,000; (d) 368,383 + 32,189 + 114,449 + 13,591 + 43,634 = 572,246. Line 30: (c) 64,000; (d) 85,837 + 150,215 + 38,627 + 12,876 + 6,009 = 293,564.

Schedule I-1, Form 8992 and Form 1040. Schedule M changes none of them.

| Line | Rule | Value |
| --- | --- | --- |
| Cascadia I-1 line 1 | 4,800,000 − 60,000 − 3,150,000 + 18,000 + 25,000 | 1,633,000 |
| Cascadia I-1 line 5 | 640,000 + 120,000 + 12,600 + 85,000 + 30,000 + 210,000 + 130,000 | 1,227,600 |
| Cascadia I-1 line 6 | 1,633,000 − 1,227,600; ÷ 1.398 (IRS 2025 average) = 289,985.69 | CAD 405,400; $289,986 |
| Cascadia I-1 line 7 | 130,000 ÷ 1.398 | $92,990 |
| Cascadia I-1 line 8 | (838,520 + 838,241 + 837,961 + 837,682) ÷ 4; ÷ 1.398 | CAD 838,101; $599,500 |
| Cascadia I-1 line 9d; 10c | 12,600 ÷ 1.398; 18,000 ÷ 1.398 | $9,013; $12,876 |
| Hong Kong I-1 line 1, 5, 6 | 1,240,000 − 790,000 + 61,000; 374,876 + 22,600; 511,000 − 397,476 | 511,000; 397,476; 113,524 |
| Hong Kong I-1 line 8, 9d | (39,750 + 37,500 + 35,250 + 33,000) ÷ 4; Schedule C line 13 | 36,375; 12,876 |
| Sch A row 1 (e), (g), (i), (j) | 60% of 289,986, 599,500, 12,876, 9,013 | 173,991.60; 359,700; 7,725.60; 5,407.80 |
| Sch A row 2 (e), (g), (j) | 100% | 113,524; 36,375; 12,876 |
| 8992 Part I line 1, 3 | 173,991.60 + 113,524 | 287,516 |
| 8992 Part II line 2 | 10% of (359,700 + 36,375) = 39,607.50 | 39,608 |
| 8992 Part II line 3a, 3b, 3c | 5,407.80 + 12,876; 7,725.60; 18,284 − 7,726 | 18,284; 7,726; 10,558 |
| 8992 Part II line 4 | 39,608 − 10,558 | 29,050 |
| 8992 Part II line 5 | 287,516 − 29,050 | 258,466 |
| Sch A (k), (l) | 173,992 ÷ 287,516 = 0.6052, × 258,466; 0.3948 × 258,466 | 156,424; 102,042 |
| Schedule 1 line 8o, 9, 10 | Form 8992 Part II line 5 | 258,466 |
| 1040 line 1a, 1z | W-2 box 1 | 118,000 |
| 1040 line 8 | Schedule 1 line 10 | 258,466 |
| 1040 line 9, 11a | 118,000 + 258,466 | 376,466 |
| 1040 line 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 376,466 − 15,750 | 360,716 |
| 1040 line 16 | single rates: 57,231 + (360,716 − 250,525) × 35% = 95,797.85 | 95,798 |
| 1040 line 22, 24 | no credits or other taxes | 95,798 |
| 1040 line 25a, 33 | W-2 box 2 | 19,400 |
| 1040 line 37 | 95,798 − 19,400 | 76,398 |

The rendered Schedule M was read page by page, both copies: every value sits in its box. So were Schedule I-1, Schedule A and Form 8992.
