# conail — Form 8992, the GILTI inclusion (synthetic)

Conail and Ilyena Dunmoor are married and file jointly. They live in Seattle, Washington, which has no income tax, so the return is federal only. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand, then locked (`verification: "unverified"`).

Conail has a W-2. Ilyena owns stock in three controlled foreign corporations (CFCs). She is their U.S. shareholder. Each CFC is one stated answer, `cfc_tested_item.<slug>`, with its Schedule I-1 (Form 5471) amounts in U.S. dollars and her share of each. There is no Form 8992 decision: the CFC facts file Form 8992 and its Schedule A.

Forms that file: Form 1040, Schedule 1, Form 8992, Schedule A (Form 8992).

## What it covers

- Every line of Form 8992 above 0: two tested income CFCs, one tested loss CFC, QBAI, and tested interest expense above tested interest income.
- The spouse as the U.S. shareholder: her name and her SSN in item B.
- Form 8992, Part II, line 5 on Schedule 1 line 8o and Form 1040 line 8, once.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8992 Part I line 1 | Schedule A total (e): 540,000 + 250,000.40 | 790,000 |
| 8992 Part I line 2 | total (f) | 60,000 |
| 8992 Part I line 3, Part II line 1 | 790,000 − 60,000 | 730,000 |
| 8992 Part II line 2 | 10% of total (g) 1,500,000 | 150,000 |
| 8992 Part II line 3a | total (j): 30,000 + 4,000 | 34,000 |
| 8992 Part II line 3b | total (i): 5,000 + 2,500 | 7,500 |
| 8992 Part II line 3c | 34,000 − 7,500 | 26,500 |
| 8992 Part II line 4 | 150,000 − 26,500 | 123,500 |
| 8992 Part II line 5 | 730,000 − 123,500 | 606,500 |
| Schedule A (k), (l) | 540,000 / 790,000 → 0.6835 × 606,500 = 414,542.75; 0.3165 × 606,500 = 191,957.25 | 414,543; 191,957; total 606,500 |
| Schedule 1 lines 8o, 9, 10 | Form 8992 line 5 | 606,500 |
| 1040 line 1a | W-2 box 1 | 190,000 |
| 1040 lines 8, 9, 11a | 190,000 + 606,500 | 606,500; 796,500 |
| 1040 line 15 | 796,500 − 31,500 | 765,000 |
| 1040 line 16 | 202,154.50 + 37% × (765,000 − 751,600) | 207,113 |
| 1040 line 37 | 207,113 − 42,000 | 165,113 |
