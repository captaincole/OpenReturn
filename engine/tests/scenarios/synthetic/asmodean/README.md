# asmodean — the sole owner of a German ceramics company (synthetic)

Asmodean Quillfeather is single and lives in Reno, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

He works for a Reno design studio (one W-2). In 2021 he bought all the stock of Brennholz Keramik GmbH, a German ceramics maker whose books are in euros and follow U.S. GAAP. It is a controlled foreign corporation and he is its only U.S. shareholder: Categories 4 and 5a. So he completes all six pages of Form 5471 and separate Schedule H. Its passive income is foreign personal holding company income on Schedule I line 1e. It has small earnings from two sanctioned countries (section 901(j)). He takes the standard deduction. The return is federal only: Nevada has no income tax.

The Schedule C, F and I amounts and the Schedule H adjustments are his stated answers from the company's accounts and his adviser's work. Schedule H line 1 is read from Schedule C line 22; the engine figures the totals, the general category and the translation.

Forms that file: Form 1040, Schedule 1, Form 5471, Schedule H (Form 5471). Schedule H sends nothing to Form 1040.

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
| Schedule 1 line 8n, 9, 10 | Sch I line 1e | 9,520 |
| 1040 line 1a, 1z | W-2 box 1 | 148,000 |
| 1040 line 9, 11a | 148,000 + 9,520 | 157,520 |
| 1040 line 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 157,520 − 15,750 | 141,770 |
| 1040 line 16 | 1,192.50 + 4,386 + 12,072.50 + (141,770 − 103,350) × 24% = 26,871.80 | 26,872 |
| 1040 line 25a, 33 | W-2 box 2 | 24,500 |
| 1040 line 37 | 26,872 − 24,500 | 2,372 |

The rendered Schedule H was read: every value sits in its box.
