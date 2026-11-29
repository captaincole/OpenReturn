# isam — a filmmaker's look-back interest (synthetic)

Isam Varrowind is single and lives in Austin, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`). The return is federal only: Texas has no income tax.

He runs a documentary film business (Schedule C, cash method). He finished and released a feature documentary in 2022, with a cost of $480,000, and depreciates it under the income forecast method. 2025 is the 3rd tax year after 2022, so it is a recomputation year. Redone with the film's actual income, 2022 had $30,000 too much depreciation, 2023 $20,000 too little, and 2024 $12,000 too much. He states each year's amounts from the redone schedule and his 2022 to 2024 returns. He has no input documents.

The scenario renders a filled Form 8866. Three prior years need two forms: the first has 2022 and 2023, the second has 2024. Columns 2022 and 2024 have an increase in tax, so interest is due; 2023 has a decrease, so interest is refunded. The net interest owed, line 10, goes to Schedule 2 line 17n and raises the tax on Form 1040. The golden PDF holds the first form; `tests/unit/federal/8866/copies.test.ts` checks the second. The limit tests and the refund case are unit tests (`tests/unit/federal/8866/`).

Forms that file: Form 1040, Schedules 1, 2, C and SE, Form 8995, Form 8866.

## Inputs

| Input                                 | Amounts                                                                                       |
| ------------------------------------- | --------------------------------------------------------------------------------------------- |
| Business, Varrowind Documentary Films | receipts $260,000; supplies $70,000, insurance $8,000, utilities $7,000                       |
| Look-back, 2022                       | taxable income $95,000; adjustment +$30,000; tax recomputed $23,836; tax as reported $16,517  |
| Look-back, 2023                       | taxable income $120,000; adjustment −$20,000; tax recomputed $17,400; tax as reported $22,200 |
| Look-back, 2024                       | taxable income $125,000; adjustment +$12,000; tax recomputed $25,923; tax as reported $23,043 |
| Look-back, 2025 (recomputation year)  | adjustment −$22,000; tax on line 3 $15,926                                                    |

The recomputed and reported taxes are each year's single rate schedule on the line 3 and line 1 amounts.

## Hand check

The interest runs from April 15 after each year to April 15, 2026. Each accrual period starts the day after a due date and keeps the rate of its first day (Table 1: 7% from April 16, 2023; 8% from April 16, 2024; 7% from April 16, 2025). Each day grows by the rate over 365, or 366 in 2024.

| Line                                                      | Rule                                                                                                                               | Value                             |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| 8866 recomputation year line 1                            | Form 1040 line 15                                                                                                                  | 117,509                           |
| 8866 line 1 (a), (b); second form (a)                     | stated                                                                                                                             | 95,000; 120,000; 125,000          |
| 8866 line 2 recomputation year, (a), (b); second form (a) | stated                                                                                                                             | −22,000; 30,000; −20,000; 12,000  |
| 8866 line 2 (c)                                           | (a) + (b) of both forms (row 8866-1)                                                                                               | 22,000                            |
| 8866 line 3 recomputation year, (a), (b); second form (a) | line 1 + line 2                                                                                                                    | 95,509; 125,000; 100,000; 137,000 |
| 8866 line 4 recomputation year, (a), (b); second form (a) | stated                                                                                                                             | 15,926; 23,836; 17,400; 25,923    |
| 8866 line 5 (a), (b); second form (a)                     | stated                                                                                                                             | 16,517; 22,200; 23,043            |
| 8866 line 6 (a), (b); second form (a)                     | line 4 − line 5                                                                                                                    | 7,319; −4,800; 2,880              |
| 8866 line 7 (a)                                           | 7,319 × [(1 + .07/365)^260 × (1 + .07/366)^106 × (1 + .08/366)^260 × (1 + .08/365)^105 × (1 + .07/365)^365 − 1] = 7,319 × 0.246025 | 1,801                             |
| 8866 line 8 (b)                                           | 4,800 × [(1 + .08/366)^260 × (1 + .08/365)^105 × (1 + .07/365)^365 − 1] = 4,800 × 0.161635                                         | 776                               |
| 8866 second form line 7 (a)                               | 2,880 × [(1 + .07/365)^365 − 1] = 2,880 × 0.072501                                                                                 | 209                               |
| 8866 line 7 (c)                                           | 1,800.66 + 208.80, rounded once                                                                                                    | 2,009                             |
| 8866 line 8 (c)                                           | 775.85                                                                                                                             | 776                               |
| 8866 line 10                                              | 2,009 − 776                                                                                                                        | 1,233                             |
| Schedule 2 line 17n, 18                                   | 8866 line 10                                                                                                                       | 1,233                             |
| Schedule 2 line 21                                        | 24,727 self-employment tax + 1,233                                                                                                 | 25,960                            |
| 1040 line 23                                              | Schedule 2 line 21                                                                                                                 | 25,960                            |
| 1040 line 24                                              | 21,049 + 25,960                                                                                                                    | 47,009                            |
| 1040 line 37                                              | no payments                                                                                                                        | 47,009                            |
