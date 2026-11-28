# aludra — a made-up small refiner (synthetic)

Aludra Senvarre is single and lives in Odessa, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`).

Aludra owns a small refinery (Schedule C). It processes crude oil for others under tolling contracts, so it holds no inventory. Its hydrotreater produced 1,000,000 gallons of low sulfur diesel fuel in 2025. The facility's qualified costs of 2003 to 2009 were $40,000,000, the IRS certified them, and the credits of earlier years used all but $40,000 of the limit. Aludra is also a limited partner in a refinery partnership, and she works more than 500 hours a year in its refinery, so she materially participates. Its Schedule K-1 (Form 1065) reports business income in box 1 and the same credit in box 15 code AI. She takes the standard deduction and paid four estimated tax payments. The return is federal only: Texas has no income tax.

The scenario fills lines 1 to 8 of Form 8896:

- Line 3 uses the instructions' own example: 165,000 barrels a day in 2002 gives 20%.
- Line 6 is line 5, the limit left, because it is smaller than line 2.
- Line 7 takes the K-1 credit, and line 8 goes to Form 3800 Part III line 1m.
- Schedule C line 22 (supplies) is the stated supplies less line 6 (section 280C(d)).
- Form 3800 lets $33,022 of the credit against the tax: the tentative minimum tax limits it. Part V carries $9,978 of the facility's credit to 2026.

Lines 9 and 10 are for cooperatives and stay blank. The facility's amounts are stated answers from the refinery's records: no information return reports them. A limited partner's share of box 1 is not self-employment income, so the K-1 prints no box 14. It also prints no section 199A statement, so the partnership adds no QBI.

Forms that file: Form 1040, Schedules 1, 2, 3, C, E and SE, Forms 8995-A, 8959, 6251, 3800 and 8896.

## Inputs

| Input | Amounts |
| --- | --- |
| Refinery (Schedule C), Senvarre Tolling Refinery | receipts $3,600,000; wages $1,400,000; supplies $620,000 (before the credit); utilities $480,000; repairs $210,000; taxes $140,000; insurance $95,000 |
| Facility records | 1,000,000 gallons; qualified costs $40,000,000; 2002 runs 165,000 barrels a day; prior credits $7,960,000; certified; under 1,500 refinery employees |
| K-1, Caprock Hydrotreating Partners LP (00-0008896) | box 1 $25,000; box 15 AI $3,000 |
| Estimated tax payments | 4 × $55,000 |

## Documents

The K-1 is a PDF in `docs/`, made by `generate-docs.ts` from the existing Schedule K-1 (Form 1065) generator.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8896 line 1 | gallons | 1,000,000 |
| 8896 line 2 | 1,000,000 × $0.05 | 50,000 |
| 8896 line 3 | 25% × (1 − 10,000 / 50,000) = 20%; × 40,000,000 | 8,000,000 |
| 8896 line 4 | prior credits | 7,960,000 |
| 8896 line 5 | 8,000,000 − 7,960,000 | 40,000 |
| 8896 line 6 | smaller of 40,000 and 50,000 | 40,000 |
| 8896 line 7 | K-1 code AI | 3,000 |
| 8896 line 8 | 40,000 + 3,000 | 43,000 |
| Schedule C line 22 | 620,000 − 40,000 | 580,000 |
| Schedule C line 28, 31 | 2,905,000; 3,600,000 − 2,905,000 | 695,000 |
| Schedule SE line 4a, 10, 11, 12 | 695,000 × 0.9235; 176,100 × 12.4%; 641,833 × 2.9% | 641,833; 21,836; 18,613; 40,449 |
| 1040 line 9, 11a | 695,000 + 25,000; less 20,225 | 720,000; 699,775 |
| 1040 line 13a | Form 8995-A: 20% of 674,775, under the W-2 wage limit | 134,955 |
| 1040 line 15, 16 | 699,775 − 15,750 − 134,955; 2025 single rates | 549,070; 161,722 |
| Form 6251 line 4, 6, 9 | 549,070 + 15,750; less 88,100; 26% × 239,100 + 28% × 237,620 | 564,820; 476,720; 128,700 |
| Form 3800 line 1m (e) | 40,000 + 3,000 | 43,000 |
| Form 3800 line 13, 15, 16, 17 | 25% × (161,722 − 25,000); greater of 34,181 and 128,700; 161,722 − 128,700 | 34,181; 128,700; 33,022; 33,022 |
| Form 3800 Part V | K-1 3,000 used; facility 30,022 used, 9,978 carried | — |
| Schedule 3 line 6a; 1040 line 20, 22 | Form 3800 line 38; 161,722 − 33,022 | 33,022; 128,700 |
| Form 8959 line 13 | (641,833 − 200,000) × 0.9% | 3,977 |
| 1040 line 23, 24 | 40,449 + 3,977; 128,700 + 44,426 | 44,426; 173,126 |
| 1040 line 33, 34 | 220,000; 220,000 − 173,126 | 220,000; 46,874 |
