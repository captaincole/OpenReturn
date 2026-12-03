# sevanna — a corporation's Schedules K (Form 1118) (synthetic)

Sevanna Duskmere is single and lives in Spokane, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand, then locked (`verification: "unverified"`).

She is the tax manager of Coldrock Freightways Inc, a made-up domestic corporation, and has one W-2 from it. She prepares the corporation's Form 1118 and its Schedules K, the foreign tax carryover of each category. The decision `decisions.scope.must_file_1118` files Form 1118; the carryover answers file Schedule K. The return is federal only: Washington has no income tax.

The packet is a test fixture, not a real filing. An individual attaches Form 1118 only with a section 962 election. A real corporation's forms go with its Form 1120. Neither form adds an amount to her Form 1040 (below).

The engine prepares only an individual's return, so a Form 1118 on it means the return has a section 962 election. The return has no Form 5471 or 8992 inclusion, so the election's tax is 21% of the Form 1118 section 78 amounts (Schedule A column 3(b)), less the Form 1118 credit, never below 0 (`federal/section962Tax.ts`; rows 1040-2 and 1040-3 of `federal/1040/DECISIONS.md`): no section 78 amount, so $0. Form 1040 line 16 is the tax on line 15 plus that part, with box 3 checked and "962 0" (`irs-1040-inst-2025::sec::line-16::b01`).

Forms that file: Form 1040, Form 1118 (three copies), Schedule K (Form 1118) (three copies).

## What it covers

- Three categories, each a foreign branch. Form 1118 orders them by line 14: general, foreign branch, passive. Schedule K follows that order. The golden PDF holds the general copy; the other two are checked in `tests/unit/federal/1118-schedule-k/form.test.ts`.
- General: an excess limitation of 20,000 uses seven years' carryover, earliest first, and stops partway through column (x). Every adjustment line, 2a to 2g.
- Foreign branch: no history; excess foreign taxes of 7,000, 3,000 carried back to 2024.
- Passive: excess foreign taxes of 8,000; the 10th preceding year's 1,500 expires on line 5.
- Form 1118 reads each category's line 5 from Schedule K's line 3, column (xiv) (`federal/1118/links.ts`).

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Form 1118 general, line 13 | 1,000,000 ÷ 10,000,000 = 0.1 × 2,100,000 | 210,000 |
| Excess limitation (general) | 210,000 − 190,000 | 20,000 |
| Line 3, columns (iii), (v), (x), (xii) | 6,000 − 500 + 250; 2,500 + 300 + 100; 9,000 + 700 − 300; 5,000 + 1,200 | 5,750; 2,900; 9,400; 6,200 |
| Line 3, columns (vii), (xiv) | 4,000 + 1,000 + 5,750 + 2,900 + 1,800; + 2,000 + 9,400 + 6,200 | 15,450; 33,050 |
| Line 4 | 20,000 used in order: 4,000, 1,000, 5,750, 2,900, 1,800, 2,000, then 2,550 of column (x) | −15,450 (vii); −20,000 (xiv) |
| Line 8 | 9,400 − 2,550; 6,200; 33,050 − 20,000 | 6,850 (x); 6,200 (xii); 13,050 (xiv) |
| Foreign branch, lines 6 to 8 | 112,000 − 105,000; smaller of 7,000 and 3,000; 7,000 − 3,000 | 7,000; −3,000; 4,000 |
| Passive, lines 3, 5, 6, 8 | 1,500 + 900 + 2,000; −1,500; 50,000 − 42,000; 4,400 − 1,500 + 8,000 | 4,400; −1,500; 8,000; 10,900 |
| Form 1118, Part III line 10 | 210,000 + 105,000 + 42,000 | 357,000 |
| 1040 line 15 | 160,000 − 15,750 | 144,250 |
| 1040 line 16 | Tax Computation Worksheet, single: 144,250 × 24% − 7,153 = 27,467; section 962 part 0 (box 3 "962 0") | 27,467 |
| 1040 lines 18, 22, 24 | no line 17 and no credits | 27,467 |
| 1040 lines 34, 35a | 28,000 − 27,467 | 533 |
