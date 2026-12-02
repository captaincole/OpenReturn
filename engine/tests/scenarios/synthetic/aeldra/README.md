# aeldra — the sole owner of an Irish company (synthetic)

Aeldra Thornwick is single and lives in Austin, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She works part time for an Austin outfitter (one W-2). In 2023 she bought all the stock of Corrib Outdoor Supply Limited, an Irish wholesaler whose books are in euros. It is a controlled foreign corporation and she is its only U.S. shareholder: Categories 4 and 5a. So she completes all six pages of Form 5471, and item B checks only box 4 (`irs-5471-inst-2025::sec::item-b-category-of-filer::b01`). Its 2025 income is subpart F income (foreign personal holding company income and foreign base company sales income). It lent her $15,000 in 2025 out of earnings from before she bought it: a section 956 amount. It also paid her a distribution of her 2024 subpart F income, with a $640 exchange gain: separate Schedule P computes it, and Form 5471 Schedule I line 6 reads it (`irs-5471-inst-2025::sec::line-6::b01`). She takes the standard deduction. The return is federal only: Texas has no income tax.

The Schedule C and F amounts, and the Schedule I results of Worksheets A and B, are her stated answers from the company's accounts and her adviser's work. The U.S. dollar columns are stated, not translated by the engine (decision 5471-1).

Forms that file: Form 1040, Schedule 1, Form 5471. No line 5 dividend, so Form 1040 line 3b stays blank (the dividend gap is a unit test). She also states the fewest answers for the company's other separate schedules (`schedules.ts`): Schedules E, H, I-1, J, M, Q and R (Form 5471), all general category and in euros, agree with Schedules C, F and P; all its income is subpart F income, so Schedule I-1 line 6 and Form 8992 line 3 are 0 and no GILTI reaches Schedule 1, and the return waits for no answer.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Pecan Hollow Outfitters LLC | box 1 $61,000, box 2 $7,100 |
| Corrib: categories, stock | 4 and 5a; 100% of 100,000 ordinary shares |
| Corrib: Schedule C | 25 lines in euros and dollars (`corporation.ts`) |
| Corrib: Schedule F | 26 lines at the beginning and end of 2025 |
| Corrib: Schedule G | every answer No, except 18a Yes |
| Corrib: Schedule I | 1e $6,250, 1f $84,600, 2 $15,000 |
| Corrib: Schedule P | general category, group (j): €6,755 paid on 06-30-2025, dollar basis $7,311 (`corporation.ts`) |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 5471 Sch C 1c (EUR; USD) | 1a − 1b | 631,000; 713,030 |
| 5471 Sch C 3 | 1c − 2 | 186,000; 210,180 |
| 5471 Sch C 10 | lines 3 through 9 (8a a loss) | 198,500; 224,305 |
| 5471 Sch C 18 | lines 11 through 17 (no line 15) | 106,800; 120,684 |
| 5471 Sch C 19 | 10 − 18 | 91,700; 103,621 |
| 5471 Sch C 22 | 19 + 20 (a loss) − 21a − 21b | 78,900; 89,157 |
| 5471 Sch C 24 | 23a + 23b − 23c | 875; 8,139 |
| 5471 Sch F 14 (a); (b) | lines 1 to 13, less 2b, 9b, 10b, 12d | 909,000; 972,057 |
| 5471 Sch F 24 (a); (b) | lines 15 to 22, less 23 | 909,000; 972,057 |
| 5471 Sch G 6a | an individual claims no FDII deduction: No | No |
| 5471 Sch G 19a, 19b | domestic corporation filers only | blank |
| 5471 Sch I 1a, 9 | domestic corporation shareholders only | blank |
| Schedule 1 line 8n | Sch I 1e + 1f + 2 = 6,250 + 84,600 + 15,000 | 105,850 |
| Sch I line 6 | Schedule P: 6,755 ÷ 0.8496 (H.10, 06-30-2025) = 7,950.64, less basis 7,311 | 640 |
| Schedule 1 line 8z | Sch I line 6, "Form 5471" | 640 |
| Schedule 1 lines 9, 10 | 8n + 8z | 106,490 |
| 1040 line 1a, 1z | W-2 box 1 | 61,000 |
| 1040 line 8 | Schedule 1 line 10 | 106,490 |
| 1040 line 9, 11a | 61,000 + 106,490 | 167,490 |
| 1040 line 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 167,490 − 15,750 | 151,740 |
| 1040 line 16 | single rates: 1,192.50 + 4,386 + 12,072.50 + (151,740 − 103,350) × 24% = 29,264.60 | 29,265 |
| 1040 line 22, 24 | no credits | 29,265 |
| 1040 line 25a, 33 | W-2 box 2 | 7,100 |
| 1040 line 37 | 29,265 − 7,100 | 22,165 |

The rendered Form 5471 was read page by page: every value sits in its box.
