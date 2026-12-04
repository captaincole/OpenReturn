# aeron — a made-up couple who each file Form 8606 (synthetic)

Aeron and Ilvane Valcourt are married and file jointly. They live in Henderson, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the Form 8606 instructions, then locked (`verification: "unverified"`). Nevada has no income tax, so the return is federal only.

Both are 63, so no 10% additional tax applies. Each has a W-2.

- **Aeron** has $18,000 of basis from earlier nondeductible contributions. He put $8,000 in his traditional IRA for 2025, $3,000 of it in February 2026. He took $12,000 out, and a $5,000 qualified adoption distribution, and repaid $2,000 of the adoption money in November 2025. He converted $20,000 to a Roth IRA. His 2024 Line 15c Worksheet left $400 for line 14.
- **Ilvane** put $7,000 in a new traditional IRA and converted all of it ($7,050) to her Roth IRA (a backdoor Roth). She took $4,000 from her Roth IRA (code T). Her basis in regular Roth contributions is $3,000, plus $1,500 from line 5 of her 2024 Line 25c Worksheet.

Forms that file: Form 1040 and two Forms 8606. The engine evaluates the first copy (Aeron's); the golden PDF shows it. Ilvane's copy is checked in `tests/unit/federal/8606/form.test.ts`. The published examples are unit tests in `tests/unit/federal/8606/`.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Red Rock Survey Partners (Aeron) | box 1 $168,000, box 2 $31,000 |
| W-2, Sunrise Valley Library District (Ilvane) | box 1 $52,000, box 2 $5,200 |
| 1099-R, Lake Mead Trust Company (Aeron) | box 1 $17,000, code 7, IRA; box 4 $1,700 |
| 1099-R, Lake Mead Trust Company (Aeron) | box 1 $20,000, code 7, IRA (the conversion) |
| 1099-R, Black Mountain Brokerage (Ilvane) | box 1 $7,050, code 7, IRA (the conversion) |
| 1099-R, Black Mountain Brokerage (Ilvane) | box 1 $4,000, code T, Roth IRA |
| Traditional IRA answers, Aeron | see above; year-end value $152,000 |
| Traditional IRA answers, Ilvane | $7,000 nondeductible; year-end value $0 |
| Roth IRA contribution for 2020 or earlier, Ilvane | no: her first was for 2022, so the code T distribution goes through Form 8606 Part III |
| Roth IRA answers, Ilvane | contribution basis $3,000 + $1,500; conversion basis $6,000 before 2025 (line 24 would add her 2025 line 16; line 23 is 0, so it is blank) |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8606 (Aeron) line 1, 2, 3 | stated; stated; 1 + 2 | 8,000; 18,000; 26,000 |
| line 4, 5 | the February 2026 part; 3 − 4 | 3,000; 23,000 |
| line 6 | 152,000 less the $2,000 repaid in 2025 | 150,000 |
| line 7, 8, 9 | 17,000; 20,000; 6 + 7 + 8 | 17,000; 20,000; 187,000 |
| line 10 | 23,000 / 187,000 | 0.12299 |
| line 11, 12, 13 | 20,000 × .12299; 17,000 × .12299; 11 + 12 | 2,460; 2,091; 4,551 |
| line 14 | 26,000 − 4,551 + 400 (8606-1) | 21,849 |
| line 15a | 17,000 − 2,091 | 14,909 |
| line 15b | no disaster distribution | blank |
| Line 15c Worksheet | 3a 5,000; 3b 5,000 / 17,000; 3c 14,909 × 3b = 4,385; 3d 2,000; 3e 2,000; line 5 = 14,909 − 2,000 | 12,909 |
| line 15c | worksheet line 5 | 12,909 |
| line 16, 17, 18 | line 8; line 11; 16 − 17 | 20,000; 2,460; 17,540 |
| 8606 (Ilvane) lines 1–9 | 7,000; 0; 7,000; 0; 7,000; 0; 0; 7,050; 7,050 | |
| line 10, 11, 13, 14 | 7,000 / 7,050 = .99291; 7,050 × .99291; 11 + 0; 7,000 − 7,000 | 0.99291; 7,000; 7,000; 0 |
| line 16, 17, 18 | 7,050; 7,000; 16 − 17 | 50 |
| line 19, 21, 22, 23 | 4,000; 4,000; 3,000 + 1,500; 4,000 − 4,500, at least 0 | 4,000; 4,000; 4,500; 0 |
| 1040 line 4a | 17,000 + 20,000 + 7,050 + 4,000 | 48,050 |
| 1040 line 4b | 12,909 + 17,540 + 50 (the Roth distribution is not taxable) | 30,499 |
| 1040 line 9, 11a | 220,000 + 30,499 | 250,499 |
| 1040 line 12e, 15 | joint standard deduction; 250,499 − 31,500 | 31,500; 218,999 |
| 1040 line 16 | 2025 joint rate schedule: 35,302 + 24% × 12,299 | 38,254 |
| 1040 line 25a, 25b, 25d | 31,000 + 5,200; 1,700; 25a + 25b | 36,200; 1,700; 37,900 |
| 1040 line 37 | 38,254 − 37,900 | 354 |
