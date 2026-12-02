# pelivar — distributions from a Dutch company (synthetic)

Pelivar Ashgrove is single and lives in Reno, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She works for a Reno engineering firm (one W-2). She owns 60% of Zeewind Instrumenten B.V., a Dutch instrument maker whose books are in euros. Harbor Gauge Corporation, a U.S. company, owns the other 40%. Zeewind is a controlled foreign corporation, and she is in Categories 4 and 5a, so she files Form 5471 and separate Schedule R.

Zeewind paid four cash distributions in 2025, to both shareholders. The company's E&P and PTEP accounts split each one by code section. Her share is out of her earlier-taxed earnings (PTEP). Harbor Gauge's share is a section 245A dividend, and in June partly a hybrid dividend under section 301(c)(1). The year's earnings (€245,000 of net income per books, Schedule C line 22) and the earlier years' (retained earnings of $870,000 at the start of the year) cover all €255,000, so every part is out of E&P (section 316(a)) and none is a return of basis. Schedule R lists every distribution of the corporation (decision 5471-schedule-r-1), so it has nine rows.

Zeewind's 2025 earnings are tested income, so her income from it is her GILTI inclusion and the exchange gain on her PTEP, $1,850 (Form 5471 Schedule I line 6, Schedule 1 line 8z). Separate Schedule P computes it: each distribution at its day's spot rate (Federal Reserve H.10) less her dollar basis, 64,776.00 − 64,200 + 35,310.00 − 34,900 + 17,602.50 − 17,400 + 56,428.80 − 55,767 = 1,850.30. She takes the standard deduction. The return is federal only: Nevada has no income tax.

She owns her stock directly (Category 5a), so she attaches separate Schedule I-1 and figures her GILTI inclusion on Form 8992 and its Schedule A. Form 8992 Part II line 5 goes to Schedule 1 line 8o.

Forms checked: Schedule R (Form 5471), Form 5471 (a few totals; its own scenario is aeldra), Schedule I-1 (Form 5471), Schedule A (Form 8992), Form 8992, Schedule 1, Form 1040. Schedules E, H, J, M, P and Q (Form 5471) also file.

## Schedule I-1: what the answers rest on

The company's books give every line; where they state too little, the plainest consistent amount is used (`corporation.ts`).

- Line 1, "Enter the CFC's gross income" (`irs-5471-inst-2025::sec::line-1-4::b01`): Schedule C line 10, €662,000. No subpart F income, so no line 2 exclusion. The bank interest is under the de minimis amount of section 954(b)(3), so it stays in tested income as passive category income (code PAS).
- Line 5, "the deductions (including taxes) properly allocable to the amount on line 4" (`::line-5-4::b01`): Schedule C lines 11 to 21a, €417,000. Line 7 is all of its income tax.
- Line 8 (QBAI): the scenario states no quarter closes. They are the Schedule F depreciable property less its depreciation (lines 8a and 8b), on a straight line, at the 0.886 average. Land is not depreciable property.
- Line 10a: the bank interest, €4,000. No interest expense.
- Schedule A: she holds 60% of the one class of stock all year, so her shares are 60% of the Schedule I-1 dollars, kept to the cent. Harbor Gauge's dividends do not reduce her share (section 951(a)(2)(B) reaches only stock held for part of the year).

## What still waits

Schedules E, H, J, M and Q (Form 5471) wait for their answers. None sends an amount to Form 1040. Schedule P is her stated PTEP account and does not show the 2025 GILTI inclusion as section 951A PTEP. Regulations section 1.959-3(b) takes a distribution "first for the current taxable year" within section 959(c)(2), so her four distributions come first from the 2025 inclusion, not from the earlier group (j). That changes Schedule P and the section 986(c) gain on Schedule 1 line 8z ($1,850). A person decides how Schedule P changes.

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
| Sch I-1 line 1, 4 | Schedule C line 10 | 662,000 |
| Sch I-1 line 5 | 354,000 + 63,000 | 417,000 |
| Sch I-1 line 6 | 662,000 − 417,000; ÷ 0.886 (IRS 2025 average) = 276,523.70 | €245,000; $276,524 |
| Sch I-1 line 7 | 63,000 ÷ 0.886 | $71,106 |
| Sch I-1 line 8 | (229,997 + 229,633 + 229,270 + 228,907) ÷ 4 = 229,451.75; ÷ 0.886 | €229,452; $258,975 |
| Sch I-1 line 10a, 10c | Schedule C line 5; ÷ 0.886 | €4,000; $4,515 |
| Sch A row 1 (e), (g), (i) | 60% of 276,524, 258,975, 4,515 | 165,914.40; 155,385; 2,709 |
| 8992 Part I line 1, 3 | Sch A line 1 (e) | 165,914 |
| 8992 Part II line 2 | 10% of 155,385 = 15,538.50 | 15,539 |
| 8992 Part II line 3b, 3c | Sch A line 1 (i); 0 − 2,709, if zero or less 0 | 2,709; 0 |
| 8992 Part II line 4 | 15,539 − 0 | 15,539 |
| 8992 Part II line 5 | 165,914 − 15,539 | 150,375 |
| Sch A row 1 (k), (l) | 1.0000 × 150,375 | 150,375 |
| Schedule 1 line 8o | Form 8992 Part II line 5 | 150,375 |
| Schedule 1 line 8z | Form 5471 Schedule I line 6 | 1,850 |
| Schedule 1 line 9, 10 | 150,375 + 1,850 | 152,225 |
| 1040 line 1a, 1z | W-2 box 1 | 88,000 |
| 1040 line 8 | Schedule 1 line 10 | 152,225 |
| 1040 line 9, 11a | 88,000 + 152,225 | 240,225 |
| 1040 line 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 240,225 − 15,750 | 224,475 |
| 1040 line 16 | single rates: 40,199 + (224,475 − 197,300) × 32% = 48,895 | 48,895 |
| 1040 line 22, 24 | no credits | 48,895 |
| 1040 line 25a, 33 | W-2 box 2 | 11,200 |
| 1040 line 37 | 48,895 − 11,200 | 37,695 |

The rendered Schedule R, Schedule I-1, Schedule A and Form 8992 were read: every value sits in its box.
