# vayelle — a dependent who must file (Form 8962 line 2b), synthetic

Vayelle and Corran Ostermeck file jointly and live in Yakima, Washington. The family is made up. There is no outside source and no answer key: the expected values were worked out by hand from the forms and their instructions before the engine ran, and the engine's output matched them (`verification: "unverified"`). The return is federal only: Washington has no income tax.

They have a Marketplace plan with advance payments for themselves and their daughter Isbet, 20, a full-time student. Their son Orrin, 9, has the state's coverage for children. The Marketplace set the advance payments on the parents' wages alone. Isbet's paid placement brought her wages to $17,240, over the $15,750 at which a dependent must file (`irs-pub-501-2025::sec::residents-of-puerto-rico::b04`). So her income counts on Form 8962 line 2b, and the family repays part of the advance payments.

Without her income, line 5 is 217, the credit is $13,658 and nothing is repaid.

## Inputs

| Input | Amounts |
| --- | --- |
| Form 1095-A (`docs/01-1095-a-cascadia-commons.pdf`, made by `generate-docs.ts`) | each month: premium $1,145, second lowest cost silver plan $1,290, advance payment $1,138 |
| W-2, Vayelle (no PDF) | box 1 $41,200; box 2 $1,900 |
| W-2, Corran (no PDF) | box 1 $26,800; box 2 $1,300 |
| Answers | no policy shared with another family; the dependents who must file have $17,240 of modified AGI (Isbet's own Form 1040, line 11a) |

## Hand check

Block ids are in `irs-8962-inst-2025::sec::` unless the row says more.

| Line | Rule | Value |
| --- | --- | --- |
| 8962 line 1 | the couple and two dependents (part-i-annual-and-monthly::b02) | 4 |
| 8962 line 2a | Form 1040 line 11a (worksheet-1-1-taxpayer-s-modified-agi-line-2a::b01) | 68,000 |
| 8962 line 2b | the dependent who must file (line-2b::b01) | 17,240 |
| 8962 line 3 | 68,000 + 17,240 (line-3::b01) | 85,240 |
| 8962 line 4 | Table 1-1, family of 4 | 31,200 |
| 8962 line 5 | 85,240 ÷ 31,200 = 2.732, no rounding | 273 |
| 8962 line 7 | Table 2 at 273 (enter-on::b02) | 0.0492 |
| 8962 line 8a | 85,240 × 0.0492 = 4,193.81 | 4,194 |
| 8962 line 8b | 4,194 ÷ 12 = 349.50 | 350 |
| 8962 line 11 (a), (b), (f) | Form 1095-A line 33 (line-11::b01) | 13,740; 15,480; 13,656 |
| 8962 line 11 (d), (e) | 15,480 − 4,194; the smaller of (a) and (d) | 11,286; 11,286 |
| 8962 line 27 | 13,656 − 11,286 | 2,370 |
| 8962 line 28 | Table 5, 200 to 299, not single (table-5-repayment-limitation::b01) | 1,950 |
| 8962 line 29, Schedule 2 lines 1a, 1z, 3 | the smaller of lines 27 and 28 | 1,950 |
| 1040 line 15 | 68,000 − 31,500 | 36,500 |
| 1040 line 16 | the tax table, 36,500 to 36,550, joint (`irs-1040-inst-2025::sec::assemble-your::b31`) | 3,906 |
| 1040 line 18 | 3,906 + 1,950 | 5,856 |
| Schedule 8812 line 8 | Orrin 2,200, Isbet 500 | 2,700 |
| 1040 line 24 | 5,856 − 2,700 | 3,156 |
| 1040 lines 25a, 34 | 1,900 + 1,300; 3,200 − 3,156 | 3,200; 44 |
