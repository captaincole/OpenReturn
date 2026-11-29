# moghedien — the owner of two foreign companies (synthetic)

Moghedien Ashgrove is single and lives in Seattle, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She is an optical engineer (one W-2). She owns all the stock of two companies, so she is in Categories 4 and 5a for each:

- **Kestrel Instruments Pte. Ltd.**, a Singapore instrument wholesaler, books in Singapore dollars. It has tested income. It rents out a warehouse in Tacoma (effectively connected income, on its own U.S. return), resells lenses it buys from Brightwater (subpart F income), and earns royalties in Japan that are taxed above 18.9% (the high-tax exception). It lent money to Brightwater.
- **Brightwater Lens Works Ltd**, an English lens maker, books in pounds. It has a tested loss. Its interest income from UK government bonds is passive category income.

So she files two Forms 5471 and two Schedules I-1. Each Schedule I-1 uses the IRS yearly average for 2025: SGD 1.307 and GBP 0.759 (decision 5471-schedule-i-1-1). Kestrel's subpart F income reaches Schedule 1 line 8n through Form 5471 Schedule I. GILTI itself (Schedule 1 line 8o) is not on the return: Form 8992 has no rules yet, and line 8o is a named gap. The return is federal only: Washington has no income tax. She takes the standard deduction.

Every amount of the companies is her stated answer, from their books and her adviser's work papers. The Schedule C and F dollars are stated (decision 5471-1). No input documents: Schedule I-1 has none.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Lakeshore Photonics Inc | box 1 $148,000, box 2 $24,600 |
| Kestrel Schedule I-1 (SGD) | gross income 2,860,000; exclusions 120,000, 210,000, 95,000; deductions 1,965,000; taxes 79,900; quarter closes 1,240,000, 1,212,000, 1,288,000, 1,260,000; interest expense 64,000; interest income 18,500 |
| Brightwater Schedule I-1 (GBP) | gross income 410,000; deductions 525,000; quarter closes 300,000, 320,000, 340,000, 360,000; interest expense 45,000; interest income 3,200 |
| Kestrel Schedule I | 1f $114,767 |

## Hand check, Schedule I-1

| Line | Rule | Kestrel (SGD; USD) | Brightwater (GBP; USD) |
| --- | --- | --- | --- |
| Header code | PAS when line 6 has passive income, else GEN | GEN | PAS |
| 3 | 2a + 2b + 2c + 2d + 2e | 425,000 | 0 |
| 4 | 1 − 3 | 2,435,000 | 410,000 |
| 6 | 4 − 5; ÷ rate | 470,000; 359,602 | −115,000; −151,515 |
| 7 | taxes; 0 for a tested loss | 79,900; 61,132 | 0; 0 |
| 8 | quarter average; 0 for a tested loss | 1,250,000; 956,389 | 0; 0 |
| 9c | 10% of the QBAI of a tested loss CFC | 0 | 33,000 |
| 9d | 9a − (9b + 9c), not below 0 | 64,000; 48,967 | 12,000; 15,810 |
| 10c | 10a − 10b, not below 0 | 18,500; 14,155 | 3,200; 4,216 |
| Rate | IRS 2025 yearly average, four places | 1.3070 | 0.7590 |

## Hand check, the return

| Line | Rule | Value |
| --- | --- | --- |
| Schedule 1 line 8n | Kestrel Schedule I 1f | 114,767 |
| 1040 line 9, 11a | 148,000 + 114,767 | 262,767 |
| 1040 line 15 | 262,767 − 15,750 | 247,017 |
| 1040 line 16 | single rates: 40,199 + (247,017 − 197,300) × 32% = 56,108.44 | 56,108 |
| 1040 line 37 | 56,108 − 24,600 | 31,508 |

The goldens hold copy 1 of each form. The full render (both copies) was read page by page: every value sits in its box. The unit tests check copy 2 (`tests/unit/federal/5471-schedule-i-1/form.test.ts`).
