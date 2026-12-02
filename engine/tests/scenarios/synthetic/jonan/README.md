# jonan — Form 8949 in every box, with adjustments (synthetic)

Jonan Velbrook is single and lives in Austin, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against Form 8949, Schedule D and their instructions, then locked (`verification: "unverified"`). The return is federal only: Texas has no income tax.

Jonan has a W-2 and 24 sales. A broker's Form 1099-B, an exchange's Form 1099-DA and his own records report them. There is a sale in each of the twelve boxes, A to L. Box A holds twelve sales, so it takes two pages. Eight sales print a column (f) code:

- a wash sale (W) and an unreflected commission with cents (E) in box A;
- a corrected term with -0- (T) in boxes B and K;
- a transaction cost (E) in box H;
- a wash sale and a fee on one row, stated "WE", printed "EW", net $260, in box D;
- a sale received as nominee (N) in box E;
- a postponed gain under a rollover (R) in box F.

The box C and box L sales have no statement, so column (d) takes their net proceeds (`irs-8949-inst-2025::sec::part-ii::b17`): code E is only for a sale on a Form 1099-B, 1099-DA or 1099-S (`part-ii::b33`). The box C sale is stated net ($5,000 less a $150 transfer fee). The box L sale is stated with code E and $50, and the engine prints it net with columns (f) and (g) blank.

Forms that file: Form 1040, Schedule D, Form 8949 (seven copies).

No input documents: the facts are the sales as the forms and his records print them, each with its Form 8949 box decision.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8949 copy 1, Part I box A rows 1–10 | 1,000 − 900 | 100 each |
| 8949 copy 1, Part I row 11 | 4,200 − 5,000 + 800 (W) | 0 |
| 8949 copy 1, Part I line 2 | (d) 14,200; (e) 14,000; (g) 800; (h) 14,200 − 14,000 + 800 | 1,000 |
| 8949 copy 2, Part I box A row 1 | 2,500.40 − 2,000.15 − 35.20, each column rounded | 2,500; 2,000; E −35; 465 |
| 8949 box B row | 3,000 − 2,600 + 0 (T) | 400 |
| 8949 box C row | net proceeds (5,000 − 150) − 4,000 | 4,850; 850 |
| 8949 box G, H, I rows | 2,100 − 1,600; 6,400 − 5,200 − 12 (E); 1,500 − 1,800 | 500; 1,188; −300 |
| 8949 copy 1, Part II box D | 8,000 − 5,000; 3,700 − 4,000 + 260 (EW) | 3,000; −40; line 2: 11,700, 9,000, 260, 2,960 |
| 8949 box E row | 6,000 − 4,000 − 2,000 (N) | 0 |
| 8949 box F row | 20,000 − 8,000 − 5,000 (R) | 7,000 |
| 8949 box J, K, L rows | 1,200 − 2,000; 1,900 − 1,000 + 0 (T); net proceeds (9,500 − 50) − 4,000, no code | −800; 900; 9,450, 5,450 |
| Sch D line 1b (A + G) | (d) 16,700.40 + 2,100; (e) 16,000.15 + 1,600; (g) 800 − 35.20 | 18,800; 17,600; 765; 1,965 |
| Sch D line 2 (B + H) | (d) 9,400; (e) 7,800; (g) 0 − 12 | −12; 1,588 |
| Sch D line 3 (C + I) | (d) 4,850 + 1,500; (e) 5,800; (g) blank | 6,350; 550 |
| Sch D line 7 | 1,965 + 1,588 + 550 | 4,103 |
| Sch D line 8b (D + J) | (d) 12,900; (e) 11,000; (g) 260 | 2,160 |
| Sch D line 9 (E + K) | (d) 7,900; (e) 5,000; (g) −2,000 | 900 |
| Sch D line 10 (F + L) | (d) 20,000 + 9,450; (e) 12,000; (g) −5,000 | 29,450; −5,000; 12,450 |
| Sch D lines 15, 16 | 2,160 + 900 + 12,450; 4,103 + 15,510 | 15,510; 19,613 |
| 1040 lines 1a, 7a, 9, 11a | 88,000 + 19,613 | 88,000; 19,613; 107,613 |
| 1040 lines 12e, 15 | 2025 single standard deduction | 15,750; 91,863 |
| 1040 line 16 | Qualified Dividends and Capital Gain Tax Worksheet: ordinary 76,353 by the tax table (11,717) plus 15,510 at 15% (2,326.50) | 14,044 |
| 1040 lines 25a, 37 | 14,044 − 11,500 | 11,500; 2,544 |

The golden PDF of Form 8949 is copy 1 only; the unit tests in `tests/unit/federal/8949/` read the copy plan of the other copies.
