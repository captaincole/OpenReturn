# lanfear — the sole owner of a Dutch company and its foreign taxes (synthetic)

Lanfear Corvane is single and lives in Galveston, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She is a marine engineer (one W-2). She owns all the stock of Kestrel Marine Components B.V., a Dutch maker of marine parts whose books are in euros and whose year is the 2025 calendar year. It is a controlled foreign corporation and she is its only U.S. shareholder: Categories 4 and 5a. So she completes all of Form 5471 and separate Schedule E with Schedule E-1. Its 2025 subpart F income reaches Schedule 1 line 8n. She takes the standard deduction. The return is federal only: Texas has no income tax.

Kestrel's taxes fall in two separate categories, so three Schedules E print: general (GEN), passive (PAS) and the TOTAL schedule (decision 5471-schedule-e-2). The general category has a Dutch corporate tax in euros, a Swiss withholding tax in francs on a distribution of earlier-taxed earnings, and a 2024 Panama tax in dollars that was suspended under section 909 and is unsuspended in 2025 (decision 5471-schedule-e-1). It is deemed to pay taxes on two distributions from its Swedish subsidiary (Section 2), and it has five taxes a credit is disallowed for (Part III). The passive category has a Dutch provisional tax paid in December 2024, before the year began, so it takes the rate of its payment date. Each tax and the earlier balances are her stated answers from Kestrel's records. The engine takes every rate from its tables: the IRS 2025 yearly average, or the Federal Reserve H.10 rate of the payment date.

Schedule E sends nothing to Form 1040: an individual claims no credit for a foreign corporation's taxes without a section 962 election. Schedule E-1 line 15 reduces columns (a) to (c) to zero, and line 12 takes off the taxes on the distribution to her.

The rest of Kestrel's Dutch profit is tested income: the income that Schedule E's Dutch tax of EUR 382,400 falls on. She owns the stock directly (Category 5a), so she attaches separate Schedule I-1 and figures her GILTI inclusion on Form 8992 and its Schedule A. Form 8992 Part II line 5 goes to Schedule 1 line 8o. The Dutch tax on it is above 18.9%, but no GILTI high-tax election is stated, so none applies.

Forms that file: Form 1040, Schedule 1, Form 5471, Schedule E (Form 5471) (three copies), Schedules H, I-1, J, M, P, Q and R (Form 5471), Form 8992 and Schedule A (Form 8992). The expected values cover the first copy of Schedule E (GEN); the unit tests (`tests/unit/federal/5471-schedule-e/form.test.ts`) check the PAS and TOTAL copies. The goldens also hold Schedule I-1, Schedule A and Form 8992.

## Schedule I-1: what the answers rest on

The company's books and Schedule E give every line; where they state too little, the plainest consistent amount is used (`corporation.ts`).

- Line 1, "Enter the CFC's gross income" (`irs-5471-inst-2025::sec::line-1-4::b01`): Schedule C line 10, EUR 2,520,000.
- Line 2b, "the CFC's gross income or loss taken into account in determining the CFC's subpart F income" (`::line-2b-2::b01`): the interest (EUR 96,000) and the gross of the sales income (EUR 176,368). Schedule I's subpart F income, $180,900, is EUR 160,277. The deductions that belong to it are the income tax that is not the tested group's (452,000 − 382,400) and the sales income's share of Schedule C lines 11 to 20 by gross profit.
- Line 5, "the deductions (including taxes) properly allocable to the amount on line 4" (`::line-5-4::b01`): the rest of lines 11 to 20, and the tested group's Dutch tax.
- Line 7, the taxes "properly attributable to the CFC's tested income group" (`::line-7-2::b01`): the Dutch tax that Schedule E puts in the tested group, EUR 382,400.
- Line 8 (QBAI): the scenario states no quarter closes. They are the Schedule F depreciable property less its depreciation (lines 8a and 8b), on a straight line, at the 0.886 average. The property also makes the sales income, so only its dual use ratio counts (`::line-8-2::b02`): 2,247,632 / 2,424,000.
- No interest is in tested income.

## What still waits

Schedules H, J, M, P, Q and R (Form 5471) wait for their answers. None sends an amount to Form 1040.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Bolivar Roads Shipwrights Inc | box 1 $142,000, box 2 $24,800 |
| Kestrel: categories, stock | 4 and 5a; 100% of 200,000 ordinary shares |
| Kestrel: Schedules C, F, G, I | `corporation.ts`; Schedule C line 19 EUR 1,936,000 (about the Dutch tax base of Schedule E) and line 21a EUR 452,000; Schedule I 1e $68,500, 1f $112,400 |
| Schedule E, GEN, Section 1 | NL EUR 382,400 (tested); SZ CHF 21,000, EUR 22,350 (951(a)(1)(A) PTEP); PM USD 7,500, EUR 6,800, unsuspended (subpart F) |
| Schedule E, GEN, Section 2 | Kestrel Nordic AB: 951a1A 450,000 of 1,200,000, $36,000; 951A 150,000 of 600,000, $22,000 |
| Schedule E, GEN, Part III | Kestrel: (d) 1,200, (f) 3,400, (g) 2,600, (h) 900; Kestrel Offshore C.V.: (e) 1,500 |
| Schedule E-1, GEN, stated | 1a (d) 7,500, (e)(viii) 2,100, (e)(x) 4,200; 1b (e)(x) 300; 2 (e)(viii) −150; 5 (c) 750; 7 (e)(x) 200; 11 (e)(iii) 1,000, (e)(x) −1,000; 12 (e)(x) −3,100 |
| Schedule E, PAS, Section 1 | NL EUR 24,000, paid 2024-12-16 before the year (subpart F) |
| Part II | No election |

## Hand check

