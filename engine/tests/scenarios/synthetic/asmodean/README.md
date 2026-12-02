# asmodean — the sole owner of a German ceramics company (synthetic)

Asmodean Quillfeather is single and lives in Reno, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

He works for a Reno design studio (one W-2). In 2021 he bought all the stock of Brennholz Keramik GmbH, a German ceramics maker whose books are in euros and follow U.S. GAAP. It is a controlled foreign corporation and he is its only U.S. shareholder: Categories 4 and 5a. So he completes all six pages of Form 5471 and separate Schedule H. Its passive income is foreign personal holding company income on Schedule I line 1e. It has small earnings from two sanctioned countries (section 901(j)). He takes the standard deduction. The return is federal only: Nevada has no income tax.

The Schedule C, F and I amounts and the Schedule H adjustments are his stated answers from the company's accounts and his adviser's work. Schedule H line 1 is read from Schedule C line 22; the engine figures the totals, the general category and the translation.

The company's active income is tested income. He owns its stock directly (Category 5a), so he attaches separate Schedule I-1 and figures his GILTI inclusion on Form 8992 and its Schedule A. Form 8992 Part II line 5 goes to Schedule 1 line 8o. Schedule H sends nothing to Form 1040.

Forms that file: Form 1040, Schedule 1, Form 5471, Schedules E, H, I-1, J, M, P, Q and R (Form 5471), Form 8992 and Schedule A (Form 8992). The goldens hold Schedule H, Form 5471, Schedule I-1, Schedule A, Form 8992, Schedule 1 and Form 1040.

## Schedule I-1: what the answers rest on

The company's books give every line; where they state too little, the plainest consistent amount is used (`corporation.ts`).

- Line 1, "Enter the CFC's gross income" (`irs-5471-inst-2025::sec::line-1-4::b01`): Schedule C line 10, EUR 334,000.
- Line 2b, "the CFC's gross income or loss taken into account in determining the CFC's subpart F income" (`::line-2b-2::b01`): the dividends, interest, royalties and net currency gain behind Schedule I line 1e, EUR 12,200.
- Line 5, "the deductions (including taxes) properly allocable to the amount on line 4" (`::line-5-4::b01`): Schedule C lines 11 to 21a, less the EUR 3,765 that belongs to the passive income (Schedule I line 1e, $9,520, is EUR 8,435). The deferred tax of line 21b is a book entry, not a deduction. The amounts follow the books (U.S. GAAP), not a separate tax computation.
- Line 7, the taxes "properly attributable to the CFC's tested income group" (`::line-7-2::b01`): line 21a less the passive income's share by gross income (33,000 × 12,200 / 334,000 = 1,205).
- Line 8 (QBAI): the scenario states no quarter closes. They are the Schedule F depreciable property less its depreciation (lines 8a and 8b; $230,000 at the start, $227,140 at the end), on a straight line, at the 0.886 average. Land and the clay pit (depletion) are not depreciable property.
- Line 9a: Schedule C line 13, EUR 5,400. His interest income is in line 2b, so lines 10a and 10c are 0. No high-tax election.

## What still waits

Schedules E, J, M, P, Q and R (Form 5471) wait for their answers. None sends an amount to Form 1040. Section 952(a)(5) makes income from a section 901(j) country subpart F income; Schedule I states none (line 1h), so the EUR 1,950 of Schedule H line 5c(iii) stays in tested income. A person decides whether Schedule I should carry it.

## What it covers

