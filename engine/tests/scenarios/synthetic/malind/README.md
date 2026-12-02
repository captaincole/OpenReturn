# malind: a part-year resident's credits and choices on Form 540NR (synthetic)

Malind Orvessa is single and 66. She rented an apartment in Fresno until August 31, 2025, then moved to Medford, Oregon for good. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the instructions, then locked (`verification: "unverified"`).

She states that she is a part-year resident (`decisions.scope.ca_residency` = `part_year`) and files Form 540NR. She has joint custody of her son, who lived with her 180 days, under her 2023 divorce order. She was a head of household in 2024 for her mother, who died that year. In October she won a prize at a California county fair; the fair withheld 7% on Form 592-B. She applies $100 of her refund to 2026, gives to two funds, splits the refund between two accounts and uses a paid preparer.

The scenario covers the Form 540NR lines finished on 2026-12-02: the prior name and private mailbox, line 6, lines 51 and 53 to 55, line 61 (8 months on the renter's chart), lines 62 and 63 with those credits, line 83, line 102, codes 400 (capped by its worksheet) and 401, line 120, lines 126 and 127, the health care box, the preparer and the designee. Line 52, line 122, the AMENDED box, the suffix and foreign address boxes, the voter box and the other cases are unit tests (`engine/tests/unit/state/ca/540nr/`). No input documents: the facts are the boxes as the forms would print them, and her answers.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Valley Orchard Cooperative (Fresno) | box 1 $30,000, box 15 CA, box 16 $30,000, box 17 $600 |
| W-2, Rogue Basin Library District (Medford) | box 1 $14,000, box 15 OR, box 16 $14,000, box 17 $700 |
| Prize, Fresno County Fair (stated) | $1,500; Form 592-B withholding $105 |
| Column E (stated) | line 1a $30,000, line 8i $1,500 |
| Household credits (stated) | joint custody head of household, senior head of household |
| Renter's record (stated) | rent half the year, not exempt property, no homeowner's exemption, 8 months |
| Choices (stated) | line 102 $100; code 400 $150, code 401 $25; $300 to checking, the rest to savings; health care information No; designee Yes |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1040 line 11b | 30,000 + 14,000 + 1,500 | 45,500 |
| 1040 line 15 | 45,500 − 17,750 (single, 65 or older) − 6,000 (Schedule 1-A) | 21,750 |
| Sch CA (540NR) lines 27 D / E | 45,500 / 30,000 + 1,500 | 45,500 / 31,500 |
| Sch CA (540NR) Part IV lines 3 to 5 | 31,500 ÷ 45,500 = .6923; 5,706 × .6923 = 3,950; 31,500 − 3,950 | 27,550 |
| 540NR line 11 | personal $153 + senior $153 | 306 |
| 540NR line 12 | box 16 of the California W-2 only | 30,000 |
| 540NR line 19 | 45,500 − 5,706 | 39,794 |
| 540NR line 31 | the tax table | 956 |
| 540NR lines 36 and 37 | 956 ÷ 39,794 = .0240; 27,550 × .0240 | 661 |
| 540NR lines 38 and 39 | 27,550 ÷ 39,794 = .6923; 306 × .6923 | 212 |
| 540NR lines 40 and 42 | 661 − 212 | 449 |
| 540NR line 51 | (956 − 306 + 0) × 30% = 195, under $610 | 195 |
| 540NR line 53 | 39,794 × 2% = 795.88; AGI 45,500 under $98,652 | 796 |
| 540NR line 54 | line 38 | .6923 |
| 540NR line 55 | 195 × .6923 = 135, plus 796 × .6923 = 551 | 686 |
| 540NR line 61 | single, 8 months; line 17 45,500 under $53,994 | 40 |
| 540NR line 62 | 686 + 40 | 726 |
| 540NR lines 63 and 74 | 449 − 726, less than zero | 0 |
| 540NR line 81 | box 17 of the California W-2; Oregon's tax left out | 600 |
| 540NR line 83 | Form 592-B | 105 |
| 540NR lines 88, 92, 101 | 600 + 105 | 705 |
| 540NR line 102 | stated, under line 101 | 100 |
| 540NR line 103 | 705 − 100 | 605 |
| 540NR code 400 | stated 150; limit 153 × 1 × .6923 = 105.92 | 106 |
| 540NR line 120 | 106 + 25 | 131 |
| 540NR line 125 | 605 − 131 | 474 |
| 540NR lines 126 and 127 | $300 to checking, the rest to savings | 300 / 174 |
