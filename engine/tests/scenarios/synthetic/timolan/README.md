# timolan — a corporation's Schedules I (Form 1118) (synthetic)

Timolan Varedhar is single and lives in Odessa, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand, then locked (`verification: "unverified"`).

He is the tax director of Malkier Basin Energy Inc, a made-up domestic oil and gas corporation, and has one W-2 from it. He prepares the corporation's Form 1118 and its Schedules I, the reduction of foreign oil and gas taxes. The decision `decisions.scope.must_file_1118` files Form 1118, and the two Schedule I facts file Schedule I. The return is federal only: Texas has no income tax.

The packet is a test fixture, not a real filing. The corporation's forms go with its Form 1120. Schedule I sends nothing to his Form 1040.

The engine prepares only an individual's return, so a Form 1118 on it means the return has a section 962 election. The return has no Form 5471 or 8992 inclusion, so the election's tax is 21% of the Form 1118 section 78 amounts (Schedule A column 3(b)), less the Form 1118 credit, never below 0 (`federal/section962Tax.ts`; rows 1040-2 and 1040-3 of `federal/1040/DECISIONS.md`): no section 78 amount, so $0. Form 1040 line 16 is the tax on line 15 plus that part, with box 3 checked and "962 0" (`irs-1040-inst-2025::sec::line-16::b01`).

Forms that file: Form 1040, Form 1118 (two copies), Schedule I (Form 1118) (two copies: the general category, then the foreign branch category). The scenario checks all three.

Form 1118 reads two amounts from Schedule I (`federal/1118/links.ts`): Schedule G line B of the general category is 1,065,000 (Part II line 4), and Schedule B, Part II, line 5 of the foreign branch category is 24,750 (Part III line 3). The foreign branch category's Part II line 4 is 0, so its line B stays blank. Form 1118's Schedule A prints three lines, so the general category's Schedule A holds only the first three Schedule I countries, and its taxes (1,350,000) are less than Schedule I's (2,010,000).

## What it covers

- Copy 1, general category: six countries (lines A to F), a section 863(b) line, a loss in Angola that offsets the others, every income column, deemed paid taxes, and a recapture on Part II line 1. The taxes are above 21% of the income, so line 4 is a reduction, and Part III stops at line 1.
- Copy 2, foreign branch category: two countries with taxes below the limit. Part III uses part of a carryover. The golden PDF holds copy 1; copy 2 is checked in `tests/unit/federal/1118-schedule-i/form.test.ts`.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Part I col. 6, lines A to F | 3,000,000 + 400,000; 1,250,000; 800,000 + 300,000; 120,000 + 450,000; 200,000; 250,000 | 3,400,000; 1,250,000; 1,100,000; 570,000; 200,000; 250,000 |
| Part I col. 9 | 7 + 8 for each line | 1,050,000; 50,000; 300,000; 100,000; 400,000; 70,000 |
| Part I col. 10 | 6 − 9 | 2,350,000; 1,200,000; 800,000; 470,000; −200,000; 180,000 |
| Part I col. 13 | 11 + 12 | 1,050,000; 380,000; 390,000; 150,000; 15,000; 25,000 |
| Totals col. 2 to 6 | lines A to F | 4,000,000; 770,000; 1,550,000; 450,000; 6,770,000 |
| Totals col. 7 to 13 | lines A to F | 1,670,000; 300,000; 1,970,000; 4,800,000; 1,540,000; 470,000; 2,010,000 |
| Part II line 1 | 4,800,000 − 300,000 recapture | 4,500,000 |
| Part II line 2 | 4,500,000 × 21% | 945,000 |
| Part II lines 3, 4 | totals col. 13; 2,010,000 − 945,000 | 2,010,000; 1,065,000 |
| Part III line 1 | 945,000 − 2,010,000, below 0 | 0 (lines 2 and 3 blank) |
| Copy 2: Part II lines 1 to 4 | 650,000 + 325,000; × 21%; 120,000 + 60,000; below 0 | 975,000; 204,750; 180,000; 0 |
| Copy 2: Part III | 204,750 − 180,000; carryover; the smaller | 24,750; 40,000; 24,750 |
| 1118 general: Schedule A col. 17 totals | 2,350,000 + 1,200,000 + 800,000 | 4,350,000 |
| 1118 general: Schedule B Part II lines 1a, 3, 6 | 1,050,000 + 300,000; Schedule G; 1,350,000 − 1,065,000 | 1,350,000; 1,065,000; 285,000 |
| 1118 general: lines 9, 11, 14 | 4,350,000 ÷ 9,000,000; × 1,890,000; the smaller of 285,000 and 913,500 | 0.4833333; 913,500; 285,000 |
| 1118 foreign branch: lines 6, 7, 11, 14 | 180,000 + 24,750; 650,000 + 325,000; 0.1083333 × 1,890,000; the smaller | 204,750; 975,000; 204,750; 204,750 |
| 1118 Part III lines 2, 4, 7, 10 | the two line 14 amounts; their sum, below Part II line 10 | 204,750; 285,000; 489,750; 489,750 |
| 1040 lines 1a, 11a | W-2 box 1 | 195,000 |
| 1040 line 15 | 195,000 − 15,750 | 179,250 |
| 1040 line 16 | Tax Computation Worksheet, single: 179,250 × 24% − 7,153 = 35,867; section 962 part 0 (box 3 "962 0") | 35,867 |
| 1040 lines 18, 22, 24 | no line 17 and no credits | 35,867 |
| 1040 line 37 | 35,867 − 35,000 | 867 |
