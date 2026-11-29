# larelle — a made-up investor in opportunity funds (synthetic)

Larelle Quenneville is single and lives in Abilene, Texas. Every name, EIN and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She has a W-2 and two 1099-B stock sales. She holds six qualified opportunity fund (QOF) investments from earlier years and made six new ones in 2025 with the gains of the two sales. In 2025 two funds ceased to be QOFs, she gave away 25% of one interest (with a 7-year basis increase), and two funds paid distributions. She states each amount from the fund's statement and from her 2024 Form 8997. The return is federal only: Texas has no income tax.

Each part of Form 8997 has more than five rows, so line 1 (the continuation sheet) holds amounts in every part. The gift is a disposition with no Form 1099-B: the Part III box is checked, and Schedule D's QOF question is Yes.

Form 8949 does not print the code Z and code Y rows yet: its column (g) totals name them as a gap. Schedule D lines 3 and 10, column (g), take their amounts from the same facts as Form 8997 Parts II and III. The gain deferred in 2025 equals the gain included in 2025 in each column ($14,000 short-term, $23,750 long-term), so both lines print 0.

Forms checked: Form 8997, Form 8949, Schedule D, Form 1040. The published examples that check the rules are unit tests (`tests/unit/federal/8997/`).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Callahan Divide Surveying | box 1 $60,000, box 2 $6,500 |
| 1099-B, Mesa Brokerage | long-term: proceeds $85,000, basis $35,000; short-term: proceeds $32,000, basis $12,000 |
| QOF investments before 2025 | six: start amounts in Part I below |
| QOF investments in 2025 | six: amounts in Part II below |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8997 Part I rows 1–5 | start amounts, made before 2025 | 8,000 (e); 60,000, 40,000 (f); 12,000 (e, code F); 20,000 (f, code B) |
| 8997 Part I line 1 | row 6 on the continuation sheet | 1,500; 6,000 |
| 8997 Part I line 2 | all rows | 21,500; 126,000 |
| 8997 Part II rows 1–5 | made in 2025 | 10,000 (f); 6,000 (e); 8,000 (f); 5,000 (e); 1,750 (f) |
| 8997 Part II line 1 | row 6 | 3,000; 4,000 |
| 8997 Part II line 2 | all rows | 14,000; 23,750 |
| 8997 treaty question | Form 1040 filer: No | No checked |
| 8997 Part III rows 1–5 | by date: ceased 8,000 (e); gift 12,750 (f); 7-year basis row, code H, 2,250 (f); distribution 5,000 (f); distribution 4,500 (e, code F) | as listed |
| 8997 Part III line 1 | row 6, the second fund that ceased | 1,500; 6,000 |
| 8997 Part III line 2 | all rows, the basis row too (decision 8997-1) | 14,000; 26,000 |
| 8997 Part III box | the gift, no Form 1099-B | checked |
| 8997 Part IV rows 1–5 | held at year end; stated after an event | 45,000 (f); 35,000 (f); 7,500 (e); 20,000 (f, "Formerly 00-0899611"); 10,000 (f) |
| 8997 Part IV line 1 | rows 6–10 | 6,000 + 5,000 + 3,000 = 14,000; 8,000 + 1,750 + 4,000 = 13,750 |
| 8997 Part IV line 2 | all rows | 21,500; 123,750 |
| Check of Part IV | start + deferred − included − basis rows | 21,500 + 14,000 − 14,000 = 21,500; 126,000 + 23,750 − 23,750 − 2,250 = 123,750 |
| Schedule D QOF question | the gift is a disposition | Yes |
| Schedule D line 1b, 7 | box A sale: 32,000 − 12,000 | 20,000 |
| Schedule D line 3 (g), (h) | code Y 8,000 + 4,500 + 1,500 less code Z 14,000 | 0 |
| Schedule D line 10 (g), (h) | code Y 12,750 + 5,000 + 6,000 less code Z 23,750 (the code H basis row is not included gain) | 0 |
| Schedule D line 8b, 15 | box D sale: 85,000 − 35,000 | 50,000 |
| Schedule D line 16, 1040 line 7a | 20,000 + 50,000 | 70,000 |
| 1040 line 9, 11a | 60,000 + 70,000 | 130,000 |
| 1040 line 15 | 130,000 − 15,750 | 114,250 |
| 1040 line 16 | QDCG worksheet: tax table on 64,250 is 9,055; 15% of 50,000 is 7,500 | 16,555 |
| 1040 line 25a, 37 | 6,500 withheld; 16,555 − 6,500 owed | 6,500; 10,055 |
