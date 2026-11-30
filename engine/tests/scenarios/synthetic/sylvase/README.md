# sylvase — a made-up filer who figures the international boycott factor (synthetic)

Sylvase Ardenhall is single and lives in Austin, Texas. Every name, number and amount here is made up, and so is each country item. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She is a regional export manager with one W-2. A mutual fund paid her $6,240 of dividends with $187.45 of foreign tax, so the election applies and the credit goes on Schedule 3 line 1 with no Form 1116. She takes the standard deduction. The return is federal only: Texas has no income tax.

She and a partnership she is a partner in (Caprock Gulf Freight Partners LP) have 17 operations in or related to boycotting countries. She agreed to take part in two boycotts: the boycott of Israel (a Saudi Arabia request) and a boycott of Armenia (an Azerbaijan request). She uses the international boycott factor, not Schedule B. Her answers are three stated facts: the boycott report (`international_boycott.report`), the method (`international_boycott.loss_method`) and the factor amounts (`international_boycott.factor_amounts`). No IRS document holds them.

The scenario covers every line of Schedule A (Form 5713), on two copies:

- Copy 1, the boycott of Israel: all fifteen rows (a to o) and one rebutted operation, which has no row.
- Copy 2, the boycott of Armenia: one row. Unit tests check it; the golden PDF holds copy 1 only.

Her agreements reduce the $187 credit by the factor. Schedule C (Form 5713) applies it: with two boycotts, it adds the factors of both schedules, 0.2339 + 0.0132 = 0.2471 (decision 5713-schedule-c-2). The reduction is $46, so the credit on Schedule 3 line 1 is $141.

Her dividends are over $1,500, so Schedule B files; she has no foreign account and no foreign trust (Part III). Her wages and her income put her over the $200,000 thresholds of the Additional Medicare Tax and the net investment income tax, so Forms 8959 and 8960 and Schedule 2 file.

The scenario tests Schedule A, not the income of her operations. A person whose own operations have sales abroad would also report their profit (Schedule C (Form 1040), Schedule SE), and a partner reports the partnership's items from a Schedule K-1 (Schedule E). This return leaves them out, as the laras scenario leaves out Forms 5471 and 8865.

Forms that file: Form 1040, Schedule B, Schedule 2, Schedule 3, Form 8959, Form 8960, Form 5713, Schedules A and C (Form 5713).

## Inputs

| Input                                  | Amounts                                                                       |
| -------------------------------------- | ----------------------------------------------------------------------------- |
| W-2, Pecan Ridge Industrial Exports    | box 1 $212,000, box 2 $41,800                                                 |
| 1099-DIV, Bluebonnet World Equity Fund | box 1a $6,240, box 1b $5,100, box 7 $187.45                                   |
| Boycott report (stated)                | 1 partnership, 17 operations, 2 request items with an agreement each; e-filed |
| Factor amounts (stated)                | 2 schedules; line 2a $412,600, 2b $2,145,380.25, 2c $386,200                  |

## Hand check

| Line                                      | Rule                                                                                                  | Value                       |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------- |
| 1040 line 9, 11a                          | 212,000 + 6,240                                                                                       | 218,240                     |
| 1040 line 15                              | 218,240 − 15,750                                                                                      | 202,490                     |
| Schedule B lines 5, 6                     | one fund                                                                                              | 6,240                       |
| Form 8959 lines 6, 7, 18                  | 212,000 − 200,000 = 12,000; × 0.9%                                                                    | 12,000; 108; 108            |
| Form 8960 lines 8, 15, 16, 17             | dividends 6,240; MAGI 218,240 − 200,000 = 18,240; the smaller; × 3.8% = 237.12                        | 6,240; 18,240; 6,240; 237   |
| Schedule 2 lines 11, 12, 21; 1040 line 23 | 108 + 237                                                                                             | 108; 237; 345               |
| Schedule 3 lines 1, 8; 1040 lines 20, 21  | the election's 187, less Schedule C line 2a(3)                                                        | 141                         |
| 1040 lines 22, 24                         | 40,993 − 141; + 345                                                                                   | 40,852; 41,197              |
| 1040 lines 34, 35a                        | 41,800 − 41,197                                                                                       | 603                         |
| Sch A header, copy 1                      | Israel box                                                                                            | checked                     |
| Sch A rows a to o                         | one operation per row, rounded to the dollar (8,240.75 → 8,241; 72,480.60 → 72,481; 7,820.50 → 7,821) | as stated                   |
| Sch A rebutted operation                  | no row and not in line 1 (`line-1::b01`)                                                              | —                           |
| Sch A Total, column (2)                   | 12,500 + 8,241 + 15,600 + 4,875 + 3,210 + 1,980 + 2,400 + 1,150                                       | 49,956                      |
| Sch A Total, column (3)                   | the fifteen sales                                                                                     | 562,756                     |
| Sch A Total, column (4)                   | the fifteen payrolls                                                                                  | 75,961                      |
| Sch A line 1                              | 49,956 + 562,756 + 75,961                                                                             | 688,673                     |
| Sch A lines 2a, 2b, 2c                    | stated, rounded                                                                                       | 412,600; 2,145,380; 386,200 |
| Sch A line 2d                             | 2a + 2b + 2c                                                                                          | 2,944,180                   |
| Sch A line 3                              | 688,673 / 2,944,180 = 0.23390995…, to four places                                                     | 0.2339                      |
| Sch A copy 2                              | Azerbaijan 6,300 + 28,940 + 3,750 = 38,990; / 2,944,180                                               | 0.0132                      |
| Sch C line 1a                             | the factor method                                                                                     | checked                     |
| Sch C line 2a(1)                          | the election's credit, before the reduction                                                           | 187                         |
| Sch C line 2a(2)                          | both Schedules A added: 0.2339 + 0.0132                                                               | 0.2471                      |
| Sch C lines 2a(3), 2a(4)                  | 187 × 0.2471 = 46.21; 187 − 46                                                                        | 46; 141                     |
