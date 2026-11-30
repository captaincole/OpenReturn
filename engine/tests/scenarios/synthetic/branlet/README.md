# branlet — GILTI on a California return (synthetic)

Branlet Ashcombe is single and lives in Sacramento all year: a full-year California resident. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand, then locked (`verification: "unverified"`).

Branlet has a W-2 and owns all the stock of one controlled foreign corporation (CFC), stated as `cfc_tested_item.tallowmere`. Form 8992 figures the GILTI inclusion, which goes to Schedule 1 line 8o. California does not conform: Schedule CA (540) line 8o copies it in column A and takes it out in column B (`ca-540-sched-ca-inst-2025::sec::line-8-other-income::b03`).

This scenario is the California half of the Form 8992 change. `conail` is federal only, in a state with no income tax, so it cannot show Schedule CA.

Forms that file: Form 1040, Schedule 1, Form 8992, Schedule A (Form 8992), Schedule CA (540), Form 540.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8992 Part I lines 1, 3 | total (e) | 150,000 |
| 8992 Part II line 2 | 10% of QBAI 400,000 | 40,000 |
| 8992 Part II lines 3a, 3c | tested interest expense; no income | 6,000 |
| 8992 Part II line 4 | 40,000 − 6,000 | 34,000 |
| 8992 Part II line 5 | 150,000 − 34,000 | 116,000 |
| Item B | single filer: the shareholder's name is the filer's | blank |
| Schedule 1 line 8o | Form 8992 line 5 | 116,000 |
| 1040 line 11a | 120,000 + 116,000 | 236,000 |
| 1040 line 15 | 236,000 − 15,750 | 220,250 |
| 1040 line 16 | 40,199 at 197,300 + 32% × 22,950 | 47,543 |
| Schedule CA line 8o, A and B | Schedule 1 line 8o, subtracted | 116,000; 116,000 |
| 540 line 13, 14 | federal AGI; subtractions | 236,000; 116,000 |
| 540 line 17 | California AGI: wages only | 120,000 |
