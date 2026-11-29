# sammael — a 40% owner of an Irish software company in two cost sharing arrangements (synthetic)

Sammael Corveth is single and lives in Bellevue, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

He leads engineering at Halvard Vision Systems Inc., a U.S. company (one W-2). He also owns 40% of Brennock Vision Labs Limited, an Irish company; two other U.S. founders own 30% each. It is a controlled foreign corporation that he does not control: Category 5a. So Form 5471 has page 1, Schedule B Part II, Schedule G and Schedule I. Brennock is still developing its software and has a loss, so Schedule I states no income. He takes the standard deduction. The return is federal only: Washington has no income tax.

Brennock shares the cost of developing software with Halvard under two cost sharing arrangements, so Schedule G question 7 is "Yes" and Schedule G-1 prints twice:

1. The Lumen platform. Brennock's share of the benefits changed on July 1, from 35% to 40%. Halvard contributed its existing code (a platform contribution) worth $2,750,000, priced with the income method and an unspecified method.
2. The calibration firmware, in effect since 2006. Brennock joined it on April 1, 2025, at a 20% share.

Forms that file: Form 1040, Form 5471, Schedule G-1 (two copies). The golden values check copy 1; the unit tests check copy 2.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Halvard Vision Systems Inc. | box 1 $195,000, box 2 $37,000 |
| Brennock: category, stock | 5a; 40% of 1,000,000 ordinary shares |
| Brennock: Schedule G | every answer No, except question 7 Yes |
| CSA 1: shares and IDCs | 35% on $1,240,000.40, then 40% on $1,385,500.25 |
| CSA 1: platform contributions | present value $2,750,000; income and unspecified methods |
| CSA 1: stock-based compensation | line 6b $186,400; line 6c No |
| CSA 2: share and IDCs | 20% on $612,000 |
| CSA 2: stock-based compensation | line 6b $48,250; line 6c Yes |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| G-1 header | the Form 5471 fact: name, EIN, reference ID | Brennock Vision Labs Limited, 98-0175471, BRENNOCK2017 |
| G-1 (1) lines 2, 3 | stated | No, No |
| G-1 (1) line 4 | the share at the end of the year | 40 |
| G-1 (1) line 5b | 2,750,000 × 40% (decision 5471-schedule-g-1-1) | 1,100,000 |
| G-1 (1) line 5c | stated methods | Income; Unspecified |
| G-1 (1) line 6a | an individual claims none | 0 |
| G-1 (1) line 7a | 1,240,000.40 + 1,385,500.25 = 2,625,500.65 | 2,625,501 |
| G-1 (1) line 7b | 434,000.14 + 554,200.10 = 988,200.24 | 988,200 |
| G-1 (2) lines 2, 3 | stated | Yes, Yes |
| G-1 (2) line 4 | one share all year | 20 |
| G-1 (2) lines 5b, 5c | line 5a No | blank |
| G-1 (2) lines 7a, 7b | 612,000; 612,000 × 20% | 612,000; 122,400 |
| 1040 lines 1a, 1z, 9, 11a | W-2 box 1 | 195,000 |
| 1040 lines 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 195,000 − 15,750 | 179,250 |
| 1040 line 16 | 1,192.50 + 4,386 + 12,072.50 + (179,250 − 103,350) × 24% = 35,867 | 35,867 |
| 1040 lines 22, 24 | no credits, no other taxes | 35,867 |
| 1040 lines 25a, 33 | W-2 box 2 | 37,000 |
| 1040 lines 34, 35a | 37,000 − 35,867 | 1,133 |

The rendered Schedule G-1 was read page by page: every value sits in its box.
