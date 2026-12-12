# bryne — a controlled foreign partnership on Form 8865 (synthetic)

Bryne Castellane is single and lives in Las Vegas, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`).

His own return is simple: one W-2 and the standard deduction. It is federal only: Nevada has no income tax.

**The partnership.** Bryne owns 60% of Montebrisa Vineyards S.a.s., a made-up Italian winery that keeps its books in euros. His brother, a nonresident alien, owns 20%, which counts as Bryne's by family attribution, so Bryne controls it with 80%. In 2025 he contributed a building worth $150,000 under the gain deferral method of section 721(c), and he bought 15% from a partner who left. That makes him a Category 1, 3 and 4 filer. As the U.S. transferor he also files Schedule G (`scheduleG.ts`): the building is line 2, and line 1 is vineyard land he contributed in 2023, the property his "method applied this year" answer stands for. No event happened to either, so he files no Schedule H. The building, contributed on March 3, 2025, is his Schedule O row: section 721(c) property under the gain deferral method, used in his business in Italy, with no overall foreign loss, so column (g) is 0. His capital went from 40% to 45%, and the purchase brought it to 60%.

His Form 8865 prints the partnership's answers and its statements (Schedules B, K, L, M, M-1, M-2 and N), translated from euros at the IRS 2025 yearly average, 0.886 euro for one dollar (decision 8865-1). Nothing on Form 8865 reaches his own forms. His share of the partnership's income reaches Form 1040 only through a Schedule K-1 fact. As a Category 1 filer with a direct interest he completes his own Schedule K-1 (Form 8865) (`irs-8865-inst-2025::sec::schedule-k-1::b01`), and Form 8865 waits until the partnership fact names it (`k1Key`). Montebrisa files Form 1065, so he may attach its Form 1065 K-1s instead of completing Schedules K-1 (Form 8865) (`relief-for-category-1-and-2-filers-when-the::b02`): his K-1 is recorded as a Form 1065 K-1 with `foreignPartnership: true`, no Schedule K-1 (Form 8865) prints, and it has **no amounts**, on purpose: the facts do not state his share. The partnership makes special allocations (item H7 "Yes"), which the facts do not describe, and his direct interest changed twice in 2025 (40% to 45% on March 3, 60% on September 12). So the scenario invents no share. Schedule E Part II prints the partnership's row with the foreign-partnership box and $0, and his Form 1040 leaves out his share of the $343,264 of ordinary business income and the other Schedule K lines: it tests Form 8865 and is not a complete return. The published examples that check the categories are unit tests (`tests/unit/federal/8865/`). Montebrisa has items of international tax relevance, so Schedule K line 16 is checked, and under the same relief he attaches the partnership's Schedules K-2 and K-3 (Form 1065) (`relief-for-category-1-and-2-filers-when-the::b01`): a required attachment, which the fact `attachment.8865.form-1065-schedules-k2-k3.montebrisa` names.

The purchase of 15% is his section 6046A event, so he also files Schedule P (Form 8865). Its one Part I row is the purchase: 255,000 euros at the day's rate (decision 8865-schedule-p-1), his direct interest from 45% to 60%. The contribution of the building is reported under Category 3, not on Schedule P (`exceptions-to-filing::b06`).

Forms that file: Form 1040, Schedule 1, Schedule E, Form 8865, Schedule G (Form 8865), Schedule O (Form 8865), Schedule P (Form 8865).

## Inputs

| Input                          | Amounts                                                                                                                                       |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| W-2, Castellane Imports Inc.   | box 1 $185,000, box 2 $32,400                                                                                                                 |
| His interest                   | 60% direct, 80% with his brother's; contribution of $150,000; a purchase of 15% for 255,000 euros on 09/12/2025                               |
| Line C, in euros               | nonrecourse 84,000; qualified nonrecourse 351,000; other 178,200                                                                              |
| Item H5, in euros              | 3,500 of disallowed interest                                                                                                                  |
| Schedule B, in euros           | gross receipts 1,240,000; returns 18,500; cost of goods sold 512,300; lines 4 to 7: 34,000, 26,400, 7,250, 3,180; deductions on lines 9 to 20 |
| Schedules K, L, M, M-1, M-2, N | in euros, in `statements.ts`                                                                                                                  |

## Hand check

Each euro amount is divided by 0.886 and rounded to the dollar on its line; totals add the rounded lines.

| Line               | Rule                                                    | Value                        |
| ------------------ | ------------------------------------------------------- | ---------------------------- |
| A                  | 80% > 50%; contribution $150,000 > $100,000; a purchase | boxes 1, 3 and 4             |
| G8a, G8b           | functional currency; the IRS average, four places       | Euro (EUR); 0.8860           |
| C                  | 84,000, 351,000, 178,200 ÷ 0.886                        | 94,808; 396,163; 201,129     |
| H5                 | 3,500 ÷ 0.886                                           | Yes; 3,950                   |
| H8a, H10a, 11, 12a | Category 1; an individual; receipts over $250,000       | 0; No; No; No                |
| Schedule A-3       | 42,000 and −8,000 ÷ 0.886                               | 47,404; −9,029               |
| B 1a, 1b, 1c       | 1,399,549 − 20,880                                      | 1,399,549; 20,880; 1,378,669 |
| B 3                | 1,378,669 − 578,217                                     | 800,452                      |
| B 8                | 800,452 + 38,375 + 29,797 + 8,183 + 3,589               | 880,396                      |
| B 16c              | 54,853 − 6,885                                          | 47,968                       |
| B 21               | lines 9 to 15, 16c, 17 to 20                            | 537,132                      |
| B 22, K 1          | 880,396 − 537,132                                       | 343,264                      |
| K 3c, 4c           | 9,255 − 3,273; 67,720 + 5,643                           | 5,982; 73,363                |
| L 14 (b), (d)      | the net assets added                                    | 3,236,569; 3,518,250         |
| L 22 (b), (d)      | lines 15 to 21 added                                    | 3,236,569; 3,518,251         |
| M-1 4, 5           | 3,612 + 3,160 + 1,242; 334,278 + 248 + 73,363 + 8,014   | 8,014; 415,903               |
| M-1 8, 9           | 2,506 + 9,593; 415,903 − 12,099                         | 12,099; 403,804              |
| M-2 5              | 2,032,054 + 22,573 + 150,000 + 334,278 + 3,837          | 2,542,742                    |
| M-2 8, 9           | 169,300 + 4,628 + 4,063; 2,542,742 − 177,991            | 177,991; 2,364,751           |
| N 9 (b)            | 349,887 + 8,465                                         | 358,352                      |
| N 19 (a), (c)      | 67,720 + 101,580 + 1,806; 27,088 + 21,106               | 171,106; 48,194              |
| Schedule G line 2  | 150,000 − 90,000; (b) 60,000 − (2,500 − 1,500)          | 60,000; 59,000               |
| Schedule P, Part I | 255,000 euros × 1.1714 (H.10, 09/12/2025); 45% to 60%   | 298,707                      |
| Schedule E 32, 41  | the K-1 has no amounts                                  | 0; 0                         |
| 1040 line 8        | Schedule 1 line 10, from Schedule E line 41             | 0                            |
| 1040 line 11a      | W-2 box 1                                               | 185,000                      |
| 1040 line 15       | 185,000 − 15,750                                        | 169,250                      |
| 1040 line 16       | the 2025 rate schedule, single                          | 33,467                       |
| 1040 line 37       | 33,467 − 32,400                                         | 1,067                        |

Line 22 of Schedule L is one dollar more than line 14, and Schedule M-2 line 9 one dollar less than Schedule L line 21: each line rounds on its own (`QUESTIONS.md`, doubt 11).
