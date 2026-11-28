# doesine — a photographer with two electric vehicle chargers, one Schedule A each (synthetic)

Doesine Tallmoor is single and lives in Spokane, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against Schedule A (Form 8911), Form 8911 and their instructions, then locked (`verification: "unverified"`).

Doesine is a hospital pharmacist (one W-2). She also runs a photography studio (Schedule C) and drives an electric van to shoots. In 2025 two chargers went into service, each with one port and each in an eligible census tract:

- A Level 2 charger in her home garage. The van charges there for studio work 40% of the time. The charger has a business part (6%: the project does not meet the PWA requirements) and a personal part (30%, at the $1,000 limit for one item).
- A DC fast charger in the studio's lot, used only for the business. Work began on December 5, 2022, before January 29, 2023, so line 13 is "Yes" with no PWA test, and the rate is 30%.

She takes the standard deduction. The return is federal only: Washington has no income tax.

The scenario covers:

- Schedule A (Form 8911), two copies. The first fills every line from 8 to 21 but line 11 (no section 179 deduction), with line 13 "No" and line 17 "Yes". The second stops at line 16. The golden PDF holds the first copy; the unit tests read the second.
- Form 8911 item A and lines 1, 3 and 4 from the schedules, and Part II with the tentative minimum tax.
- Form 3800 Part III line 1s and Schedule 3 line 6a (the business part), Schedule 3 line 6j (the personal part).

The chargers' depreciation is not on Schedule C: the engine does not yet reduce the basis by the credit (Schedule A QUESTIONS.md, "Proposals for a discussion").

Forms that file: Form 1040, Schedules 1, 2, 3, C and SE, Forms 3800, 6251, 8911, 8995, and Schedule A (Form 8911).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Inland Basin Health | box 1 $104,000, box 2 $17,500 |
| Studio (Schedule C), portrait and event photography | receipts $52,000; advertising $1,900; car and truck $3,100; insurance $1,450; rent $9,600; supplies $2,800; utilities $1,350 |
| Installer's invoice, home charger (`docs/01-invoice-home-charger.pdf`) | $6,250; work began 2025-05-12, working 2025-05-16 |
| Installer's invoice, studio charger (`docs/02-invoice-studio-charger.pdf`) | $21,400; work began 2022-12-05, working 2025-03-18 |
| Answers, home charger | address and coordinates, tract 53063002500, permit SPK-TEST-25-0512, 40% business use, no PWA, main home |
| Answers, studio charger | address and coordinates, tract 53063003500, permit SPK-TEST-22-1205, 100% business use |

The two invoices are made by `generate-docs.ts` with the generator of `pevara` (`documents/refuelingPropertyInvoice.ts`, compared there with three real invoices). The table lines and the tax are made up; the generator refuses them unless they add to the fact's cost.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Sch A home, lines 8, 9, 10 | cost; 40%; 6,250 × 40% | 6,250; 40; 2,500 |
| Sch A home, lines 11, 12 | no section 179; 2,500 − 0 | 0; 2,500 |
| Sch A home, lines 13, 14, 16 | No; 2,500 × 6%; under $100,000 | No; 150; 150 |
| Sch A home, lines 17, 18 | main home; 6,250 − 2,500 | Yes; 3,750 |
| Sch A home, lines 19, 21 | 3,750 × 30% = 1,125; the $1,000 limit | 1,125; 1,000 |
| Sch A studio, lines 8–12 | 100% business | 21,400; 100; 21,400; 0; 21,400 |
| Sch A studio, lines 13, 14, 16 | construction before 2023-01-29: Yes; 30% | Yes; 6,420; 6,420 |
| 8911 item A, lines 1, 3 | two schedules; 150 + 6,420; no K-1 | 2; 6,570; 6,570 |
| 8911 lines 4, 5 | line 21 of the home charger; 1040 line 16 | 1,000; 19,701 |
| 8911 lines 6c, 7 | no credits before it; 19,701 − 0 | 0; 19,701 |
| 8911 lines 8, 9, 10 | 6251 line 9; 19,701 − 10,281; smaller of 1,000 and 9,420 | 10,281; 9,420; 1,000 |
| 6251 lines 4, 5, 6, 7 | 111,892 + 15,750; single exemption; 39,542 × 26% | 127,642; 88,100; 39,542; 10,281 |
| 3800 lines 7, 10b, 11 | regular tax; Schedule 3 line 6j; 19,701 − 1,000 | 19,701; 1,000; 18,701 |
| 3800 lines 14, 16, 17 | TMT; 18,701 − 10,281; smaller of 6,570 and 8,420 | 10,281; 8,420; 6,570 |
| 3800 line 1s, line 38 | Form 8911 line 3 | 6,570; 6,570 |
| Schedule 3 lines 6a, 6j, 7, 8 | 3800 line 38; 8911 line 10; 6,570 + 1,000 | 6,570; 1,000; 7,570; 7,570 |
| Schedule C line 31 | 52,000 − 20,200 | 31,800 |
| Schedule SE lines 4a, 10, 11, 12, 13 | 31,800 × 92.35%; × 12.4%; × 2.9%; sum; half | 29,367; 3,642; 852; 4,494; 2,247 |
| 8995 lines 1i(c), 5, 14, 15 | 31,800 − 2,247; × 20%; 117,803 × 20%; smaller | 29,553; 5,911; 23,561; 5,911 |
| 1040 lines 9, 10, 11a | 104,000 + 31,800; Schedule 1 line 26 | 135,800; 2,247; 133,553 |
| 1040 lines 12e, 13a, 15 | single standard deduction; QBI; 133,553 − 21,661 | 15,750; 5,911; 111,892 |
| 1040 line 16 | 2025 single rates on 111,892 | 19,701 |
| 1040 lines 20, 22, 23, 24 | Schedule 3 line 8; 19,701 − 7,570; Schedule 2 line 21; 12,131 + 4,494 | 7,570; 12,131; 4,494; 16,625 |
| 1040 lines 25a, 33, 34, 35a | withheld; 17,500 − 16,625 | 17,500; 17,500; 875; 875 |
