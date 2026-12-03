# someryn — a corporation's Schedule L (Form 1118) (synthetic)

Someryn Vashendre is single and lives in Austin, Texas. Every name, rate and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand, then locked (`verification: "unverified"`).

She is the international tax manager of Tremalking Freight Lines Inc, a made-up domestic corporation, and has one W-2 from it. She prepares the corporation's Form 1118 and its Schedule L, the report of 2025 changes to the foreign taxes of its 2023 and 2024 returns. Form 1118 belongs to the corporation's Form 1120, which the engine does not prepare. The decision `decisions.scope.must_file_1118` files Form 1118; Schedule L files with it because its fact reports changes. The return is federal only: Texas has no income tax.

The packet is a test fixture, not a real filing, as for `moridin`: a real corporation's Form 1118 and Schedule L go with its Form 1120. Schedule L sends no amount to her Form 1040.

The engine prepares only an individual's return, so a Form 1118 on it means the return has a section 962 election. The return has no Form 5471 or 8992 inclusion, so the election's tax is 21% of the Form 1118 section 78 amounts (Schedule A column 3(b)), less the Form 1118 credit, never below 0 (`federal/section962Tax.ts`; rows 1040-2 and 1040-3 of `federal/1040/DECISIONS.md`): no section 78 amount, so $0. Form 1040 line 16 is the tax on line 15 plus that part, with box 3 checked and "962 0" (`irs-1040-inst-2025::sec::line-16::b01`).

Forms that file: Form 1040, Form 1118 (one general copy with one branch line, so that it files), Schedule L (Form 1118). Each is checked.

## What it covers

- The header: the corporation's name and EIN on each page, the general category (GEN), and the line d election box.
- Part I: three branch increases for 2024 (one in yen with a dollar functional currency) and, for 2023, a Mexican CFC (high-tax box) and a Canadian branch whose contest ended (column 13).
- Part II: two branch refunds for 2024; for 2023, a Brazilian deemed refund under the 2-year rule (column 4 figured as 12/31/2025) and a Singapore CFC refund.
- Part III: 2024 has only the corporation's own taxes, so every redetermined column prints; 2023 has CFC changes, so columns 4 to 14 (even) are unsupported.
- Part IV: the original U.S. tax of each year; columns 2 and 4 are unsupported (an amended return).
- Part V: five contested taxes, two resolved (one refund, one additional payment).

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Part I A(1) col. 10, 12 | 18,500 ÷ 0.7823 = 23,648.22; + 290,400 | 23,648; 314,048 |
| Part I A(2) col. 9, 10 | 0.924 printed with four places; 12,300 ÷ 0.924 = 13,311.69 | 0.9240; 13,312 |
| Part I A(3) col. 8, 10 | 1,900,000 ÷ 151.35 = 12,553.68 (dollar functional currency) | 12,554; 12,554 |
| Part I A subtotal | 23,648 + 13,312 + 12,554; 290,400 + 190,000 + 160,000; col. 12 rows | 49,514; 640,400; 689,914 |
| Part I B(1), B(2) col. 10 | 1,140,000 ÷ 17.7611 = 64,185.10; 41,000 ÷ 1.3497 = 30,377.12 | 64,185; 30,377 |
| Part I B subtotal | 64,185 + 30,377; 540,000 + 702,000; 604,185 + 732,377 | 94,562; 1,242,000; 1,336,562 |
| Part II A(1), A(2) col. 10, 12 | 6,200 ÷ 0.924 = 6,709.96, 71,500 − 6,710; 9,100 ÷ 1.5142 = 6,009.77, 88,000 − 6,010 | 6,710, 64,790; 6,010, 81,990 |
| Part II A subtotal | 6,710 + 6,010; 71,500 + 88,000; 64,790 + 81,990 | 12,720; 159,500; 146,780 |
| Part II B(1) col. 4, 10, 12 | 12/31/2023 + 24 months; 150,000 ÷ 4.9953 = 30,028.23; 210,000 − 30,028 | 12/31/2025; 30,028; 179,972 |
| Part II B(2) col. 10, 12 | 22,000 ÷ 1.3408 = 16,408.11; 95,000 − 16,408 | 16,408; 78,592 |
| Part II B subtotal | 30,028 + 16,408; 210,000 + 95,000; 179,972 + 78,592 | 46,436; 305,000; 258,564 |
| Part III row 1 col. 2 | 1,480,000 + (23,648 + 13,312 + 12,554) − (6,710 + 6,010) | 1,516,794 |
| Part III row 2 col. 2 | 1,650,000 + 30,377 (Canada) − 30,028 (Brazil); the CFC rows do not enter | 1,650,349 |
| Part III row 1 col. 4 to 13 | no CFC change in 2024: each equals the earlier return | 2,400,000; 410,000; 3,100,000; 372,000; 45,000 |
| Part IV col. 3 | the earlier returns | 2,840,000; 2,610,000 |
| Part V col. 9, 10 | resolved contests only | 6,710 (iv); 30,377 (ii) |
| 1118 Schedule A col. 12, 16, 17 | 1,900,000 sales; 400,000 deductions; 1,900,000 − 400,000 | 1,900,000; 400,000; 1,500,000 |
| 1118 Schedule B Part II lines 9, 11 | 1,500,000 ÷ 9,800,000; 2,058,000 × 0.1530612… | 0.1530612; 315,000 |
| 1118 Schedule B Part II line 14, Part III line 10 | smaller of 285,000 and 315,000 | 285,000 |
| 1040 lines 1a, 11a | W-2 box 1 | 168,000 |
| 1040 line 15 | 168,000 − 15,750 | 152,250 |
| 1040 line 16 | Tax Computation Worksheet, single: 152,250 × 24% − 7,153 = 29,387; section 962 part 0 (box 3 "962 0") | 29,387 |
| 1040 lines 18, 22, 24 | no line 17 and no credits | 29,387 |
| 1040 line 37 | 29,387 − 27,500 | 1,887 |
