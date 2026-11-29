# nesune — a made-up couple who contribute property to a partnership (synthetic)

Nesune and Teodor Valdane are married and file jointly. They live in Bellevue, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Each spouse has one W-2. In 2025 Nesune made two contributions to Corvane Photonics Partners LP, a partnership with a related foreign partner whose tax year ends June 30:

- March 14, 2025: a patent, under the gain deferral method. No gain is recognized. Form 8838-P, copy 1: line 1a, both parts.
- October 6, 2025: lab equipment, with its gain recognized. It falls in the partnership year that ends June 30, 2026, the year after the patent's. Form 8838-P, copy 2: line 1b. The gain is on Form 4797, as a sale at the equipment's fair market value.

They take the standard deduction. The return is federal only: Washington has no income tax. The rules are tested in `tests/unit/federal/8838-p/`.

Forms that file: Form 1040, Schedule 1, Schedule D, Form 4797, Form 8838-P (two copies).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Larkspur Optics (Nesune) | box 1 $140,000, box 2 $21,000 |
| W-2, Sammamish Valley School District (Teodor) | box 1 $52,000, box 2 $4,800 |
| Contribution 1 (stated) | 2025-03-14, patent, gain deferral method, partnership year end 06-30 |
| Contribution 2 (stated) | 2025-10-06, lab equipment, gain recognized |
| Equipment (stated, Form 4797) | value $48,000, cost $40,000, depreciation $28,000, bought 2021-05-03 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8838-P header | both names; taxpayer SSN; spouse SSN; street with apartment | Nesune Valdane & Teodor Valdane; 400-00-8838; 400-00-8839; 2210 Cedar Hollow Lane Apt 3B |
| Copy 1, line 1a, gain deferral | year that includes 2025-03-14 closes 12/31/2025; + 96 months | 12/31/2025; 12/31/2033 |
| Copy 1, line 1a, allocation | partnership year ending 6/30/2025 ends within 2025; + 72 months | 12/31/2025; 12/31/2031 |
| Copy 1, line 1b | no recognized gain | blank |
| Copy 1, line 5a, 5b, 5c | stated answers | 03/14/2025; the patent (gain deferral method applied); Corvane Photonics Partners LP, 00-0008838 |
| Copy 2, line 1a | no gain deferral property | blank |
| Copy 2, line 1b | year that includes 2025-10-06 closes 12/31/2025; + 60 months | 12/31/2025; 12/31/2030 |
| Copy 2, line 5a, 5b | stated answers | 10/06/2025; the lab equipment (gain deferral method not applied) |
| 4797 lines 20–24 | 48,000 − (40,000 − 28,000) | 36,000 |
| 4797 line 25b, 31, 13 | smaller of 36,000 and 28,000 | 28,000 |
| 4797 line 32, 6, 7 | 36,000 − 28,000 | 8,000 |
| Schedule D line 11, 15, 16 | 4797 line 7 | 8,000 |
| Schedule 1 line 4, 10 | 4797 line 18b | 28,000 |
| 1040 line 1a, 1z | 140,000 + 52,000 | 192,000 |
| 1040 line 7a, 8 | Schedule D line 16; Schedule 1 line 10 | 8,000; 28,000 |
| 1040 line 9, 11a | 192,000 + 8,000 + 28,000 | 228,000 |
| 1040 line 12e, 15 | joint standard deduction; 228,000 − 31,500 | 31,500; 196,500 |
| 1040 line 16 | 188,500 ordinary by the 2025 joint rates (31,298) + 8,000 × 15% | 32,498 |
| 1040 line 24 | line 16 | 32,498 |
| 1040 line 25a, 33 | 21,000 + 4,800 | 25,800 |
| 1040 line 37 | 32,498 − 25,800 | 6,698 |
