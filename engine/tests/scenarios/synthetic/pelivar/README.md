# pelivar — distributions from a Dutch company (synthetic)

Pelivar Ashgrove is single and lives in Reno, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She works for a Reno engineering firm (one W-2). She owns 60% of Zeewind Instrumenten B.V., a Dutch instrument maker whose books are in euros. Harbor Gauge Corporation, a U.S. company, owns the other 40%. Zeewind is a controlled foreign corporation, and she is in Categories 4 and 5a, so she files Form 5471 and separate Schedule R.

Zeewind paid four cash distributions in 2025, to both shareholders. The company's E&P and PTEP accounts split each one by code section. Her share is out of her earlier-taxed earnings (PTEP). Harbor Gauge's share is a section 245A dividend, and in June partly a hybrid dividend under section 301(c)(1). The year's earnings (€245,000 of net income per books, Schedule C line 22) and the earlier years' (retained earnings of $870,000 at the start of the year) cover all €255,000, so every part is out of E&P (section 316(a)) and none is a return of basis. Schedule R lists every distribution of the corporation (decision 5471-schedule-r-1), so it has nine rows.

Her only income from Zeewind is the exchange gain on her PTEP, $1,850 (Form 5471 Schedule I line 6, Schedule 1 line 8z). Separate Schedule P computes it: each distribution at its day's spot rate (Federal Reserve H.10) less her dollar basis, 64,776.00 − 64,200 + 35,310.00 − 34,900 + 17,602.50 − 17,400 + 56,428.80 − 55,767 = 1,850.30. She takes the standard deduction. The return is federal only: Nevada has no income tax.

Forms checked: Schedule R (Form 5471), Form 5471 (a few totals; its own scenario is aeldra), Schedule 1, Form 1040.

## Inputs

| Input                            | Amounts                                           |
| -------------------------------- | ------------------------------------------------- |
| W-2, Truckee Meadows Sensing LLC | box 1 $88,000, box 2 $11,200                      |
| Zeewind: categories, stock       | 4 and 5a; 60% of 200,000 ordinary shares          |
| Zeewind: Schedules C, F, G, I    | `corporation.ts`                                  |
| Zeewind: Schedule P              | group (j), her 60% of each PTEP row, with her dollar basis (`corporation.ts`) |
| Zeewind: Schedule R              | 4 cash distributions, €255,000 (`corporation.ts`) |

## Hand check

| Line                            | Rule                                                                                                           | Value                                                                 |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Sch R header                    | filer, SSN, corporation, reference ID; no EIN                                                                  | Pelivar Ashgrove; 400-00-5472; Zeewind Instrumenten B.V.; ZEEWIND2021 |
| Sch R lines 1, 2                | 03-31-2025: €100,000 = PTEP 60,000 + section 245A 40,000; both out of E&P                                      | (c) 60,000, 40,000; (d) the same                                      |
| Sch R lines 3 to 5              | 06-30-2025: €50,000 = PTEP 30,000 + 245A 12,000 + 301(c)(1) 8,000                                              | (c) = (d): 30,000, 12,000, 8,000                                      |
| Sch R lines 6, 7                | 09-30-2025: €25,000 = PTEP 15,000 + 245A 10,000                                                                | (c) = (d): 15,000, 10,000                                             |
| Sch R lines 8, 9                | 12-15-2025: €80,000 = PTEP 48,000 + 245A 32,000                                                                | (c) = (d): 48,000, 32,000                                             |
| Sch R line 10 to 24             | no more parts                                                                                                  | blank                                                                 |
| Sch R column (d) total          | to Schedule J line 9 column (f)                                                                                | 255,000                                                               |
| 5471 Sch C lines 10, 18, 22 (€) | 1,850,000 − 12,000 − 1,180,000 + 4,000; 240,000 + 36,000 + 28,000 + 9,000 + 41,000; 662,000 − 354,000 − 63,000 | 662,000; 354,000; 245,000                                             |
| 5471 Sch F lines 14, 24 (end)   | assets; liabilities and equity                                                                                 | 1,635,960 both                                                        |
| Schedule 1 line 8z, 9, 10       | Form 5471 Schedule I line 6                                                                                    | 1,850                                                                 |
| 1040 line 1a, 1z                | W-2 box 1                                                                                                      | 88,000                                                                |
| 1040 line 8                     | Schedule 1 line 10                                                                                             | 1,850                                                                 |
| 1040 line 9, 11a                | 88,000 + 1,850                                                                                                 | 89,850                                                                |
| 1040 line 12e, 14               | single standard deduction                                                                                      | 15,750                                                                |
| 1040 line 15                    | 89,850 − 15,750                                                                                                | 74,100                                                                |
| 1040 line 16                    | tax table, single, 74,100–74,150: 1,192.50 + 4,386 + (74,125 − 48,475) × 22%                                   | 11,222                                                                |
| 1040 line 22, 24                | no credits                                                                                                     | 11,222                                                                |
| 1040 line 25a, 33               | W-2 box 2                                                                                                      | 11,200                                                                |
| 1040 line 37                    | 11,222 − 11,200                                                                                                | 22                                                                    |

The rendered Schedule R was read: every value sits in its box.
