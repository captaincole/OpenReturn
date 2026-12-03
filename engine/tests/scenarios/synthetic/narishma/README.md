# narishma — a foreign loss that reduces U.S. income on Schedule J (Form 1118) (synthetic)

Narishma Velcourt is single and lives in Henderson, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand, then locked (`verification: "unverified"`).

He is the controller of Halvenrook Optics Inc, a made-up domestic corporation, and has one W-2 from it. He prepares the corporation's Form 1118 and its Schedule J. Both belong to the corporation's Form 1120, which the engine does not prepare. The decision `decisions.scope.must_file_1118` files Form 1118, and the stated Schedule J fact files Schedule J. The return is federal only: Nevada has no income tax.

The packet is a test fixture, not a real filing, as for `moridin` and `mandelain`. An individual attaches Form 1118 only with a section 962 election. Schedule J sends no amount to his Form 1040.

The engine prepares only an individual's return, so a Form 1118 on it means the return has a section 962 election. The return has no Form 5471 or 8992 inclusion, so the election's tax is 21% of the Form 1118 section 78 amounts (Schedule A column 3(b)), less the Form 1118 credit, never below 0 (`federal/section962Tax.ts`; rows 1040-2 and 1040-3 of `federal/1040/DECISIONS.md`): no section 78 amount, so $0. Form 1040 line 16 is the tax on line 15 plus that part, with box 3 checked and "962 0" (`irs-1040-inst-2025::sec::line-16::b01`).

Forms that file: Form 1040, Form 1118 (two copies, one for each category), Schedule J (Form 1118). The golden PDFs hold Schedule J, the summary copy of Form 1118 and Form 1040.

## What it covers

The shape of Regulations section 1.904(g)-3(k), Example 2: a passive loss larger than the other foreign income.

- Two categories: foreign branch income $100,000 (sales $900,000 less $800,000) and a passive loss of $300,000 (rents $60,000 less $360,000 of rental expenses). Taxable income is $200,000, so U.S. income is $400,000.
- Line 2c: the passive loss is more than the branch income, so it takes all of it.
- Line 4: the $200,000 of passive loss left on line 3 reduces U.S. income. Part III line 2 adds it to the passive overall foreign loss account.
- Line 10: a foreign branch overall domestic loss account of $50,000 takes back part of the U.S. income left on line 6.
- Part II row c: the $100,000 of branch income that the passive loss took is passive income to recharacterize later.

Lines 7 and 9 have no amount: no category has income left on line 6. `mandelain` covers them; `tigraine` covers line 5.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1 (vi) | Form 1118 line 8c 200,000 − (100,000 − 300,000) | 400,000 |
| 2c | the loss is more than the income: all 100,000 of branch income, (ii) in parentheses, (iii) positive | (100,000); 100,000 |
| 3 | line 1 + line 2 | 0; −200,000; 400,000 |
| 4 | the passive loss left, up to U.S. income 400,000 | 200,000 in (iii); (200,000) in (vi) |
| 6 | lines 3 to 5 | 0; 0; 200,000 |
| 10 | smaller of the branch account 50,000 and 50% × 200,000 | 50,000 in (ii); (50,000) in (vi) |
| 11 | lines 8 to 10 | 50,000; 0 |
| 11 check | line 11 50,000 + U.S. 200,000 − 50,000 | 200,000 = line 8c |
| Part II row c | the line 2c share | 100,000 in (ii) |
| Part III (iii) | 30,000 + 200,000 | 230,000 |
| Part IV (ii) | 50,000 − 50,000 | 0 |
| Form 1118 (branch) | line 7 50,000 ÷ 200,000 = 0.250000 × 42,000 | 10,500 |
| 1040 line 15 | 128,000 − 15,750 | 112,250 |
| 1040 line 16 | Tax Computation Worksheet, single: 112,250 × 24% − 7,153 = 19,787; section 962 part 0 (box 3 "962 0") | 19,787 |
| 1040 lines 18, 22, 24 | no line 17 and no credits | 19,787 |
| 1040 line 37 | 19,787 − 18,900 | 887 |

Form 1118, Schedule B, Part II, line 7 of each copy is the category's line 11 above: Form 1118 reads it from Schedule J (`federal/1118/links.ts`).
