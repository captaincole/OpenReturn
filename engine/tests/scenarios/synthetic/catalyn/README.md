# catalyn — a made-up owner of a Canadian studio that deals with her U.S. company (synthetic)

Catalyn Ferrisdale is single and lives in Reno, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against Schedule M (Form 8858), Form 8858 and their instructions, then locked (`verification: "unverified"`).

Catalyn owns all of Ferrisdale Studio ULC, a ceramic design studio in Halifax, Canada. The studio is disregarded since its organization in 2019, so it is a foreign disregarded entity (FDE). Catalyn is its direct tax owner: a category 1 filer of Form 8858, who completes Schedule M. The studio's functional currency is the Canadian dollar. Schedule M translates each amount at the IRS 2025 average of 1.398 (decision 8858-1).

Catalyn also owns all of Marwood Clay Works Inc., a Nevada corporation. In 2025 the studio designed for Marwood, licensed patterns to it, lent it money and guaranteed its credit line. It also bought pottery wheels, technicians' time, commissions and kiln time from Marwood, borrowed from it and paid it a guarantee fee. Those dealings are column (c) of the U.S. Tax Owner set. Column (b) stays blank: Catalyn is the tax owner (`schedule-m-form::b04`). Marwood files its own return; nothing from it reaches Catalyn's return.

The studio's income is Catalyn's own income. Her Schedule C states the same business in dollars from the same books. Form 8858 and Schedule M add nothing to the return. The studio sells no goods, so lines 1, 2, 6, 11 and 13 of Schedule M stay blank: the engine's Schedule C does not model cost of goods sold. The unit tests cover those lines and the other sets of columns.

Catalyn claims no credit for the Canadian tax: it is a foreign branch category tax, and the engine's Form 1116 does not fill that category yet (Form 8858 QUESTIONS.md). The return is federal only: Nevada has no income tax.

Forms that file: Form 1040, Schedules 1, 2, B, C and SE, Forms 8995 and 8858, and Schedule M (Form 8858).

## Inputs

| Input                                              | Amounts                                                                                                                                                                                                                                                                                               |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Studio, Schedule C (Form 8858) in Canadian dollars | license fees 55,920; design work 447,360; interest 2,796; other income 8,098; deductions 252,898; income tax 41,940                                                                                                                                                                                   |
| Schedule C-1                                       | no remittances; method unchanged                                                                                                                                                                                                                                                                      |
| Schedule F (dollars)                               | beginning: current 40,000, other 10,000, liabilities 5,000; end: current 60,000, other 12,000, liabilities 8,000                                                                                                                                                                                      |
| Schedule G                                         | all No, except line 6 (a QBU) Yes; no Top-up Tax                                                                                                                                                                                                                                                      |
| Schedule H adjustment                              | add the income tax 41,940                                                                                                                                                                                                                                                                             |
| Schedule J                                         | Canada 41,940 Canadian dollars, foreign branch category                                                                                                                                                                                                                                               |
| Schedule M, column (c), Canadian dollars           | design work 167,760; commissions 4,200; license fees 55,920; interest 2,796; guarantee fee 1,398; sample fees 2,500; pottery wheels 3,355; technicians 27,960; commissions 6,990; kiln time 16,776; interest 1,398; guarantee fee 699; largest balance borrowed 41,940; largest balance loaned 69,900 |
| Schedule C (Form 1040), in dollars                 | receipts $360,000; other income $7,793; wages $100,000; rent $30,000; contract labor $20,000; equipment rent $12,000; office $10,000; commissions $5,000; supplies $2,400; interest $1,000; guarantee fee $500                                                                                        |
| Estimated tax payments                             | 4 × $10,000                                                                                                                                                                                                                                                                                           |

## Hand check

| Line                      | Rule                                                                          | Value                           |
| ------------------------- | ----------------------------------------------------------------------------- | ------------------------------- |
| Sch. M header             | the filer is the tax owner: her name and SSN twice                            | Catalyn Ferrisdale, 400-00-8859 |
| Sch. M rate               | CAD at the IRS 2025 average, divide-by                                        | CAD 1.3980                      |
| Sch. M U.S. Tax Owner box | a U.S. tax owner                                                              | checked                         |
| Sch. M line 3 (c)         | 167,760 / 1.398                                                               | 120,000                         |
| Sch. M line 4 (c)         | 4,200 / 1.398 = 3,004.29                                                      | 3,004                           |
| Sch. M line 5 (c)         | 55,920 / 1.398                                                                | 40,000                          |
| Sch. M line 7 (c)         | 2,796 / 1.398                                                                 | 2,000                           |
| Sch. M line 8 (c)         | 1,398 / 1.398                                                                 | 1,000                           |
| Sch. M line 9 (c)         | 2,500 / 1.398 = 1,788.27                                                      | 1,788                           |
| Sch. M line 10 (c)        | lines 1 to 9                                                                  | 167,792                         |
| Sch. M line 12 (c)        | 3,355 / 1.398 = 2,399.86                                                      | 2,400                           |
| Sch. M line 14 (c)        | 27,960 / 1.398                                                                | 20,000                          |
| Sch. M line 15 (c)        | 6,990 / 1.398                                                                 | 5,000                           |
| Sch. M line 16 (c)        | 16,776 / 1.398                                                                | 12,000                          |
| Sch. M line 17 (c)        | 1,398 / 1.398                                                                 | 1,000                           |
| Sch. M line 18 (c)        | 699 / 1.398                                                                   | 500                             |
| Sch. M line 19 (c)        | lines 11 to 18                                                                | 40,900                          |
| Sch. M line 20 (c)        | 41,940 / 1.398                                                                | 30,000                          |
| Sch. M line 21 (c)        | 69,900 / 1.398                                                                | 50,000                          |
| Sch. M column (b)         | the filer is the tax owner                                                    | blank                           |
| 8858 Sch. C line 10       | 55,920 + 447,360 + 2,796 + 8,098; in dollars 40,000 + 320,000 + 2,000 + 5,793 | 514,174; 367,793                |
| 8858 Sch. C line 14       | 514,174 − 252,898 − 41,940; in dollars 367,793 − 180,900 − 30,000             | 219,336; 156,893                |
| 8858 Sch. H line 7        | (219,336 + 41,940) / 1.398 = 186,892.70                                       | 186,893                         |
| Schedule C line 28        | the expenses                                                                  | 180,900                         |
| Schedule C line 31        | 367,793 − 180,900                                                             | 186,893                         |
| Schedule SE line 12       | 172,596 × 12.4% + 172,596 × 2.9% = 21,402 + 5,005                             | 26,407                          |
| Form 8995 line 15         | smaller of 20% × 173,689 and 20% × 157,939                                    | 31,588                          |
| 1040 line 15              | 173,689 − 15,750 − 31,588                                                     | 126,351                         |
| 1040 line 16              | single rate schedule: 17,651 + (126,351 − 103,350) × 24% = 23,171.24          | 23,171                          |
| 1040 line 24              | 23,171 + 26,407                                                               | 49,578                          |
| 1040 line 37              | 49,578 − 40,000                                                               | 9,578                           |
