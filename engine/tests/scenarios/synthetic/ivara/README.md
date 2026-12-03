# ivara — a qualified business loss carried from last year (synthetic)

Ivara Quenwick is single and lives in Austin, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the forms and their instructions, then locked (`verification: "unverified"`). The return is federal only: Texas has no income tax.

Ivara is a civil engineer with a $260,000 salary. She owns a cabinet shop (Schedule C) with two employees, and a fourplex that she rents out as a trade or business (a QBI rental on Schedule E). In 2024 a candle business she has since closed lost money. Her 2024 Schedule C (Form 8995-A) line 6 carried a $24,000 qualified business net loss to 2025. She states that amount; no document reports it.

Neither business has a loss in 2025. Schedule C (Form 8995-A) files only because of the carryforward. Line 2 takes the $24,000, and line 5 nets it against both rows in proportion to their QBI. Her taxable income is above the phase-in range, so the W-2 wage and UBIA limits apply in full.

Forms that file: Form 1040, Schedules 1, 2, C, E and SE, Forms 8582, 8959, 8960, 8995-A and Schedule C (Form 8995-A).

The fourplex is a trade or business, but Ivara is not a real estate professional, so it is a passive rental and its rent is net investment income (irs-8960-inst-2025::sec::passive-activity::b01). Only the cabinet shop, where she materially participates, comes out on Form 8960 line 4b.

No made input documents: the W-2 is its boxes as they would print, the shop and the fourplex are what she states from their books, and the carryforward is a stated answer.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Pedernales Structural Design Inc | box 1 and 5 $260,000; box 2 $52,000; box 3 $176,100; box 4 $10,918.20; box 6 $3,770 |
| Ridgeline Cabinetry (Schedule C) | receipts $180,000; wages $60,000; supplies $30,000; rent $12,000; W-2 wages paid $60,000; UBIA $40,000; not a specified service |
| Fourplex, 1408 Cedar Elm Lane (Schedule E) | rents $42,000; insurance $3,000; repairs $4,000; taxes $5,000; QBI trade or business; UBIA $300,000; no W-2 wages |
| Qualified business loss carryforward | $24,000 (2024 Schedule C (Form 8995-A) line 6) |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Sch C line 31 | 180,000 − 102,000 | 78,000 |
| Sch SE lines 4a, 11, 13 | 78,000 × 92.35%; W-2 wages fill the social security base, so only 2.9%; half | 72,033; 2,089; 1,045 |
| Sch E line 21 | 42,000 − 12,000 | 30,000 |
| 1040 lines 9, 10, 11a | 260,000 + 78,000 + 30,000; Schedule 1 line 26 | 368,000; 1,045; 366,955 |
| 8995-A Sch C line 1 (a), row A | the fourplex's QBI, Schedule E line 21 | 30,000 |
| 8995-A Sch C line 1 (a), row B | 78,000 less the deductible part of SE tax (irs-8995-inst-2025::sec::determining-your-qualified-business::b01) | 76,955 |
| 8995-A Sch C line 2 | last year's line 6 (irs-8995a-inst-2025::sec::line-2::b01) | 24,000 |
| 8995-A Sch C lines 3, 4, 5 | line 2 and no row losses; 30,000 + 76,955; the smaller | 24,000; 106,955; 24,000 |
| 8995-A Sch C line 1 (b) | 24,000 × 30,000 / 106,955 = 6,731.80; the last row takes the rest | 6,732; 17,268 |
| 8995-A Sch C line 1 (c) | 30,000 − 6,732; 76,955 − 17,268 | 23,268; 59,687 |
| 8995-A Sch C line 6 | 24,000 − 24,000 | 0 |
| 8995-A line 2 (A), (B) | Schedule C (Form 8995-A) column (c) | 23,268; 59,687 |
| 8995-A line 3 (A), (B) | 20% | 4,654; 11,937 |
| 8995-A lines 4 to 10 (A) | no wages; 2.5% × 300,000 | 0; 7,500 |
| 8995-A lines 4 to 10 (B) | 50% × 60,000 = 30,000; 25% × 60,000 + 2.5% × 40,000 = 16,000; the greater | 30,000 |
| 8995-A lines 11, 15, 16 | taxable income is above 247,300: the smaller of line 3 and line 10 | 4,654; 11,937; 16,591 |
| 8995-A lines 33, 36, 39 | 366,955 − 15,750; 20%; the smaller | 351,205; 70,241; 16,591 |
| 1040 lines 13a, 15 | Form 8995-A line 39; 366,955 − 15,750 − 16,591 | 16,591; 334,614 |
| 1040 line 16 | 2025 single rates: 57,231 + 35% × (334,614 − 250,525) | 86,662 |
| 8959 lines 7, 13, 18 | 0.9% × 60,000; 0.9% × 72,033 (line 11 is 0); total | 540; 648; 1,188 |
| 8960 lines 4a, 4b, 4c | Schedule 1 lines 3 and 5; the shop is nonpassive; the fourplex stays | 108,000; −78,000; 30,000 |
| 8960 lines 13, 15, 16, 17 | AGI; 366,955 − 200,000; the smaller of 30,000 and 166,955; 3.8% | 366,955; 166,955; 30,000; 1,140 |
| 1040 lines 23, 24, 37 | 2,089 + 1,188 + 1,140; 86,662 + 4,417; 91,079 − 52,000 | 4,417; 91,079; 39,079 |

Without the carryforward, Form 8995-A line 2 would be 30,000 and 76,955, and the deduction $21,391. The carryforward lowers it by $4,800 (20% of $24,000).
