# bornhald — two controlled foreign corporations and their Schedules M (synthetic)

Bornhald Ashcombe is single and lives in Bellevue, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She owns Ashcombe Marine Supply Inc., a Washington corporation, and draws a salary from it (one W-2). She also controls two foreign companies:

- **Cascadia Rigging Ltd.**, a British Columbia maker of marine rigging. She owns 60%. Her brother Corlan, a U.S. citizen, owns 40%. Its books are in Canadian dollars.
- **Ashcombe Trading (Hong Kong) Limited**, her wholly owned sourcing company. Its books are in U.S. dollars.

Both are controlled foreign corporations, and she is in Categories 4 and 5a for each. So she files two Forms 5471 and two Schedules M (`irs-5471-inst-2025::sec::schedule-m::b01`). Both companies earn active business income only, so neither has a subpart F amount on Schedule I, and nothing reaches Schedule 1. Active income can still be tested income for a GILTI inclusion (Form 8992, Schedule 1 line 8o). Form 8992 has no rules yet (Form 5471 `QUESTIONS.md`, item 18), so this return shows none: its Form 1040 checks only that Schedule M changes nothing. She takes the standard deduction. The return is federal only: Washington has no income tax.

Forms that file: Form 1040, Form 5471 (two copies), Schedule M (two copies). The golden PDFs hold the first copy of each; the unit tests check the second.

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

Form 1040, which Schedule M does not change:

| Line | Rule | Value |
| --- | --- | --- |
| 1a, 1z, 9, 11 | W-2 box 1 | 118,000 |
| 12e, 14 | single standard deduction | 15,750 |
| 15 | 118,000 − 15,750 | 102,250 |
| 16 | single rates: 1,192.50 + 4,386 + (102,250 − 48,475) × 22% = 17,409 | 17,409 |
| 22, 24 | no credits or other taxes | 17,409 |
| 25a, 33 | W-2 box 2 | 19,400 |
| 34, 35a | 19,400 − 17,409 | 1,991 |

The rendered Schedule M was read page by page, both copies: every value sits in its box.
