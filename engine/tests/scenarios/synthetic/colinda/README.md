# colinda — a leasing business whose interest is limited (synthetic)

Colinda Ashgrove is single and lives in Amarillo, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`).

Colinda runs a truck and trailer leasing business as a sole proprietorship (Schedule C). Its average gross receipts for 2022 to 2024 are $32.5 million, above the $31 million test, so it is not a small business taxpayer and section 163(j) limits its interest. Line 16b holds $600,000 of floor plan interest on the trailers it holds for lease; line 6 holds $150,000 of business interest income. Last year's Form 8990 carried $400,000 forward.

She is a partner in two partnerships and a shareholder in one S corporation, all subject to the limit themselves. Juniper Haulage allocates $90,000 of excess business interest expense, next to $60,000 carried from 2024; Mesquite Storage allocates excess taxable income and excess business interest income; so does Pecos Valley Logistics. No amount is treated as paid this year: Juniper allocates no excess taxable income. She takes the standard deduction. The return is federal only: Texas has no income tax.

Forms that file: Form 1040, Schedules 1, 2, C, E and SE, Forms 8959, 8990 and 8995-A.

The limit changes the return, so Form 8990 lines 6, 7, 9, 10, 12, 16, 17, 19 and 21 are unsupported: tentative taxable income needs a second pass (`federal/8990/QUESTIONS.md`). Line 22 comes from the facts. No input documents are made: the K-1 facts are the boxes as printed.

## Inputs

| Input | Amounts |
| --- | --- |
| Schedule C, Ashgrove Fleet Leasing | receipts $32,000,000; other income $150,000; wages $9,000,000; depreciation $6,000,000; repairs $3,000,000; rent $2,000,000; insurance $1,500,000; taxes $800,000; utilities $400,000; interest 16a $1,200,000, 16b $4,800,000 |
| K-1, Juniper Haulage Partners LP | box 1 $50,000; box 13 K $90,000 |
| K-1, Mesquite Storage Partners LLC | box 1 $80,000; box 20 AE $200,000; box 20 AF $15,000 |
| K-1, Pecos Valley Logistics, Inc. | box 1 $60,000; box 17 AA $120,000; box 17 AB $10,000 |
| Form 8990 answers | average receipts $32,500,000; not a tax shelter; carryforward $400,000; floor plan $600,000; business interest income $150,000; Juniper's excess business interest expense carried from 2024 $60,000 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8990 line 1 | 1,200,000 + 4,800,000 − 600,000 floor plan | 5,400,000 |
| 8990 line 2, 4, 5 | carryforward; floor plan; 5,400,000 + 400,000 + 600,000 | 400,000; 600,000; 6,400,000 |
| 8990 line 8, 11 | all interest in tentative income; Schedule C line 13 | 6,000,000; 6,000,000 |
| 8990 line 14, 15 | Schedule A 44 (f); Schedule B 46 (c) | 200,000; 120,000 |
| 8990 line 18, 20 | business interest income; floor plan | 150,000; 600,000 |
| 8990 line 22 | profit with all interest 3,450,000 + 6,000,000 interest − 600,000 + 6,000,000 depreciation − 150,000, less the SE deduction on 3,450,000 (57,116), plus 320,000 | 14,962,884 |
| 8990 line 23, 24, 25 | 150,000; 15,000 + 10,000; total | 150,000; 25,000; 175,000 |
| 8990 line 26 | 30% of 14,962,884 = 4,488,865.2 | 4,488,865 |
| 8990 line 27, 28, 29 | line 25; line 4; 4,488,865 + 175,000 + 600,000 | 175,000; 600,000; 5,263,865 |
| 8990 line 30, 31 | smaller of 29 and 5; 6,400,000 − 5,263,865 | 5,263,865; 1,136,135 |
| Schedule A row 1 | (c) 90,000, (d) 60,000, (e) 150,000, (h) min(150,000, 0) | (h) 0, (i) 150,000 |
| Schedule A row 2, line 44 | (f) 200,000, (g) 15,000, (h) 0 | 200,000; 15,000; 0 |
| Schedule B row 1, line 46 | (c), (d) | 120,000; 10,000 |
| Schedule C line 16a | line 31 takes the 400,000 carryforward first; 736,135 × 1.2/5.4 = 163,585.56 off | 1,036,414 |
| Schedule C line 16b | 736,135 − 163,586 = 572,549 off 4,800,000 | 4,227,451 |
| Schedule C line 28, 29, 31 | 28,700,000 − 736,135; 32,150,000 − 27,963,865 | 27,963,865; 4,186,135 |
| Schedule SE line 4a, 10, 11, 12, 13 | 92.35%; 12.4% of 176,100; 2.9%; total; half | 3,865,896; 21,836; 112,111; 133,947; 66,974 |
| Schedule E line 29a (k), 41 | 50,000 + 80,000 + 60,000 | 190,000 |
| Schedule 1 line 10, 1040 line 11a | 4,186,135 + 190,000; less 66,974 | 4,376,135; 4,309,161 |
| 8995-A line 2 (a), 1040 line 13a | 4,186,135 − 66,974; 20%, the wage limit 4,500,000 not reached | 4,119,161; 823,832 |
| 1040 line 14, 15 | 15,750 + 823,832; 4,309,161 − 839,582 | 839,582; 3,469,579 |
| 1040 line 16 | 188,769.75 + 37% × (3,469,579 − 626,350) | 1,240,764 |
| 8959 line 13 | 0.9% × (3,865,896 − 200,000) | 32,993 |
| 1040 line 23, 24 | 133,947 + 32,993; 1,240,764 + 166,940 | 166,940; 1,407,704 |
