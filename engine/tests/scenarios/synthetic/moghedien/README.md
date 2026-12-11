# moghedien — the owner of two foreign companies (synthetic)

Moghedien Ashgrove is single and lives in Seattle, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She is an optical engineer (one W-2). She owns all the stock of two companies, so she is in Categories 4 and 5a for each:

- **Kestrel Instruments Pte. Ltd.**, a Singapore instrument wholesaler, books in Singapore dollars. It has tested income. It rents out a warehouse in Tacoma (effectively connected income, on its own U.S. return), resells lenses it buys from Brightwater (subpart F income), and earns royalties in Japan that are taxed above 18.9% (the high-tax exception). It lent money to Brightwater.
- **Brightwater Lens Works Ltd**, an English lens maker, books in pounds. It has a tested loss. Its interest income from UK government bonds is passive category income.

So she files two Forms 5471 and two Schedules I-1. Each Schedule I-1 uses the IRS yearly average for 2025: SGD 1.307 and GBP 0.759 (decision 5471-schedule-i-1-1). Kestrel's subpart F income reaches Schedule 1 line 8n through Form 5471 Schedule I. As a Category 5a filer she is a U.S. shareholder who owns the stock of each CFC, so she files Form 8992 and its Schedule A, and the GILTI inclusion reaches Schedule 1 line 8o. Schedule A reads each company's name, EIN or reference ID and line 6 from its Form 5471 and Schedule I-1; she states only her pro rata shares (`cfc_tested_item.<slug>`). She owns all the stock all year, so each share is 100% of the Schedule I-1 dollars. The return is federal only: Washington has no income tax. She takes the standard deduction.

Every amount of the companies is her stated answer, from their books and her adviser's work papers. The Schedule C and F dollars are stated (decision 5471-1). No input documents: Schedule I-1 and Schedule A (Form 8992) have none.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Lakeshore Photonics Inc | box 1 $148,000, box 2 $24,600 |
| Kestrel Schedule I-1 (SGD) | gross income 2,860,000; exclusions 120,000, 210,000, 95,000; deductions 1,965,000; taxes 79,900; quarter closes 1,240,000, 1,212,000, 1,288,000, 1,260,000; interest expense 64,000; interest income 18,500 |
| Brightwater Schedule I-1 (GBP) | gross income 410,000; deductions 525,000; quarter closes 300,000, 320,000, 340,000, 360,000; interest expense 45,000; interest income 3,200 |
| Kestrel Schedule I | 1f $114,767 |
| Kestrel shares (Schedule A) | 100%: tested income $359,602, QBAI $956,389, interest income $14,155, interest expense $48,967 |
| Brightwater shares (Schedule A) | 100%: tested loss $151,515, tested loss QBAI amount $43,478, interest income $4,216, interest expense $15,810 |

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

## Hand check, Schedule A (Form 8992) and Form 8992

| Line | Rule | Value |
| --- | --- | --- |
| Schedule A row 1 (c), (e) | Kestrel line 6; 100% | 359,602; 359,602 |
| Schedule A row 1 (g), (i), (j) | Kestrel lines 8, 10c, 9d; 100% | 956,389; 14,155; 48,967 |
| Schedule A row 2 (d), (f) | Brightwater line 6, a loss; 100% | (151,515); (151,515) |
| Schedule A row 2 (h), (i), (j) | Brightwater lines 9c, 10c, 9d; 100% | (43,478); 4,216; 15,810 |
| Schedule A line 1 (i), (j) | 14,155 + 4,216; 48,967 + 15,810 | 18,371; 64,777 |
| Schedule A (k), (l) | 359,602 ÷ 359,602; 1.0000 × Form 8992 line 5 | 1.0000; 158,854 |
| 8992 Part I lines 1, 2, 3 | Schedule A line 1 (e); (f); 1 − 2 | 359,602; 151,515; 208,087 |
| 8992 Part II line 1 | Part I line 3 | 208,087 |
| 8992 Part II line 2 | 10% × 956,389 = 95,638.90 | 95,639 |
| 8992 Part II lines 3a, 3b, 3c | Schedule A line 1 (j); (i); 3a − 3b | 64,777; 18,371; 46,406 |
| 8992 Part II line 4 | 95,639 − 46,406 | 49,233 |
| 8992 Part II line 5 | 208,087 − 49,233 | 158,854 |

## Hand check, the return

| Line | Rule | Value |
| --- | --- | --- |
| Schedule 1 line 8n | Kestrel Schedule I 1f | 114,767 |
| Schedule 1 line 8o | Form 8992 Part II line 5 | 158,854 |
| Schedule 1 lines 9, 10 | 114,767 + 158,854 | 273,621 |
| 1040 line 9, 11a | 148,000 + 273,621 | 421,621 |
| 1040 line 15 | 421,621 − 15,750 | 405,871 |
| 1040 line 16 | single rates: 57,231.00 + (405,871 − 250,525) × 35% = 111,602.10 | 111,602 |
| 1040 line 37 | 111,602 − 24,600 | 87,002 |

The goldens hold copy 1 of each form. The full render (both copies) was read page by page: every value sits in its box. The unit tests check copy 2 (`tests/unit/federal/5471-schedule-i-1/form.test.ts`).

## Form 8990 of each company

Each company has interest expense, so each files its own Form 8990 with its Form 5471 (law audit 8990-F4). Kestrel's lines are stated from its accounts in Singapore dollars: interest 64,000 (lines 1 and 8), tentative taxable income 765,000, depreciation 150,000, business interest income 18,500 (lines 18 and 23). Its limit allows all of the interest. Brightwater's Form 8990 waits on purpose: its accounts show a loss, so a stand-alone limit would disallow most of its 45,000 of interest, but Schedule G question 15 answers "No" and Schedule I-1 deducts all of it. The return keeps `foreign_corporation.brightwater-lens-works.form_8990` as an open question until the author settles which answer is right.
