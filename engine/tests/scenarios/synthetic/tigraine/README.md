# tigraine — a U.S. loss that reduces foreign income on Schedule J (Form 1118) (synthetic)

Tigraine Ashcombe is single and lives in Tampa, Florida. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand, then locked (`verification: "unverified"`).

She is the finance director of Pellwick Instruments Inc, a made-up domestic corporation, and has one W-2 from it. She prepares the corporation's Form 1118 and its Schedule J. Both belong to the corporation's Form 1120, which the engine does not prepare. The decision `decisions.scope.must_file_1118` files Form 1118, and the stated Schedule J fact files Schedule J. The return is federal only: Florida has no income tax.

The packet is a test fixture, not a real filing, as for `moridin` and `mandelain`. An individual attaches Form 1118 only with a section 962 election. Schedule J sends no amount to her Form 1040.

The engine prepares only an individual's return, so a Form 1118 on it means the return has a section 962 election. The return has no Form 5471 or 8992 inclusion, so the election's tax is 21% of the Form 1118 section 78 amounts (Schedule A column 3(b)), less the Form 1118 credit, never below 0 (`federal/section962Tax.ts`; rows 1040-2 and 1040-3 of `federal/1040/DECISIONS.md`): no section 78 amount, so $0. Form 1040 line 16 is the tax on line 15 plus that part, with box 3 checked and "962 0" (`irs-1040-inst-2025::sec::line-16::b01`).

Forms that file: Form 1040, Form 1118 (two copies, one for each category), Schedule J (Form 1118). The golden PDFs hold Schedule J, the summary copy of Form 1118 and Form 1040.

## What it covers

The shape of Regulations section 1.904(g)-3(k), Example 1: a U.S. loss against two categories with income.

- Two categories: general income $500,000 (services $650,000 less $150,000) and passive income $100,000 (interest). Taxable income is $450,000, so the U.S. loss is $150,000.
- Line 5: the U.S. loss is shared by each category's line 3 income, $125,000 general and $25,000 passive. Part IV line 2 adds each share to that category's overall domestic loss account.
- Line 7: a general overall foreign loss account of $40,000 is recaptured in full from the general income left on line 6.
- Line 9c: last year's $20,000 of passive income owed to the general category is recharacterized.

Lines 2, 4 and 10 have no amount: no category has a loss, and no U.S. income is left on line 6. `mandelain` covers lines 2 and 10; `narishma` covers line 4.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1 (vi) | Form 1118 line 8c 450,000 − (100,000 + 500,000) | −150,000 |
| 5 | 150,000 × 100,000 ÷ 600,000 and × 500,000 ÷ 600,000 | (25,000) (125,000); 150,000 in (vi) |
| 6 | lines 3 to 5 | 75,000; 375,000; 0 |
| 7 | smaller of the general account 40,000 (and line 6 375,000) and 50% × 450,000 | (40,000) in (iv); 40,000 in (vi) |
| 8 | lines 6 and 7 | 75,000; 335,000; 40,000 |
| 9c | smaller of 75,000 and the 20,000 owed to general | (20,000) in (iii); 20,000 in (iv) |
| 11 | lines 8 to 10 | 55,000; 355,000 |
| 11 check | line 11 410,000 + U.S. 40,000 | 450,000 = line 8c |
| Part II row c | 20,000 − 20,000 | 0 (blank) |
| Part III (iv) | 40,000 − 40,000 | 0 |
| Part IV | 0 + 25,000; 0 + 125,000 | 25,000; 125,000 |
| Form 1118 (general) | line 7 355,000 ÷ 450,000 = 0.788889 × 94,500 | 74,550 |
| 1040 line 15 | 156,000 − 15,750 | 140,250 |
| 1040 line 16 | Tax Computation Worksheet, single: 140,250 × 24% − 7,153 = 26,507; section 962 part 0 (box 3 "962 0") | 26,507 |
| 1040 lines 18, 22, 24 | no line 17 and no credits | 26,507 |
| 1040 line 37 | 26,507 − 26,000 | 507 |

Form 1118, Schedule B, Part II, line 7 of each copy is the category's line 11 above: Form 1118 reads it from Schedule J (`federal/1118/links.ts`).