- Schedule H line 1 from Schedule C line 22 in euros.
- All nine adjustment lines, in both columns (three net subtractions).
- The split of line 5c: general, passive and two section 901(j) countries.
- Line 5d at the simple average of the 2025 H.10 euro rates (decision 5471-schedule-h-1).
- Not covered here (unit tests): DASTM (line 5b), a dollar corporation, foreign book income, rows (C) and (D).

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 5471 Sch C 22 (EUR) | 19 (132,000) − 21a (33,000) − 21b (2,500) | 96,500 |
| Sch H 1 | Schedule C line 22, functional currency | 96,500 |
| Sch H 2a, 2f, 2h | net subtractions | 2,800; 1,900; 1,200 |
| Sch H 2b to 2e, 2g, 2i | net additions | 4,600; 450; 3,000; 5,000; 2,500; 750 |
| Sch H 3 | 4,600 + 450 + 3,000 + 5,000 + 2,500 + 750 | 16,300 |
| Sch H 4 | 2,800 + 1,900 + 1,200 | 5,900 |
| Sch H 5a, 5c | 96,500 + 16,300 − 5,900; no DASTM | 106,900 |
| Sch H 5c(ii) | stated | 8,400 |
| Sch H 5c(iii)(A), (B) | stated: SY, IR | 1,300; 650 |
| Sch H 5c(i) | 106,900 − 8,400 − 1,300 − 650 | 96,550 |
| Sch H 5e | mean of 250 H.10 business days of 2025 (dollars per euro inverted), four places | 0.8862 |
| Sch H 5d | 106,900 / 0.8862 = 120,627.40 | 120,627 |
| Sch I-1 line 1, 2b, 3, 4 | Schedule C line 10; 1,500 + 4,200 + 6,000 + 500; 334,000 − 12,200 | 334,000; 12,200; 12,200; 321,800 |
| Sch I-1 line 5 | 202,000 + 33,000 − (12,200 − 8,435) | 231,235 |
| Sch I-1 line 6 | 321,800 − 231,235; ÷ 0.886 (IRS 2025 average, decision 5471-schedule-i-1-1) = 102,217.83 | €90,565; $102,218 |
| Sch I-1 line 7 | 33,000 − 1,205; ÷ 0.886 | €31,795; $35,886 |
| Sch I-1 line 8 | (203,147 + 202,513 + 201,880 + 201,246) ÷ 4 = 202,196.50; ÷ 0.886 | €202,197; $228,213 |
| Sch I-1 line 9a, 9d | Schedule C line 13; ÷ 0.886 | €5,400; $6,095 |
| Sch A row 1 (c), (e), (g), (j) | his 100% shares of lines 6, 8 and 9d | 102,218; 102,218; 228,213; 6,095 |
| 8992 Part I line 1, 3; Part II line 1 | Sch A line 1 (e) | 102,218 |
| 8992 Part II line 2 | 10% of 228,213 | 22,821 |
| 8992 Part II line 3a, 3c | Sch A line 1 (j); 6,095 − 0 | 6,095 |
| 8992 Part II line 4 | 22,821 − 6,095 | 16,726 |
| 8992 Part II line 5 | 102,218 − 16,726 | 85,492 |
| Sch A row 1 (k), (l) | 102,218 ÷ 102,218; 1.0000 × 85,492 | 1.0000; 85,492 |
| Schedule 1 line 8n | Sch I line 1e | 9,520 |
| Schedule 1 line 8o | Form 8992 Part II line 5 | 85,492 |
| Schedule 1 line 9, 10 | 9,520 + 85,492 | 95,012 |
| 1040 line 1a, 1z | W-2 box 1 | 148,000 |
| 1040 line 8 | Schedule 1 line 10 | 95,012 |
| 1040 line 9, 11a | 148,000 + 95,012 | 243,012 |
| 1040 line 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 243,012 − 15,750 | 227,262 |
| 1040 line 16 | 1,192.50 + 4,386 + 12,072.50 + 22,548 + (227,262 − 197,300) × 32% = 49,786.84 | 49,787 |
| 1040 line 25a, 33 | W-2 box 2 | 24,500 |
| 1040 line 37 | 49,787 − 24,500 | 25,287 |

The rendered Schedule H, Schedule I-1, Schedule A and Form 8992 were read: every value sits in its box.
