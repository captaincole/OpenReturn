# coiren — an S corporation loss that reaches three loans (synthetic)

Coiren Dalmere is single and lives in Austin, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against Form 7203 and its instructions, then locked (`verification: "unverified"`).

Coiren owns all of Shadar Bindery, Inc., an S corporation, and runs it full time. It pays her a W-2 salary. Its 2025 K-1 shows a large ordinary loss, interest, dividends, a net long-term capital loss, a cash gift to a 60% charity, tax-exempt interest, nondeductible expenses, a cash distribution and a $6,000 repayment of one of her loans. Her 2024 form carried a $4,000 ordinary loss. She has three loans to the company: a note at its full basis (the one partly repaid), a note whose basis earlier losses reduced, and an open account she added to this year. The losses are more than her stock basis, so Form 7203 takes the rest from the loans' basis, in proportion to each loan's basis, and carries the last $1,750 to 2026. The return is federal only: Texas has no income tax.

The scenario covers every Form 7203 part: item D(5) with its text, lines 3m and 13 (the owner's stated other increases and decreases), Part II with three columns and the total, line 25 and Section C for a repayment at full basis (no gain), and Part III columns (a) to (e). Lines the scenario cannot show together, because one excludes the other (a restoration of loan basis needs a net increase, and then the stock basis covers the losses), are in `tests/unit/federal/7203/`.

Forms that file: Form 1040, Schedules 1, D and E, Forms 7203, 8995 and 172. Form 172 files because the return has a business loss; its line 1 is positive, so there is no NOL and its other lines stay blank. Coiren takes the standard deduction, so the allowed charitable gift reaches no line.

One made input document: `docs/01-schedule-k1-shadar-bindery.pdf`, Coiren's Schedule K-1 (Form 1120-S) with the box 17 code V statement, from `generate-docs.ts` with the same fact object `facts.ts` uses. The W-2 has no PDF. The holding answers (basis, loans, the carried loss, the other adjustments) are on no K-1: they come from her 2024 Form 7203 and the company's ledger.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Shadar Bindery, Inc. | box 1, 3 and 5 $90,000; box 2 $11,000 |
| Schedule K-1 (Form 1120-S), Shadar Bindery, Inc. | box 1 −$48,000; box 4 $600; box 5a $400; box 5b $300; box 8a −$2,000; box 12 code A $1,500; box 16 code A $200, code C $700, code D $5,000, code E $6,000; box 17 code V: QBI −$48,000, W-2 wages $90,000 |
| Holding answers (`k1.holding.shadar-bindery`) | material participation; all at risk; stock basis at the start $30,000; capital contributed $5,000; acquired "other"; carried ordinary loss $4,000, all QBI |
| Form 7203 answers (`stock_basis.k1.s_corporation.shadar-bindery`) | how acquired: LLC interest converted to stock; no 1.1367-1(g) election; other increases $250, other decreases $400; loans below |
| Loans | note 1: balance $20,000, basis $20,000, repaid $6,000; note 2: balance $10,000, basis $4,000; open account: balance $3,000, basis $3,000, advanced $2,000 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 7203 item D(5) | "check “Other” and enter the method" (irs-7203-inst-2025::sec::item-d::b01) | checked; LLC interest converted to stock |
| 7203 lines 1, 2 | the start; the contribution (::line-1::b01, ::line-2::b01) | 30,000; 5,000 |
| 7203 lines 3d, 3e, 3k, 3m, 4 | box 4; box 5a; box 16 code A (::line-3k::b01); stated; 600 + 400 + 200 + 250 | 600; 400; 200; 250; 1,450 |
| 7203 lines 5, 6, 7 | 30,000 + 5,000 + 1,450; box 16 code D (::line-6::b01); 36,450 − 5,000 | 36,450; 5,000; 31,450 |
| 7203 lines 8a, 9, 10 | box 16 code C (::line-8a::b01); 31,450 − 700 | 700; 700; 30,750 |
| 7203 line 47 (a), (b) | 48,000 + 2,000 + 1,500; the carried 4,000 (::part-iii::b01) | 51,500; 4,000 |
| 7203 column (c) | 30,750 over 48,000, 4,000, 2,000 and 1,500 (55,500), each running total rounded (::part-iii::b02): 26,595, 2,216, 1,108, 831 | line 35 28,811; 38 1,108; 42 831; 47 30,750 |
| 7203 lines 11, 13, 14, 15 | line 47 (c); stated; 30,750 + 400; 30,750 − 31,150 below 0 | 30,750; 400; 31,150; 0 |
| 7203 lines 16 to 20 | each loan; the open account's advance on line 17 (::line-17::b01); line 19 the note's principal (::line-19::b01) | 20,000/10,000/3,000 (33,000); 17: 2,000; 18: 20,000/10,000/5,000 (35,000); 19: 6,000; 20: 14,000/10,000/5,000 (29,000) |
| 7203 lines 21 to 24 | basis at the start; line 17; no net increase (1,450 − 5,000 − 700 − 400 − 55,500 is below 0, ::line-4::b01) | 21: 20,000/4,000/3,000 (27,000); 22: 2,000; 23 blank; 24: 20,000/4,000/5,000 (29,000) |
| 7203 lines 25, 26, 27 | 20,000 / 20,000; 1.0000 × 6,000; 24 − 26 | 1.0000; 6,000; 14,000/4,000/5,000 (23,000) |
| 7203 lines 28, 29 | 700 is less than line 7: nothing above stock basis (::line-28::b01) | 28 blank; 29 = 27 |
| 7203 column (d) | 55,500 − 30,750 = 24,750 is more than 23,000: each row's share of 23,000 (::part-iii::b02): 19,892, 1,657, 829, 622 | line 35 21,549; 38 829; 42 622; 47 23,000 |
| 7203 lines 30, 31 | line 47 (d), each loan's share by its line 29 (::line-30::b01) | 14,000/4,000/5,000 (23,000); 0 |
| 7203 lines 32, 33, 34 | line 19; line 26; the difference (::line-34::b01) | 6,000; 6,000; 0 |
| 7203 column (e) | (a) + (b) − (c) − (d) (::part-iii::b03) | 1,640; 63; 47; 1,750 |
| Sch E line 28 rows A and B (i) | this year's allowed loss 26,595 + 19,892; the carried loss allowed, a "PYA" row 2,216 + 1,657 | 46,487; 3,873 |
| Sch E lines 29b, 31, 32, 41 | 46,487 + 3,873 | 50,360; −50,360 |
| Sch D lines 12, 15, 16, 21 | the allowed long-term loss 1,108 + 829 | −1,937; 1,937 |
| Sch 1 lines 5, 10 | Schedule E line 41 | −50,360 |
| 1040 lines 1a, 2a, 2b, 3a, 3b, 7a | W-2; box 16 code A; box 4; box 5b; box 5a; Schedule D | 90,000; 200; 600; 300; 400; −1,937 |
| 1040 lines 8, 9, 11a, 12e, 15 | 90,000 + 600 + 400 − 1,937 − 50,360; the 2025 single standard deduction | −50,360; 38,703; 38,703; 15,750; 22,953 |
| 8995 lines 1(c), 3, 16 | −48,000 × 46,487 / 48,000; the carried QBI loss 3,873 allowed; the loss carried to 2026 | −46,487; 3,873; 50,360 |
| 172 line 1 | Form 1040 line 11 less line 14: 38,703 − 15,750 | 22,953 |
| 1040 line 16 | the qualified dividends worksheet: 22,653 by the Tax Table (22,650 to 22,700) and 300 at 0% | 2,483 |
| 1040 lines 25a, 33, 34 | W-2 box 2; 11,000 − 2,483 | 11,000; 11,000; 8,517 |

Excess business loss: the allowed business loss $50,360 is less than $313,000, so Form 461 is not needed.
