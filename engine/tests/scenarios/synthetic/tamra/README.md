# tamra — the section 250 deduction on Form 8993 (synthetic)

Tamra Quillfeather is single and lives in Galveston, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`).

She is a trade consultant with a W-2. She is a U.S. shareholder of a controlled foreign corporation (CFC) and makes a section 962 election. "All domestic corporations (and U.S. individual shareholders of controlled foreign corporations (CFCs) making a section 962 election (962 electing individual)) must use Form 8993" (`irs-8993-inst-2025::sec::who-must-file::b01`). The decision `decisions.scope.must_file_8993` files the form. She states every amount of the form: no official document prints them. The return is federal only: Texas has no income tax.

## What it covers and what it does not

- Every line of Form 8993 holds an amount, and the taxable income limitation (lines 25 to 27) applies.
- Parts I and II exercise the form's arithmetic. A real 962 electing individual takes only the GILTI part of the deduction (26 CFR 1.962-1(b)(1)(i)(B)(3), `cfr-26-2025::sec::s1.962-1::b-1-i-B`), so her Parts I and II would be blank. `QUESTIONS.md` of the form, question 1, has the detail.
- Nothing from Form 8993 reaches Form 1040. With a section 962 election, the CFC income does not go on Schedule 1 lines 8n or 8o; "report the tax with respect to the section 962 election on Form 1040 or 1040-SR, line 16" (`irs-1040-inst-2025::sec::line-8o::b01`). The engine does not compute that tax, so her Form 1040 holds only her wages. A real return also has Forms 8992, 1118 and 5471, and the section 962 tax on line 16 (box 3, "962", `irs-1040-inst-2025::sec::line-16::b01`).

Forms that file: Form 1040, Form 8993.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8993 line 1 | stated gross income | 2,400,000 |
| 8993 lines 2a–2h | stated exclusions | 120,000; 300,000; 15,000; 40,000; 10,000; 25,000; 30,000; 20,000 |
| 8993 line 3 | lines 2a through 2h | 560,000 |
| 8993 line 4 | 2,400,000 − 560,000 | 1,840,000 |
| 8993 line 5 | stated | 640,000 |
| 8993 line 6 | 1,840,000 − 640,000 | 1,200,000 |
| 8993 line 7a | 10% of QBAI 3,000,000 | 300,000 |
| 8993 line 7b | 10% of partnership QBAI 500,000 | 50,000 |
| 8993 line 7c | 300,000 + 50,000 | 350,000 |
| 8993 line 8 | 1,200,000 − 350,000 | 850,000 |
| 8993 line 9a (A, B, C, D) | stated; D adds A to C | 900,000; 150,000; 200,000; 1,250,000 |
| 8993 line 9b | stated | 100,000; 20,000; 30,000; 150,000 |
| 8993 line 9c | 9a + 9b | 1,000,000; 170,000; 230,000; 1,400,000 |
| 8993 line 10a | stated | 400,000; 10,000; 40,000; 450,000 |
| 8993 line 10b | stated | 50,000; 5,000; 10,000; 65,000 |
| 8993 line 10c | 10a + 10b | 450,000; 15,000; 50,000; 515,000 |
| 8993 line 11 | 9c − 10c | 550,000; 155,000; 180,000; 885,000 |
| 8993 line 12 | stated | 60,000; 15,000; 25,000; 100,000 |
| 8993 line 13 | stated | 8,000; 2,000; 5,000; 15,000 |
| 8993 lines 14–17 | stated | 45,000; 30,000; 20,000; 5,000 |
| 8993 line 18 | 100,000 + 15,000 + 45,000 + 30,000 + 20,000 + 5,000 | 215,000 |
| 8993 line 19 | 885,000 − 215,000 | 670,000 |
| 8993 line 20 | 670,000 / 1,200,000 = 0.558333, 4 places | 0.5583 |
| 8993 line 21 | 850,000 × 0.5583 | 474,555 |
| 8993 line 22 | stated, Form 8992 Part II line 5 | 250,000 |
| 8993 line 23 | 474,555 + 250,000 | 724,555 |
| 8993 line 24 | stated taxable income | 420,000 |
| 8993 line 25 | 724,555 − 420,000 | 304,555 |
| 8993 line 26 | 304,555 × 474,555 / 724,555 = 199,471.54 | 199,472 |
| 8993 line 27 | 304,555 − 199,472 | 105,083 |
| 8993 line 28 | (474,555 − 199,472) × 37.5% = 103,156.13 | 103,156 |
| 8993 line 29 | (250,000 − 105,083 + 50,000 section 78) × 50% = 97,458.50 | 97,459 |
| 1040 line 1a, 9, 11a | W-2 box 1 | 185,000 |
| 1040 line 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 185,000 − 15,750 | 169,250 |
| 1040 line 16 | 1,192.50 + 4,386 + 12,072.50 + 24% × 65,900 = 33,467 | 33,467 |
| 1040 line 25a, 33 | W-2 box 2 | 34,000 |
| 1040 line 34, 35a | 34,000 − 33,467 | 533 |
