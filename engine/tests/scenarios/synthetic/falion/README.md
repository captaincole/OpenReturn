# falion — a made-up filer whose company agreed to a boycott clause (synthetic)

Falion Teskar is single and lives in Houston, Texas. Every name, number, country item and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She sells oilfield equipment. Her employer sent her to Hamburg for three months, and Germany taxed those wages: general category income, so Form 1116 files. She controls a foreign corporation, Gulfstar Drilling Parts WLL, that sells in Qatar and Kuwait. Gulfstar got two boycott requests in Qatar and agreed to one. Gulfstar had no income in 2025, and she owns no IC-DISC stock. She takes the standard deduction. The return is federal only: Texas has no income tax.

Her agreement costs her part of the foreign tax credit. She uses the international boycott factor: Schedule A (Form 5713) figures it from Gulfstar's purchases, sales and payroll, 0.2125. Her Form 5471 income shares for Schedule C line 3a are stated, and both are $0. Schedule C (Form 5713) fills lines 1a, 2a and 3a; line 4a is blank. The engine cannot put an IC-DISC's boycott income on Form 1040 line 3b or a CFC's subpart F boycott income on Schedule 1 line 8n (Schedule C (Form 5713) lines 3 and 4 make those lines a gap), so the story has neither: Gulfstar had no income and she owns no IC-DISC stock (changed 2026-12-09; before, Gulfstar had $31,800.40 of income and she had a $3,640.50 IC-DISC share). Line 2a(3) goes to Form 1116 line 34, so the credit on Schedule 3 line 1 is $5,040, not $6,400. `marillin` covers the other method (Form 1116 line 12). The unit tests are in `tests/unit/federal/5713-schedule-c/`.

Forms that file: Form 1040, Schedule 3, Form 1116, Form 5713, Schedules A and C (Form 5713).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Bayou Crest Drilling Supply | box 1 $172,000, box 2 $31,800 |
| German tax (stated) | wages $40,000, tax $6,400, general category |
| Boycott report (stated) | one CFC, CFC earnings share $0, 2 operations, 1 request item (2 requests, 1 agreement); no IC-DISC stock |
| Method (stated) | the international boycott factor |
| Factor amounts (stated) | Qatar: purchases $2,000, sales $12,000, payroll $1,250; Kuwait: sales $6,000; abroad: purchases $10,000, sales $80,000, payroll $10,000 |
| Tax effect (stated) | CFC income $0, already included $0 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1040 line 15 | 172,000 − 15,750 | 156,250 |
| 1040 line 16 | single schedule: 1,192.50 + 4,386 + 12,072.50 + 24% of 52,900 | 30,347 |
| 1116 line 3g, 7 | 15,750 × 0.2326 (40,000 / 172,000); 40,000 − 3,663 | 3,663; 36,337 |
| 1116 line 14 | line 11, no line 12 | 6,400 |
| 1116 line 19, 21 | 36,337 / 156,250 = 0.2326; 30,347 × 0.2326 | 0.2326; 7,059 |
| 1116 line 24, 28, 32, 33 | smaller of 6,400 and 7,059 | 6,400 |
| Schedule A rows a, b; Total | Qatar 2,000, 12,000, 1,250; Kuwait 0, 6,000, 0 | 2,000; 18,000; 1,250 |
| Schedule A line 1 | 2,000 + 18,000 + 1,250 | 21,250 |
| Schedule A lines 2a to 2d | 10,000 + 80,000 + 10,000 | 100,000 |
| Schedule A line 3 | 21,250 / 100,000 | 0.2125 |
| Schedule C line 1a | the factor method | checked |
| Schedule C line 2a(1) | Form 1116 line 33 (decision 5713-schedule-c-1) | 6,400 |
| Schedule C line 2a(2) | Schedule A line 3 | 0.2125 |
| Schedule C line 2a(3); 1116 line 34 | 6,400 × 0.2125 | 1,360 |
| Schedule C line 2a(4); 1116 line 35 | 6,400 − 1,360 | 5,040 |
| Schedule C line 3a(1), 3a(2), 3a(3) | the stated shares; the difference | 0; 0; 0 |
| Schedule C line 3a(5) | 0 × 0.2125 | 0 |
| Schedule C lines 4a(1) to 4a(3) | no IC-DISC stock (Form 5713 line 7c No) | blank |
| Schedule C lines 2b, 3b, 4b, 5, 6 | the other method; not an FSC; no Form 8873 | blank |
| Schedule 3 lines 1, 8; 1040 lines 20, 21 | Form 1116 line 35 | 5,040 |
| 1040 line 22, 24 | 30,347 − 5,040 | 25,307 |
| 1040 line 34, 35a | 31,800 − 25,307 | 6,493 |
| 5713 line 6a | Form 1116 line 32, before the reduction | 6,400 |
| 5713 lines 6b, 6c | the stated CFC earnings share; no IC-DISC stock | 0; blank |
