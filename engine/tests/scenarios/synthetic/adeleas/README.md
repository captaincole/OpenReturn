# adeleas — a joint return with a nonresident alien spouse and a nonqualified annuity (synthetic)

Adeleas Mardell is a U.S. citizen in Seattle, Washington. Her husband Henrik, a citizen of Norway, moved to Seattle in October 2025 and was a nonresident alien all year. They elect under section 6013(g) to file jointly, and they also apply that election for the net investment income tax. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Adeleas works for a mapping company. She has bank interest, fund dividends with a capital gain distribution, a deferred annuity from an insurance company that started to pay in 2025 (Form 1099-R, box 7 codes 7 and D), and a K-1 from a family trust with interest and a box 14 code H adjustment. Henrik had no income. The return is federal only: Washington has no income tax on these items.

Forms that file: Form 1040, Schedules B, 1-A and 2, Forms 8959 and 8960. Schedule 1-A files because Adeleas is 65; its senior deduction phases out to $0 at this MAGI.

It covers these Form 8960 rules: both names in the header, the section 6013(g) box, line 3 (code D), line 7 and line 13 (code H). The other new rules (the 6013(h) box, the election not applied, lines 5c and 9c, the stated part of line 7, a negative code H, the CFC lines) are unit tests in `tests/unit/federal/8960/`.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Pike Street Cartography Inc. | box 1 $262,000, box 2 $52,000, box 5 $262,000, box 6 $4,357 |
| 1099-INT, Elliott Bay Savings Bank | box 1 $12,000 |
| 1099-DIV, Rainier Index Funds | box 1a $18,000, box 1b $15,000, box 2a $6,000 |
| 1099-R, Puget Mutual Life Insurance Company | box 1 $24,000, box 2a $9,000, box 5 $15,000, box 7 "7D" |
| K-1 (Form 1041), Olver Family Trust | box 1 $2,000; box 14 code H $1,500 |
| Stated | section 6013(g) election; applied for the NIIT |

No input documents have PDFs.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1040 lines 2b, 3b, 5b, 7a | 12,000 + 2,000; 18,000; box 2a; box 2a of the 1099-DIV | 14,000; 18,000; 9,000; 6,000 |
| 1040 line 11 | 262,000 + 14,000 + 18,000 + 9,000 + 6,000 | 309,000 |
| 8960 header | both names; 6013(g) box (election-to-file-jointly-with-nonresident::b01) | checked |
| 1040 header | the box for treating a nonresident spouse as a resident, and the spouse's name (irs-1040-inst-2025::sec::married-filing-jointly::b03) | checked; Henrik Mardell |
| 8960 lines 1, 2 | 1040 lines 2b, 3b | 14,000; 18,000 |
| 8960 line 3 | 1099-R code D, box 2a (line-7-other-modifications-to-investment-income-later::b02) | 9,000 |
| 8960 lines 5a, 5d | 1040 line 7a | 6,000 |
| 8960 line 7 | K-1 box 14 code H (line-7-other-modifications-to-investment-income::b04) | 1,500 |
| 8960 line 8 | 14,000 + 18,000 + 9,000 + 6,000 + 1,500 | 48,500 |
| 8960 line 12 | line 8 − line 11 (0) | 48,500 |
| 8960 line 13 | AGI + the positive code H (same block) | 310,500 |
| 8960 lines 14, 15 | joint threshold with the election applied; 310,500 − 250,000 | 250,000; 60,500 |
| 8960 lines 16, 17 | smaller of 48,500 and 60,500; × 3.8% | 48,500; 1,843 |
| Schedule 2 line 12 | Form 8960 line 17 | 1,843 |
| 8959 lines 6, 7 | 262,000 − 250,000; × 0.9% | 12,000; 108 |
| 8959 line 22 | 4,357 − 262,000 × 1.45% (3,799) | 558 |
| Schedule 2 line 21; 1040 line 23 | 108 + 1,843 | 1,951 |
| 1040 line 15 | 309,000 − 33,100 (31,500 + 1,600, Adeleas is 65) | 275,900 |
| 1040 line 16 | 254,900 ordinary (46,870) + 21,000 at 15% (3,150) | 50,020 |
| 1040 lines 24, 25d, 34 | 50,020 + 1,951; 52,000 + 558; 52,558 − 51,971 | 51,971; 52,558; 587 |
