# moridin — a corporation's Form 1118 (synthetic)

Moridin Tavrenhal is single and lives in Midland, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand, then locked (`verification: "unverified"`).

He is the tax director of Shayol Ridge Instruments Inc, a made-up domestic corporation, and has one W-2 from it. He prepares the corporation's Form 1118, its foreign tax credit. Form 1118 belongs to the corporation's Form 1120, which the engine does not prepare. The decision `decisions.scope.must_file_1118` files it. The return is federal only: Texas has no income tax.

An individual files Form 1118 for himself only with a section 962 election. That return would use a few of these lines (Schedule A columns 3(a), 3(b) and 13(c), Schedules C and D). This scenario fills the corporation's form instead, so that most lines hold an amount. The packet is a test fixture, not a real filing: a real corporation's Form 1118 goes with its Form 1120 ("Attach to the corporation's tax return", `irs-1118-face-2025::sec::face-header::b01`). Form 1118 adds $0 to his Form 1040 (below).

The engine prepares only an individual's return, so a Form 1118 on it means the return has a section 962 election. The return has no Form 5471 or 8992 inclusion, so the election's tax is 21% of the Form 1118 section 78 amounts (Schedule A column 3(b)), less the Form 1118 credit, never below 0 (`federal/section962Tax.ts`; rows 1040-2 and 1040-3 of `federal/1040/DECISIONS.md`): 78,030 × 21% = 16,386, all taken by the Part III line 10 credit of 272,418, so $0. Form 1040 line 16 is the tax on line 15 plus that part, with box 3 checked and "962 0" (`irs-1040-inst-2025::sec::line-16::b01`).

Forms that file: Form 1040, Form 1118 (two copies: the general category, then the section 951A category), Schedule K (Form 1118) (the general category).

## What it covers

- Two categories, two copies. The general copy has the larger line 14, so it is the summary copy with Part III and Schedule H. The golden PDF holds the summary copy; the 951A copy is checked in `tests/unit/federal/1118/form.test.ts`.
- Schedule A: three lines (a CFC, a branch, a second CFC) with every income and deduction column, codes 988 and 987, an NOL on the totals line.
- Schedule B, Part I on the accrued method, both dates. Column 2(b)(1) from Schedule E column 14; column 3 from Schedules C and E.
- Schedule C: two subpart F income groups of a CFC in euros; column 8(b) at the IRS 2025 average (0.886).
- Schedule E: three distributions (965a, 951a1A, 959c1) and two lower-tier lines in Part II.
- Schedule G: every line but H, with line F from Schedule E; boxes J and K.
- Schedule K, general category: a carryover of 2,500 from the third preceding year and 1,500 from the first. Line 3, column (xiv), 4,000, is Form 1118 Part II line 5, and the year's excess limitation of 17,028 uses all of it. The 951A category has no Schedule K: the carryover rules do not apply to it.
- Schedule H: two product lines (one mostly in the United States, one mostly abroad), assets and interest, other deductions, for two categories.
- The 951A copy: Schedule D with two CFCs, the gross-up and 80% deemed paid, and a 951A PTEP distribution with the section 960(d)(4) disallowance.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Sch. C col. 9, 10 | 400,000 ÷ 600,000 = 0.667 × 90,000; 0.500 × 36,000 | 60,030; 18,000 (total 78,030) |
| Sch. C col. 8(b) | 400,000 ÷ 0.886; 100,000 ÷ 0.886 | 451,467; 112,867 |
| Sch. E col. 10, 11 | 0.500 × 30,000; 0.400 × 21,000; 0.500 × 12,000 | 15,000; 8,400; 6,000 |
| Sch. A line A col. 3(b) | Schedule C column 10 for CFC 100041 | 78,030 |
| Sch. A col. 12, line A | 564,334 + 78,030 + 120,000 + 15,000 + 40,000 + 3,000 + 2,500 | 822,864 |
| Sch. A totals col. 14 | Sch. H 6a(7)(b) 149,500 + Part II 3a(2)(f) 198,250 + Part III 2a(2)(g) 84,000 | 431,750 |
| Sch. A totals col. 16, 17 | 292,000 + 431,750 + 20,000; lines' column 17 (689,864 + 589,000 + 7,500) − 451,750 | 743,750; 834,614 |
| Sch. B col. 3, line A | 78,030 + 15,000 + 6,000 | 99,030 |
| Sch. B totals 2(j), 3 | 31,000 + 45,000 + 3,800; 99,030 + 8,400 | 79,800; 107,430 |
| Sch. G line F, total | 8,355 + 2,785; 2,000 + 1,500 + 700 + 900 + 1,200 + 11,140 + 18,000 + 300 | 11,140; 35,740 |
| Part II line 6 | 79,800 + 2,500 + 107,430 − 35,740 + 1,500 + 4,000 (Schedule K line 3, column (xiv)) | 159,490 |
| Sch. K line 4 | excess limitation 172,518 − 155,490 = 17,028; the earliest year first | −2,500; −1,500; total −4,000 |
| Part II line 8b, 8c | 50,000 − (115,350 + 26,500); 4,200,000 + 91,850 | −91,850; 4,291,850 |
| Part II line 9 | 834,614 ÷ 4,291,850, 7 places (8c has 7 digits) | 0.1944649 |
| Part II lines 11, 13, 14 | 0.1944649 × 882,000; + 1,000; smaller of 159,490 | 171,518; 172,518; 159,490 |
| Sch. H Part I 4d(iii) | 7,000,000 ÷ 10,000,000 × 200,000 | 140,000 |
| Sch. H Part I 6a(6)(vi) | 75,000 × 2,000,000 ÷ 2,500,000 | 60,000 |
| Sch. H Part II 3a(1)(b)(iii) | 4,000,000 ÷ 40,000,000 × 555,000 | 55,500 |
| Sch. H Part II line 4, Part III line 3 | 74,900 + 40,450; 17,500 + 9,000 | 115,350; 26,500 |
| 951A copy: Sch. D Part II | 1,000,000 ÷ 1,180,000 = 0.847; × 188,000; × 80% | 0.847; 159,236; 127,389 |
| 951A copy: Part II lines 7, 9, 14 | 758,236 − 208,725; 549,511 ÷ 4,291,850; 0.1280359 × 882,000 | 549,511; 0.1280359; 112,928 |
| Part III lines 1, 4, 7, 10 | 112,928 + 159,490 | 112,928; 159,490; 272,418; 272,418 |
| 1040 lines 1a, 11a | W-2 box 1 | 185,000 |
| 1040 line 15 | 185,000 − 15,750 | 169,250 |
| 1040 line 16 | Tax Computation Worksheet, single: 169,250 × 24% − 7,153 = 33,467; section 962 part 0 (box 3 "962 0") | 33,467 |
| 1040 lines 18, 22, 24 | no line 17 and no credits | 33,467 |
| 1040 line 37 | 33,467 − 32,000 | 1,467 |
