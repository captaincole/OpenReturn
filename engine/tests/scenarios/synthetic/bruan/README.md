# bruan — the gain deferral events of Schedule H (Form 8865) (synthetic)

Bruan Vessant is single and lives in Reno, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form, its instructions and the regulations they cite, then locked (`verification: "unverified"`).

His own return has one W-2 of $248,000, the gains his partnership's events make him recognize, and the standard deduction. Wages over $200,000 bring Form 8959; the gains bring Form 4797 and Form 8960. It is federal only: Nevada has no income tax.

**The partnership.** Bruan owns 60% of Halvren Optics KG, a made-up German partnership; his brother Kaelen, a nonresident alien, owns 40%. Bruan contributed patents and other property under the gain deferral method of section 721(c) in 2023 and in 2025, so both filing-year boxes are checked. Halvren is a successor section 721(c) partnership. In 2025 it had events of every kind Schedule H reports, three of each, on sixteen properties. His Schedule G (`scheduleG.ts`) lists them: each event names a property by its id, and Schedule H prints the line Schedule G gives it, by value at contribution (lines 5 to 16 are on Schedule G's attached statement). Every row of Parts I to VI prints.

As a Category 1 filer with a direct interest he completes his own Schedule K-1 (Form 8865) (`irs-8865-inst-2025::sec::schedule-k-1::b01`), and Form 8865 waits until the partnership fact names it (`k1Key`). Halvren files no Form 1065, so his K-1 is a Schedule K-1 (Form 8865) fact. As the U.S. transferor under the gain deferral method he must also obtain a Schedule K-1 (Form 8865) for Kaelen, a related foreign partner, and attach it (`schedule-k-1::b03`). The engine prints both K-1s, his first. Both have **no amounts**, on purpose: the facts do not state his share. His interest changed four times in 2025 (50% to 60% on January 10, then the three sales of part of it on Schedule H Part IV), while his Schedule G states one 60% share for the year. So the scenario invents no share: Schedule E Part II prints the partnership's row with the foreign-partnership box and $0, and his Form 1040 leaves out his share of Halvren's income. Form 8865 files too, from the partnership's fact and a short statement of its books in euros. **Its Schedules L and M-2 wait on purpose**: as a Category 1 filer whose partnership is not small (item H11 is No) he completes both (`irs-8865-inst-2025::sec::schedule-k-3::b01`, `schedule-m-2-analysis-of-partners::b01`), and the short statement states no balance sheet and no capital accounts, so both schedules are blank and Form 8865 asks for the statements fact again. A real filer in his place would also file Form 8838-P; the scenario states no Form 8838-P contribution.

**The gains.** The six gains of Schedule H Part I and Part V are his income. He recognizes the remaining built-in gain that would have been allocated to him had the partnership sold the property right before the event (`cfr-26-2025::sec::s1.721(c)-4::c-1`, `s1.721(c)-5::e`), so each is reported as a Form 4797 sale of that property on the date of its event, and the event names the sale (`sales.ts`). Bruan created the patents, the process and the designs by his own work: in his hands, and in the partnership's with his basis, they are neither capital assets nor section 1231 property (sections 1221(a)(3) and 1231(b)(1)(C)), so five gains are ordinary, Form 4797 Part II. The polishing machine is equipment he bought for $900,000 and depreciated by $260,000, so its gain is all section 1245 recapture, Part III. Each row's cost is his basis at contribution, and its gross sales price is that basis plus the gain, so the form reports the gain and no more. Part II has four rows, so the lens-tinting patent prints on a second copy. He does not work in Halvren's business, so no business on his return used the property, and the gains are net investment income on Form 8960. His three sales of part of his interest (Part IV) are also taxable, but the facts state no price or basis for them, so, like his K-1 share, they are left out.

**Schedule G.** Its column 7 boxes and Part II gains match the events: 7(a) on lines 2, 4 and 5 with the Part I gains, 7(b) on 8 to 10, 7(c) on 11 to 13, 7(e) on 14 to 16 with the Part V gains, and 7(d) on lines 1, 3 and 6, the properties Part IV lists. He sold 12 of his 60 points, so those lines keep 80% of their remaining built-in gain. With sixteen properties, Part VI row 1 is a gap: the engine writes no attached statement (`federal/8865-schedule-g/QUESTIONS.md`, item 20). The Part IV rows list only lines 1, 3 and 6, as locked before the join; the regulations would list every property still under the method on the date of each sale.

**Schedule O.** Three of the sixteen properties (Schedule G lines 2, 5 and 12) were contributed on January 10, 2025, $2,400,000 in all, the contribution of his Form 8865; his capital went from 50% to 60%. They are his Schedule O rows (`scheduleO.ts`): section 721(c) property under the gain deferral method, so column (g) is 0. The other thirteen were contributed in 2023.

Forms checked: Schedule H (Form 8865), Schedule G (Form 8865), Schedule O (Form 8865), Form 8865, Schedule K-1 (Form 8865) (his own copy: Parts I and II), Schedule E, Form 4797, Schedule 1, Form 1040, Schedule 2, Form 8959, Form 8960.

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
| Form 4797 line 10 (g) | each row's gain: Part I rows 1, 2; Part V rows 1, 2, 3 | 412,350; 83,250; 120,000; 30,000; 20,938 (second copy) |
| Form 4797 lines 20 to 25b | 640,000 + 18,725.60; 900,000 − 260,000; the gain, all 1245 recapture | 658,726; 640,000; 18,726 |
| Form 4797 lines 17, 18b; Schedule 1 line 4 | the five rows + line 13 (18,726) | 685,264 |
| Schedule E lines 32, 41; Schedule 1 line 5 | the K-1 has no amounts | 0; 0; 0 |
| Form 1040 lines 8, 9, 11a | 248,000 + 685,264 | 685,264; 933,264 |
| Form 1040 line 15 | 933,264 − 15,750 | 917,514 |
| Form 1040 line 16 | 2025 single rates: 188,769.75 + (917,514 − 626,350) × 37% | 296,500 |
| Form 8959 line 7 | (248,000 − 200,000) × 0.9% | 432 |
| Form 8960 lines 12 to 17 | the smaller of 685,264 and 933,264 − 200,000, × 3.8% | 685,264; 26,040 |
| Form 1040 line 24 | 296,500 + 432 + 26,040 | 322,972 |
| Form 1040 line 37 | 322,972 − (47,100 + 432) | 275,440 |