Rates: EUR 0.886 and CHF 0.831 (IRS 2025 yearly average); EUR on 2024-12-16 is 1 / 1.0512 = 0.9513 (H.10).

| Line | Rule | Value |
| --- | --- | --- |
| Sch E GEN S1 line 1 (k), (l), (m) | 382,400 / 0.8860; same currency | 0.8860; 431,603; 382,400 |
| Sch E GEN S1 line 2 (k), (l), (m) | 21,000 / 0.8310; stated | 0.8310; 25,271; 22,350 |
| Sch E GEN S1 line 3 (k), (l), (m) | a dollar tax; stated | 1.0000; 7,500; 6,800 |
| Sch E GEN S1 line 5 | 431,603 + 25,271 + 7,500 | 464,374 |
| Sch E GEN S1 line 6 | 382,400 + 22,350 + 6,800 | 411,550 |
| Sch E GEN S2 line 1, 2 (i) | 450,000 / 1,200,000 × 36,000; 150,000 / 600,000 × 22,000 | 13,500; 5,500 |
| Sch E GEN S2 line 5 | 13,500 + 5,500 | 19,000 |
| Sch E GEN Part III (i) | 1,200 + 3,400 + 2,600 + 900; 1,500 | 8,100; 1,500 |
| Sch E GEN Part III line 3, 4 | 8,100 + 1,500; 9,600 / 0.886 | 9,600; 10,835 |
| E-1 1c (d), (e)(viii), (e)(x) | 1a + 1b | 7,500; 2,100; 4,500 |
| E-1 3a (a), (d) | the unsuspended Panama tax | 7,500; −7,500 |
| E-1 3b (d) | Part III (g) 2,600 / 0.886 | 2,935 |
| E-1 4 (b), (e)(x) | the other Section 1 taxes by group | 431,603; 25,271 |
| E-1 6 (e)(viii), (e)(x) | Section 2 (i) by PTEP group | 5,500; 13,500 |
| E-1 8 (a), (b), (c), (d) | lines 1c through 7 | 7,500; 431,603; 750; 2,935 |
| E-1 8 (e)(viii) | 2,100 − 150 + 5,500 | 7,450 |
| E-1 8 (e)(x) | 4,500 + 25,271 + 13,500 + 200 | 43,471 |
| E-1 13 (a), (b), (c) | line 8 (nothing on 9 to 12) | 7,500; 431,603; 750 |
| E-1 15 (a), (b), (c) | the opposite of line 13 | −7,500; −431,603; −750 |
| E-1 16 (d), (e)(iii), (e)(viii), (e)(x) | lines 8 through 12 | 2,935; 1,000; 7,450; 39,371 |
| Sch E PAS S1 line 1 (k), (l), line 5 | 24,000 / 0.9513 | 0.9513; 25,229; 25,229 |
| Sch E PAS E-1 13 (a), 15 (a) | line 4 (a) | 25,229; −25,229 |
| Sch E TOTAL S1 line 5, 6 | 464,374 + 25,229; 411,550 + 24,000 | 489,603; 435,550 |
| Sch E TOTAL E-1 8 (a) | 7,500 + 25,229 | 32,729 |
| Sch I-1 line 1, 2b, 4 | 3,924,000 − 1,500,000 + 96,000; 96,000 + 176,368; 2,520,000 − 272,368 | 2,520,000; 272,368; 2,247,632 |
| Sch I-1 line 5 | 584,000 − 42,491 + 382,400 | 923,909 |
| Sch I-1 line 6 | 2,247,632 − 923,909; ÷ 0.886 (IRS 2025 average) = 1,494,044.02 | €1,323,723; $1,494,044 |
| Sch I-1 line 7 | 382,400 ÷ 0.886 | $431,603 |
| Sch I-1 line 8 | (342,233 + 339,421 + 336,610 + 333,798) ÷ 4 = 338,015.50; ÷ 0.886 | €338,016; $381,508 |
| Sch A row 1 (c), (e), (g) | her 100% shares of lines 6 and 8 | 1,494,044; 1,494,044; 381,508 |
| 8992 Part I line 1, 3 | Sch A line 1 (e) | 1,494,044 |
| 8992 Part II line 2, 4 | 10% of 381,508; no interest | 38,151 |
| 8992 Part II line 5 | 1,494,044 − 38,151 | 1,455,893 |
| Sch A row 1 (k), (l) | 1.0000 × 1,455,893 | 1,455,893 |
| Schedule 1 line 8n | Sch I 1e + 1f = 68,500 + 112,400 | 180,900 |
| Schedule 1 line 8o | Form 8992 Part II line 5 | 1,455,893 |
| Schedule 1 line 9, 10 | 180,900 + 1,455,893 | 1,636,793 |
| 1040 line 1a, 1z | W-2 box 1 | 142,000 |
| 1040 line 8 | Schedule 1 line 10 | 1,636,793 |
| 1040 line 9, 11a | 142,000 + 1,636,793 | 1,778,793 |
| 1040 line 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 1,778,793 − 15,750 | 1,763,043 |
| 1040 line 16 | single rates: 188,769.75 + (1,763,043 − 626,350) × 37% = 609,346.16 | 609,346 |
| 1040 line 22, 24 | no credits | 609,346 |
| 1040 line 25a, 33 | W-2 box 2 | 24,800 |
| 1040 line 37 | 609,346 − 24,800 | 584,546 |

Blank by rule on the GEN copy: E-1 lines 3b (a) to (c), 9 and 10 (no U.S. corporate shareholder is deemed to pay a tax) and the boxes with nothing stated. The rendered Schedule E (all three copies) was read page by page: every value sits in its box. So were Schedule I-1, Schedule A and Form 8992.
