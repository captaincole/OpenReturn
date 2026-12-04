# nesta — the other taxes of Schedule 2 (synthetic)

Nesta Corravel is single and lives in Austin, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the instructions, then locked (`verification: "unverified"`). The return is federal only: Texas has no income tax.

She was an executive of Halvard Systems until a change in control in 2025. The company became an expatriated corporation. Her W-2 shows an excess parachute payment with its 20% excise tax (code K), income from a deferred compensation plan that fails section 409A (code Z), and uncollected social security and Medicare tax on group-term life insurance as a former employee (codes M and N). She also got compensation from her foreign parent's section 457A plan and an excess benefit from the company's qualified plan as a 5% owner. She holds an installment note from a 2024 sale over $5 million, and sold residential lots on the installment method with the interest election. A charitable deduction she took in 2015 for a quarter interest in a painting is recaptured: the museum never got the rest within 10 years.

Her former consulting firm built a childcare facility for its staff and took the Form 8882 credit in 2019; the facility stopped operating in 2025, so part of the credit is recaptured. She also owes interest under section 1260(b) on a constructive ownership transaction that was open in earlier years.

She is now the minister of a congregation. The IRS approved her Form 4361, and she has no other self-employment income, so she files no Schedule SE and checks box 1 on Schedule 2 line 4.

Forms in the scenario: Form 1040, Schedules 1, 1-A, 2 and 3, Form 8959. Schedule 1-A phases her senior deduction out to 0 (MAGI $548,000), and Schedule 3 has no amount.

The scenario covers Schedule 2 line 4 box 1, lines 13, 14, 15, 17a ("8882"), 17g, 17h, 17i, 17j, 17k, 17m, 17z, and the totals on lines 18 and 21 and Form 1040 line 23. The unit tests (`tests/unit/federal/schedule-2/`) cover the cases one return cannot show: boxes 2 and 3 of line 4, codes A and B, Form 1099-NEC box 3, line 17a's Form 4255 entries and line 17o.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Halvard Systems Inc. | box 1 $410,000 (with the $20,000 parachute payment, $15,000 code Z income, $22,000 of 457A compensation), box 2 $95,000 (with the $4,000 excise tax), box 5 $410,000, box 6 $7,835; box 12: K $4,000, Z $15,000, M $120.40, N $28.16 |
| W-2, Riverside Fellowship Church | box 1 $38,000 (a minister's pay: no box 3 or 5) |
| 1099-R, Halvard Systems Retirement Plan | box 1 and 2a $60,000, box 4 $12,000, code 7 |
| Form 4361 | approved |
| Schedule 1 line 8z | recaptured charitable deduction $40,000 |
| Section 453(l)(3) interest (line 14) | $412.37 |
| Section 453A obligation (line 15) | gain not recognized $6,300,000, long-term capital gain; year-of-sale face amount $8,000,000 |
| Fractional interest recapture (line 17g) | $40,000 recaptured, $3,100 interest |
| Section 409A interest (line 17h) | $1,180 |
| Section 457A (line 17i) | $22,000, interest $950 |
| Excess benefit (line 17j) | $8,000 |
| Specified stock compensation (line 17m) | $50,000 |
| Childcare facilities credit recapture (line 17a) | $2,400 |
| Section 1260(b) interest (line 17z) | $400 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Sch 2 header | first and last name | Nesta Corravel |
| Sch 2 line 4 box 1 | Form 4361 approved, no Schedule SE | checked |
| Sch 2 line 4 | no Schedule SE | blank |
| Sch 2 line 11 | Form 8959 line 18: (410,000 − 200,000) × 0.9% | 1,890 |
| Sch 2 line 13 | codes M + N: 120.40 + 28.16 = 148.56 | 149 |
| Sch 2 line 14 | stated interest 412.37 | 412 |
| Sch 2 line 15 | 6,300,000 × 20% = 1,260,000; × (8,000,000 − 5,000,000) / 8,000,000 = 472,500; × 7% (December 2025) | 33,075 |
| Sch 2 line 17a | stated recapture, "8882" | 2,400 |
| Sch 2 line 17g | 40,000 × 10% + 3,100 | 7,100 |
| Sch 2 line 17h | 15,000 × 20% + 1,180 | 4,180 |
| Sch 2 line 17i | 22,000 × 20% + 950 | 5,350 |
| Sch 2 line 17j | 8,000 × 10% | 800 |
| Sch 2 line 17k | code K | 4,000 |
| Sch 2 line 17m | 50,000 × 20% | 10,000 |
| Sch 2 line 17z | stated, "Section 1260(b) interest" | 400 |
| Sch 2 line 18 | 2,400 + 7,100 + 4,180 + 5,350 + 800 + 4,000 + 10,000 + 400 | 34,230 |
| Sch 2 line 21 | 1,890 + 149 + 412 + 33,075 + 34,230 | 69,756 |
| 1040 line 1a, 1z | 410,000 + 38,000 | 448,000 |
| 1040 line 5a, 5b | 1099-R | 60,000 |
| 1040 line 8 | Schedule 1 line 10 | 40,000 |
| 1040 line 9, 11a, 11b | 448,000 + 60,000 + 40,000 | 548,000 |
| 1040 line 12e, 14 | single 15,750 + 2,000 (born before January 2, 1961) | 17,750 |
| 1040 line 15 | 548,000 − 17,750 | 530,250 |
| 1040 line 16 | 57,231 + 35% × (530,250 − 250,525) = 155,134.75 | 155,135 |
| 1040 line 23 | Schedule 2 line 21 | 69,756 |
| 1040 line 24 | 155,135 + 69,756 | 224,891 |
| Form 8959 line 19 | W-2 box 6 plus box 12 code N (`irs-8959-inst-2025::sec::line-19::b01`): 7,835 + 28.16 | 7,863 |
| Form 8959 lines 21, 22, 24 | 410,000 × 1.45%; 7,863 − 5,945; line 22 | 5,945; 1,918; 1,918 |
| 1040 line 25a, 25b, 25c | W-2 box 2; 1099-R box 4; Form 8959 line 24 | 95,000; 12,000; 1,918 |
| 1040 line 37 | 224,891 − 108,918 | 115,973 |

The income side of lines 17j and 17h is already in the documents: the 1099-R holds the excess benefit, and W-2 box 1 holds the code Z income. The recaptured deduction is income on Schedule 1 line 8z.

Schedule 3 line 11 and Form 1040 line 31 stay a named gap: she has two employers and code M, and whether the excess social security worksheet adds code M is open (`federal/schedule-2/QUESTIONS.md`, item 2). If it does, the credit is $120. Lines 32, 33 and 37 read line 31, so the engine leaves them blank behind it; the table's lines 33 and 37 are the values when the credit is 0, and the scenario lists them as known mismatches.
