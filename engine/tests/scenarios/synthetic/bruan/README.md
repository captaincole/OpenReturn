# bruan — the gain deferral events of Schedule H (Form 8865) (synthetic)

Bruan Vessant is single and lives in Reno, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form, its instructions and the regulations they cite, then locked (`verification: "unverified"`).

His own return is simple: one W-2 of $248,000 and the standard deduction. Wages over $200,000 bring Form 8959 and Schedule 2. It is federal only: Nevada has no income tax.

**The partnership.** Bruan owns 60% of Halvren Optics KG, a made-up German partnership; his brother Kaelen, a nonresident alien, owns 40%. Bruan contributed patents and other property under the gain deferral method of section 721(c) in 2023 and in 2025, so both filing-year boxes are checked. Halvren is a successor section 721(c) partnership. In 2025 it had events of every kind Schedule H reports, three of each, on sixteen properties. His Schedule G (`scheduleG.ts`) lists them: each event names a property by its id, and Schedule H prints the line Schedule G gives it, by value at contribution (lines 5 to 16 are on Schedule G's attached statement). Every row of Parts I to VI prints.

The gains on Part I and Part V are his income, but this scenario states no sale fact for them, so his Form 1040 does not carry them (`federal/8865-schedule-h/QUESTIONS.md`). As a Category 1 filer with a direct interest he completes his own Schedule K-1 (Form 8865) (`irs-8865-inst-2025::sec::schedule-k-1::b01`), and Form 8865 waits until the partnership fact names it (`k1Key`). His K-1 is recorded as a Form 1065 K-1 with `foreignPartnership: true` and **no amounts**, on purpose: the facts do not state his share. His interest changed four times in 2025 (50% to 60% on January 10, then the three sales of part of it on Schedule H Part IV), while his Schedule G states one 60% share for the year. So the scenario invents no share: Schedule E Part II prints the partnership's row with the foreign-partnership box and $0, and his Form 1040 leaves out his share of Halvren's income. Form 8865 files too, from the partnership's fact and a short statement of its books in euros. A real filer in his place would also file Form 8838-P; the scenario states no Form 8838-P contribution.

**Schedule G.** Its column 7 boxes and Part II gains match the events: 7(a) on lines 2, 4 and 5 with the Part I gains, 7(b) on 8 to 10, 7(c) on 11 to 13, 7(e) on 14 to 16 with the Part V gains, and 7(d) on lines 1, 3 and 6, the properties Part IV lists. He sold 12 of his 60 points, so those lines keep 80% of their remaining built-in gain. With sixteen properties, Part VI row 1 is a gap: the engine writes no attached statement (`federal/8865-schedule-g/QUESTIONS.md`, item 20). The Part IV rows list only lines 1, 3 and 6, as locked before the join; the regulations would list every property still under the method on the date of each sale.

**Schedule O.** Three of the sixteen properties (Schedule G lines 2, 5 and 12) were contributed on January 10, 2025, $2,400,000 in all, the contribution of his Form 8865; his capital went from 50% to 60%. They are his Schedule O rows (`scheduleO.ts`): section 721(c) property under the gain deferral method, so column (g) is 0. The other thirteen were contributed in 2023.

Forms checked: Schedule H (Form 8865), Schedule G (Form 8865), Schedule O (Form 8865), Form 8865, Schedule E, Schedule 1, Form 1040, Schedule 2, Form 8959.

## Inputs

| Event | Schedule G line | Inputs |
| --- | --- | --- |
| Part I row 1, full acceleration | 2 | remaining built-in gain $412,350.40 |
| Part I row 2, section 734 distribution | 4 | remaining $280,000; section 734 adjustment $95,500; section 731(a) gain $12,250 |
| Part I row 3, regulatory allocation | 5 | remaining $150,000; allocation $18,725.60 |
| Part II, terminations | 8, 9, 10 | paragraphs (b)(6), (b)(2), (b)(4) |
| Part III, successor events | 11, 12, 13 | paragraph (c)(5)(i); two lower-tier partnerships |
| Part IV row 1 | 1, 3, 6 | 6% sold, 54% kept; $900,000, $450,000, $120,000 |
| Part IV row 2 | 1, 3, 6 | 4% sold, 50% kept; $790,000, $395,500, $101,250 |
| Part IV row 3 (indirect) | 1, 3, 6 | 2% sold, 48% kept; $700,000, $350,000, $88,000 |
| Part V, section 367 transfers | 14, 15, 16 | remaining $300,000, $75,000.50, $52,345; 40% outside section 367 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Part I row 1 (d), (e) | the remaining built-in gain (1.721(c)-4(c)) | 412,350; 412,350 |
| Part I row 2 (d) | 95,500 − 12,250, not more than 280,000 (1.721(c)-5(d)(3)) | 83,250 |
| Part I row 2 (e) | the section 734 adjustment (decision 8865-schedule-h-1) | 95,500 |
| Part I row 3 (d), (e) | 18,725.60, not more than 150,000 (1.721(c)-5(d)(2)) | 18,726; 18,726 |
| Part I (f) | rows 2 and 3 are partial | checked, checked |
| Part IV row 1 (e) | 1,470,000 × 54 / 60 | 1,323,000 |
| Part IV row 2 (e) | 1,286,750 × 50 / 54 = 1,191,435.19 | 1,191,435 |
| Part IV row 3 (e) | 1,138,000 × 48 / 50 | 1,092,480 |
| Part V (d) | 300,000 × 40%; 75,000.50 × 40%; 52,345 × 40% | 120,000; 30,000; 20,938 |
| Part VI rows 1 to 3 | Part IV's supporting schedule, one row each | 810,000 / 405,000 / 108,000; 731,481 / 366,204 / 93,750; 672,000 / 336,000 / 84,480 |
| Schedule G Part II line 1 (b) | (905,000 − (100,000 − 25,000)) × 80% | 664,000 |
| Schedule G Part II line 4 (b) | 290,000 − 20,000 − 83,250 | 186,750 |
| Schedule G Part II total (d), (e) | Schedule H Part I (d); Part V (d) | 514,326; 170,938 |
| Form 8865 Schedule B line 22 | (3,600,000 − 1,450,000 − 820,000 − 210,000) euros at 0.8860 per dollar, each line rounded | 4,063,205 − 1,636,569 − 925,508 − 237,020 = 1,264,108 |
| Schedule E lines 32, 41; Form 1040 line 8 | the K-1 has no amounts | 0; 0; 0 |
| Form 1040 line 15 | 248,000 − 15,750 | 232,250 |
| Form 1040 line 16 | the 2025 single rate schedule | 51,383 |
| Form 8959 line 7 | (248,000 − 200,000) × 0.9% | 432 |
| Form 1040 line 37 | 51,383 + 432 − (47,100 + 432) | 4,283 |
