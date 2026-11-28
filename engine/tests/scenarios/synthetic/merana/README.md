# merana — a made-up filer with three clean vehicles (synthetic)

Merana Talvesh is single and lives in Henderson, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She is a hospital pharmacist with one W-2. On weekends she runs a mobile bicycle repair business (Schedule C). In 2025 she placed three clean vehicles in service, and no credit went to a dealer:

- An electric cargo van for the business, a qualified commercial clean vehicle. She signed the contract and paid a deposit on September 26, 2025, and took delivery on October 20. A vehicle is "acquired" on the contract and payment date (`irs-8936-inst-2025::sec::what-s-new::b01`), so the van still qualifies.
- A new electric hatchback, 40% business use.
- A used electric compact for her commute, $12,350 from a dealer.

Her 2025 modified AGI is over both single limits. Her 2024 AGI ($72,000) is under both, so the new and the used credits stand. The return is federal only: Nevada has no income tax.

The scenario covers Schedule A (Form 8936) on three copies, one per vehicle, in the order of the facts. The locked golden checks copy 1, the van (Parts I and V). The unit tests in `tests/unit/federal/8936-schedule-a/` check every line of copies 2 (Parts II and III) and 3 (Part IV). Form 8936 totals the copies. The business credits go to Form 3800, which allows only $455 this year: the tentative minimum tax takes the rest.

Forms that file: Form 1040, Schedules 1, 2, 3, C and SE, Forms 8995, 6251, 3800, 8936 and Schedule A (Form 8936).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Desert Bloom Regional Hospital | box 1 $118,000, box 2 $19,500 |
| Schedule C, Talvesh Spoke & Chain | receipts $92,000; supplies $12,400, depreciation and section 179 $10,000, insurance $2,600, repairs $3,000 |
| Van (stated: contract, delivery slip, window sticker) | basis $61,800, section 179 $10,000, GVWR 9,350 lb, no engine, incremental cost $7,500 (2025 safe harbor) |
| Seller report, new vehicle (`docs/01-seller-report-new-vehicle.pdf`) | maximum credit $7,500, no transfer |
| Seller report, used vehicle (`docs/02-seller-report-previously-owned-vehicle.pdf`) | sales price $12,350, no transfer |
| Answers | 40% business use (mileage log); not resold; no earlier used-vehicle credit; nobody can claim her; 2024 AGI $72,000, single |

The two seller reports come from `generate-docs.ts` and the generator `tests/scenarios/documents/cleanVehicleSellerReport.ts`, with the values in `facts.ts`. The van has no seller report: the stated answers stand.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Sch. C line 31 | 92,000 − 28,000 | 64,000 |
| Sch. SE line 4a; 10; 11; 12; 13 | 64,000 × 92.35%; 12.4% × (176,100 − 118,000); 2.9% × 59,104; sum; half | 59,104; 7,204; 1,714; 8,918; 4,459 |
| 1040 line 9, 11a | 118,000 + 64,000; − 4,459 | 182,000; 177,541 |
| 8995 line 5, 15 | 20% × (64,000 − 4,459) | 11,908 |
| 1040 line 15 | 177,541 − 15,750 − 11,908 | 149,883 |
| 1040 line 16 | 1,192.50 + 4,386 + 12,072.50 + 24% × 46,533 | 28,819 |
| 8936 line 1a, 2 | 1040 line 11a | 177,541 |
| 8936 line 3a, 4; line 5 | 2024 AGI; single | 72,000; S |
| Sch. A copy 1 (van) lines 5, 6, 7 | No, No, Yes | — |
| Sch. A copy 1 lines 18b, 18c, 18d, 18e | Yes, Yes, No; GVWR | 9,350 |
| Sch. A copy 1 lines 19, 20, 21 | basis; section 179; 61,800 − 10,000 | 61,800; 10,000; 51,800 |
| Sch. A copy 1 lines 22, 23, 24 | 30% × 51,800; safe harbor; smaller | 15,540; 7,500; 7,500 |
| Sch. A copy 1 lines 25, 26 | GVWR under 14,000: $7,500; smaller | 7,500; 7,500 |
| Sch. A copy 2 (new) lines 8a–8e | No; Yes; 177,541 over $150,000: Yes; 72,000 not over: No; Yes | — |
| Sch. A copy 2 lines 9, 10, 11, 12 | 7,500; 40%; 7,500 × 40%; 7,500 − 3,000 | 7,500; 40; 3,000; 4,500 |
| Sch. A copy 3 (used) lines 13a–13g | No; 177,541 over $75,000: Yes; 72,000 not over: No; No; No; Yes; No | — |
| Sch. A copy 3 lines 14, 15, 16, 17 | 12,350; 30%; $4,000; smaller | 12,350; 3,705; 4,000; 3,705 |
| 8936 line 6, 8 | copy 2 line 11 | 3,000 |
| 8936 line 9, 13 | copy 2 line 12; smaller of 4,500 and line 12 (28,819 − 3,705) | 4,500 |
| 8936 line 14, 18 | copy 3 line 17; smaller of 3,705 and 28,819 | 3,705 |
| 8936 line 19, 21 | copy 1 line 26 | 7,500 |
| 6251 line 4, 6, 9 | 149,883 + 15,750; − 88,100; 26% | 165,633; 77,533; 20,159 |
| 3800 line 1y, 1aa; Part III line 2 | 8936 line 8; line 21 | 3,000; 7,500; 10,500 |
| 3800 line 11, 15, 16, 17 | 28,819 − 8,205; TMT; 20,614 − 20,159; smaller of 10,500 | 20,614; 20,159; 455; 455 |
| Sch. 3 lines 6a, 6f, 6m, 8 | 455 + 4,500 + 3,705 | 8,660 |
| 1040 line 22, 23, 24 | 28,819 − 8,660; SE tax; sum | 20,159; 8,918; 29,077 |
| 1040 line 25a, 37 | W-2 box 2; 29,077 − 19,500 | 19,500; 9,577 |
