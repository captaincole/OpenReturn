# bera — a Spokane consultant with income from Guam and the CNMI (synthetic)

Bera Talmadge is single and lives in Spokane, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She is a U.S. citizen and not a bona fide resident of Guam or the CNMI. She worked four months for a Guam employer (Form W-2GU). She has a Guam bank account and a Saipan one, a dividend from a Guam corporation, Guam unemployment pay, and alimony from a former spouse who lives in Guam (a 2017 agreement). Her reef survey practice (Schedule C) earned $10,400 of its $26,000 profit from CNMI clients, and she won a photo prize in Saipan. She pays SEP-IRA contributions and her own health insurance, puts $4,000 in a traditional IRA, and takes the standard deduction. The return is federal only: Washington has no income tax.

Her AGI is $60,409, Guam gross income $23,720 and CNMI gross income $12,960, so Form 5074 files. It fills both columns. Lines 21 to 23 take the CNMI's share of the self-employment deductions (0.4), line 25 each territory's share of the IRA deduction, and Part III the Guam withholding. Form 5074 changes no line of Form 1040. The rules' tests are in `tests/unit/federal/5074/`.

Forms that file: Form 1040, Schedules 1, 2, C and SE, Forms 5074, 8606 and 8995.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Inland Waters Lab LLC (Spokane) | box 1 $21,000, box 2 $1,680 |
| W-2GU, Marianas Coastal Restoration Inc (Guam) | box 1 $16,000, box 2 $1,450 (Guam tax) |
| 1099-INT, Bank of Hagatna (Guam) | box 1 $640.40, box 2 $35 |
| 1099-INT, Saipan Savings Bank (CNMI) | box 1 $210.15 |
| 1099-DIV, Tumon Bay Holdings Corp (Guam) | box 1a $380 |
| 1099-G, Guam Department of Labor | box 1 $1,900 |
| Talmadge Reef Surveys (Schedule C) | receipts $30,000 ($12,000 from CNMI clients); supplies $2,600, travel $1,400 |
| SEP-IRA deduction; health premiums; traditional IRA | $3,000; $2,400; $4,000 |
| Alimony received (Guam), prize (CNMI) | $4,800; $750 |
| Form 5074 answers | U.S. citizen, not a bona fide resident; CNMI self-employment income $10,400 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 5074 line 1 (Guam) | W-2GU wages | 16,000 |
| 5074 line 2 (Guam), (CNMI) | 640.40; 210.15, rounded | 640; 210 |
| 5074 line 3, 5, 13 (Guam) | dividend; alimony; unemployment | 380; 4,800; 1,900 |
| 5074 line 6 (CNMI) | the CNMI part of the profit | 10,400 |
| 5074 line 15 (CNMI) | the Saipan prize | 750 |
| 5074 line 16 | 16,000 + 640 + 380 + 4,800 + 1,900; 210 + 10,400 + 750 | 23,720; 11,360 |
| Self-employment fraction (CNMI) | 10,400 ÷ Schedule SE line 3 26,000 | 0.4 |
| 5074 line 21 (CNMI) | Schedule 1 line 15 1,837 × 0.4 = 734.80 | 735 |
| 5074 line 22 (CNMI) | 3,000 × 0.4 | 1,200 |
| 5074 line 23 (CNMI) | 2,400 × 0.4 | 960 |
| 5074 line 24 (Guam) | the Guam bank's penalty | 35 |
| IRA worksheet line 10 | 37,000 + 4,800 + (24,011 − 1,837 − 3,000) | 60,974 |
| 5074 line 25 (Guam) | 4,000 × (16,000 + 4,800) ÷ 60,974 = 1,364.52 | 1,365 |
| 5074 line 25 (CNMI) | 4,000 × (19,174 × 0.4) ÷ 60,974 = 503.14 | 503 |
| 5074 line 29 | 35 + 1,365; 735 + 1,200 + 960 + 503 | 1,400; 3,398 |
| 5074 line 30 | 23,720 − 1,400; 11,360 − 3,398 | 22,320; 7,962 |
| 5074 lines 34, 35 (Guam) | W-2GU box 2 | 1,450 |
| 1040 line 9 | 37,000 + 851 + 380 + Schedule 1 line 10 33,450 | 71,681 |
| Schedule 1 line 26, 1040 line 10 | 1,837 + 3,000 + 2,400 + 35 + 4,000 | 11,272 |
| 1040 line 11a | 71,681 − 11,272; $50,000 or more, so the form files | 60,409 |
| 1040 line 13a | QBI (26,000 − 1,837 − 3,000 − 2,400) × 20% | 3,753 |
| 1040 line 15 | 60,409 − 15,750 − 3,753 | 40,906 |
| 1040 line 16 | tax table, 40,900–40,950, single | 4,673 |
| 1040 line 24 | 4,673 + self-employment tax 3,673 | 8,346 |
| 1040 line 25a | 1,680 + 1,450 | 3,130 |
| 1040 line 37 | 8,346 − 3,130 | 5,216 |
