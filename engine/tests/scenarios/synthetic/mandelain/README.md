# mandelain — a corporation's Schedule J (Form 1118) (synthetic)

Mandelain Osterhale is single and lives in Lubbock, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand, then locked (`verification: "unverified"`).

She is the tax manager of Corvane Basin Fabrication Inc, a made-up domestic corporation, and has one W-2 from it. She prepares the corporation's Form 1118 and its Schedule J. Both belong to the corporation's Form 1120, which the engine does not prepare. The decision `decisions.scope.must_file_1118` files Form 1118, and the stated Schedule J fact files Schedule J. The return is federal only: Texas has no income tax.

The packet is a test fixture, not a real filing, as for `moridin`. An individual attaches Form 1118 only with a section 962 election. Schedule J sends no amount to her Form 1040.

The engine prepares only an individual's return, so a Form 1118 on it means the return has a section 962 election. The return has no Form 5471 or 8992 inclusion, so the election's tax is 21% of the Form 1118 section 78 amounts (Schedule A column 3(b)), less the Form 1118 credit, never below 0 (`federal/section962Tax.ts`; rows 1040-2 and 1040-3 of `federal/1040/DECISIONS.md`): no section 78 amount, so $0. Form 1040 line 16 is the tax on line 15 plus that part, with box 3 checked and "962 0" (`irs-1040-inst-2025::sec::line-16::b01`).

Forms that file: Form 1040, Form 1118 (five copies, one for each category), Schedule J (Form 1118). The golden PDFs hold Schedule J, the summary copy of Form 1118 (section 951A: line 7 21,574 ÷ 2,000,000 = 0.0107870 × 420,000 = 4,531) and Form 1040.

## What it covers

- Five categories, one Form 1118 Schedule A line each: section 951A $300,000, foreign branch −$60,000, passive $100,000, general $400,000, and general income resourced by the treaty with Italy $200,000 (column (v), "RBT - Italy, General").
- Line 2: the branch loss shared among the four categories with income.
- Line 7: overall foreign loss accounts in four columns that can take more than 50% of line 6, so the recapture is shared.
- Line 9: last year's balances in four rows, two of them larger than the income, one netted against this year's branch loss.
- Line 10: two overall domestic loss accounts larger than 50% of U.S. income, so the recapture is shared.
- Parts III and IV with stated additions and reductions.
- Not covered here: lines 4 and 5 (a foreign loss against U.S. income, a U.S. loss against foreign income). Each needs a loss that this taxpayer does not have: `narishma` covers line 4, `tigraine` line 5, and the unit tests the published examples.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1 (vi) | Form 1118 line 8c 2,000,000 − (300,000 − 60,000 + 100,000 + 400,000 + 200,000) | 1,060,000 |
| 2b | 60,000 × 300, 100, 400, 200 ÷ 1,000 (thousands) | (18,000) (6,000) (24,000) (12,000); 60,000 in (ii) |
| 3 | line 1 + line 2 | 282,000; 0; 94,000; 376,000; 188,000; 1,060,000 |
| 7 maximum | smaller of line 6 and Part III line 1: 100,000; 94,000; 376,000; 40,000 | 610,000 |
| 7 total | smaller of 610,000 and 50% × 940,000 | 470,000 |
| 7 shares | 470,000 × each maximum ÷ 610,000, running totals | (77,049) (72,426) (289,705) (30,820) |
| 8 | line 6 + line 7; (vi) 1,060,000 + 470,000 | 204,951; 0; 21,574; 86,295; 157,180; 1,530,000 |
| 9a | smaller of 204,951 and the 210,000 owed to general | (204,951), 204,951 in (iv) |
| 9c | smaller of 21,574 and 30,000 owed to section 951A | (21,574), 21,574 in (i) |
| 9d | general owes passive 60,000, other 40,000, foreign branch 10,000 netted to 0 by the branch's 24,000; 86,295 × 60/100 and 40/100 | (86,295); 51,777; 34,518 |
| 9e | smaller of 157,180 and 5,000 owed to passive | (5,000), 5,000 in (iii) |
| 10 | smaller of 390,000 + 300,000 (passive after its 10,000 reduction) and 50% × 1,060,000 = 530,000; × 390/690 and 300/690 | 299,565; 230,435; (530,000) |
| 11 | lines 8 to 10 | 21,574; 0; 356,342; 204,951; 417,133 |
| 11 check | line 11 total 1,000,000 + U.S. 1,530,000 − 530,000 | 2,000,000 = line 8c |
| Part II | row a 210,000 − 204,951; row b the line 2 shares, general 24,000 − 10,000; row c 30,000 − 21,574; row d 60,000 − 51,777, 40,000 − 34,518 | 5,049; 18,000, 6,000, 14,000, 12,000; 8,426; 8,223, 5,482 |
| Part III line 5 | 100,000 + 7,000 − 77,049; 25,000; 200,000 − 72,426; 500,000 − 2,000 − 289,705; 40,000 − 30,820 | 29,951; 25,000; 127,574; 208,295; 9,180 |
| Part IV line 6 | 400,000 − 10,000 − 299,565; 0 + 12,000; 300,000 − 230,435 | 90,435; 12,000; 69,565 |
| 1040 line 15 | 142,000 − 15,750 | 126,250 |
| 1040 line 16 | Tax Computation Worksheet, single: 126,250 × 24% − 7,153 = 23,147; section 962 part 0 (box 3 "962 0") | 23,147 |
| 1040 lines 18, 22, 24 | no line 17 and no credits | 23,147 |
| 1040 line 37 | 23,147 − 21,500 | 1,647 |

Form 1118, Schedule B, Part II, line 7 of each copy is the category's line 11 above: Form 1118 reads it from Schedule J (`federal/1118/links.ts`).
