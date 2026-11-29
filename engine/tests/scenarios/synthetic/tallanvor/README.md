# tallanvor — a director who crossed 10% of a Portuguese company (synthetic)

Tallanvor Brenwick is single and lives in Tampa, Florida. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

He is an architect (one W-2). He is a director of Ribeira Azulejaria Lda, a Portuguese tile maker whose books are in euros. He held 5% of it. In March 2025 he bought 6% more and crossed 10%: Category 3. In October his cousin, a U.S. citizen, bought an additional 10%; as a director he reports it: Category 2. U.S. persons hold about 35%, so it is not a controlled foreign corporation. He files Form 5471 (page 1, Schedules A, B, C, F and G) and separate Schedule O with both parts (`irs-5471-inst-2025::sec::schedule-o::b01`). He takes the standard deduction. The return is federal only: Florida has no income tax.

Schedule O shows:

- Part I: his own first 10% acquisition, and his cousin's original (2021) and additional (2025) 10% acquisitions.
- Section A: his latest return, Form 1040, e-filed, and his last section 6046 return (2022).
- Section B: three U.S. officers and directors, every box used.
- Section C: two purchases (one in euros, converted at the H.10 rate of its day; decision 5471-schedule-o-1) and a purchase by his own U.S. corporation, owned constructively (section 958(b)).
- Section D: a gift of shares to his daughter, "-0-" received, as the instructions' example (`::section-d-disposition-of-stock::b02`). A gift is not a sale, so nothing reaches Form 8949.
- Section E: the May 2025 reorganization, a foreign transferor (in euros) and his cousin (cash, with basis).
- Section F item (b): the 2023 reorganization; May 2025 is in Section E and 2020 is more than 4 years back.

No input documents: Form 5471 and Schedule O have none. Schedule O sends no amount to Form 1040.

Forms that file: Form 1040, Form 5471, Schedule O (Form 5471).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Gulfstream Design Partners LLC | box 1 $148,000, box 2 $24,600 |
| Ribeira: categories, stock | 2 and 3; 1,000,000 shares at the start, 1,100,000 at the end |
| Section C row 1 | 60,000 shares for EUR 84,000 on 2025-03-14 |
| Section C row 2 | 40,000 shares for $61,500 on 2025-09-22 |
| Section C row 3 | 8,000 shares (constructive) for $12,400 on 2025-11-03 |
| Section D row 1 | gift of 10,000 shares on 2025-12-15 |
| Section E | kiln plant, EUR 450,000 on 2025-05-15; cash $14,000, basis $14,000 |
| Reorganization dates | 2025-05-15, 2023-02-01, 2020-07-01 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Sch O header | Form 5471's filer, corporation and item 1b(2) | Tallanvor Brenwick, 400-00-6046, Ribeira Azulejaria Lda, RIBEIRA2019 |
| Sch O Part I row 1 (d) | first 10% on 2025-03-14 | 03/14/2025 |
| Sch O Part I row 2 (d), (e) | cousin: original, additional | 08/09/2021, 10/01/2025 |
| Sch O Section A (b)(3) | e-filed return | e-filed |
| Sch O Section C row 1 (f) | 84,000 × 1.0872 (H.10, 2025-03-14) = 91,324.80 | 91,325 |
| Sch O Section C row 2 (f) | stated dollars | 61,500 |
| Sch O Section C row 3 (e)(3), (f) | constructive shares; stated dollars | 8,000; 12,400 |
| Sch O Section D row 1 (e)(1), (f) | gift | 10,000; -0- |
| Sch O Section E row 1 (d)(2) | 450,000 × 1.1189 (H.10, 2025-05-15) = 503,505 | 503,505 |
| Sch O Section E row 2 (d)(2), (d)(3) | stated dollars | 14,000; 14,000 |
| Sch O Section F (b) | most recent in 4 years, not in Section E | 02/01/2023 |
| 5471 item C | direct, indirect and constructive voting stock: (140,000 + 8,000) / 1,100,000 | 13.45% |
| 5471 Sch C 22 (EUR; USD) | 1a − 2 + 5 − 11 − 14 − 17 − 21a | 175,000; 189,350 |
| 5471 Sch F 14 = 24 (a); (b) | the balance sheet | 1,850,000; 2,399,910 |
| 1040 line 1a, 9, 11a | W-2 box 1 | 148,000 |
| 1040 line 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 148,000 − 15,750 | 132,250 |
| 1040 line 16 | single rates: 17,651 + (132,250 − 103,350) × 24% = 24,587 | 24,587 |
| 1040 line 25a, 33 | W-2 box 2 | 24,600 |
| 1040 line 34, 35a | 24,600 − 24,587 | 13 |

The rendered Schedule O was read page by page: every value sits in its box. The Section B SSNs print without dashes: the box is narrower than the formatted number.
