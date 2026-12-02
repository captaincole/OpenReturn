# narenwin — Schedule 1's rarer lines (synthetic)

Narenwin Halvessa is single and lives in Spokane, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`). The return is federal only: Washington has no income tax.

The return puts as many of Schedule 1's rarer lines on one page as one person can have. She lived in Oregon in 2024 and itemized there, so part of her Oregon refund is taxable. She repaid part of her unemployment compensation. Her other income: pottery sold as a hobby, a camper van she rents out, Paralympic prize money, a graduate grant for room and board, Medicaid waiver payments for her brother's care (in a W-2's box 12 code II and in its box 1, not taxable), a pension from a former employer's deferred compensation plan and pay from a prison work program (both in W-2 box 1), and staking rewards. Her adjustments: the camper's expenses, the prize money's exclusion, a chaplain's 403(b) contribution, and a final trust K-1 with box 11 code A. She also names a couch she sold at a loss through a marketplace.

A taxable ABLE distribution (line 8q) is left out: it files Form 5329 Part II, which the engine does not figure, so the unit tests cover line 8q.

Forms that file: Form 1040 and Schedule 1. No input documents: the facts are the boxes as the documents would print them, and her answers.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Evergreen Home Care Partners | box 1 $64,000, of which $12,600 are nontaxable Medicaid waiver payments (she states it); box 2 $6,100; box 12 code II $12,600 |
| W-2, Larkspur Outfitters Inc | box 1 and box 11 $9,500 (a nonqualified plan's distribution); box 2 $1,900 |
| W-2, Washington Correctional Industries | box 1 $1,850 |
| 1099-G, Washington ESD | box 1 $4,800; box 4 $480; she repaid $600 in 2025 |
| 1099-G, Oregon DOR | box 2 $2,950; box 3 2024 |
| Schedule K-1 (Form 1041), Halvessa Family Trust, final year | box 11 code A $1,900 |
| Her 2024 return | itemized; income taxes deducted; Schedule A line 5d $12,400, line 5e $10,000, line 17 $18,200; single; no age or blindness box; no Pub. 525 case |
| Stated | 1099-K in error $700; hobby $1,375; camper rent $3,200 and expenses $1,150; medals and prize money $15,000; grant $2,800; waiver payments in W-2 box 1 $12,600; staking $640; chaplain 403(b) $2,000 |

## Hand check

Block ids are in `irs-1040-inst-2025::sec::`.

| Line | Rule | Value |
| --- | --- | --- |
| Sch 1 top entry | the amounts in error or for personal items sold at a loss (form-s-1099-k::b01) | 700 |
| Sch 1 line 1 | worksheet (line-7::b03 to b05): line 1 2,950; line 2 12,400 − 10,000 = 2,400; line 3 550; line 4 18,200; line 7 14,600; line 8 3,600; line 9 the smaller | 550 |
| Sch 1 line 7 | 4,800 − 600, box checked, 600 in the entry space (line-7::b01) | 4,200 |
| Sch 1 lines 8j, 8l, 8m, 8r, 8v | as stated | 1,375; 3,200; 15,000; 2,800; 640 |
| Sch 1 line 8s | the nontaxable payments on Form 1040 line 1a, in parentheses (line-8s::b01) | (12,600) |
| Sch 1 lines 8t, 8u | the W-2 pension and the inmate wages (line-8t::b01, line-8u::b01) | 9,500; 1,850 |
| Sch 1 line 9 | 1,375 + 3,200 + 15,000 + 2,800 + 9,500 + 1,850 + 640 − 12,600 | 21,765 |
| Sch 1 line 10 | 550 + 4,200 + 21,765 | 26,515 |
| Sch 1 line 24b | the camper's expenses, not above line 8l (line-24b::b01) | 1,150 |
| Sch 1 line 24c | AGI with the medals is not over $1,000,000 (line-8m::b01) | 15,000 |
| Sch 1 line 24g | as stated (line-24g::b01) | 2,000 |
| Sch 1 line 24k | box 11 code A (irs-1041k1-inst-2025::sec::box-11-code-a-excess-deductions-on::b01) | 1,900 |
| Sch 1 lines 25, 26 | 1,150 + 15,000 + 2,000 + 1,900 | 20,050 |
| 1040 lines 1a, 1z | 75,350 of W-2 box 1, less 9,500 and 1,850 (line-1a::b01, b02) | 64,000 |
| 1040 lines 8, 9 | Schedule 1 line 10; 64,000 + 26,515 | 26,515; 90,515 |
| 1040 lines 10, 11 | Schedule 1 line 26; 90,515 − 20,050 | 20,050; 70,465 |
| 1040 lines 12e, 15 | single standard deduction; 70,465 − 15,750 | 15,750; 54,715 |
| 1040 line 16 | the tax table, 54,700 to 54,750, single: 1,192.50 + 4,386 + 22% × 6,250 = 6,953.50 | 6,954 |
| 1040 lines 25a, 25b, 25d | 6,100 + 1,900; 480 | 8,000; 480; 8,480 |
| 1040 lines 34, 35a | 8,480 − 6,954 | 1,526 |
