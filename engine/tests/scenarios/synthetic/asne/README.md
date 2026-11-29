# asne — a made-up owner of a Norwegian company that is disregarded (synthetic)

Asne Thorvik is single and lives in El Paso, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against Form 8858 and its instructions, then locked (`verification: "unverified"`).

Asne owns all of Nordlys Kartverk AS, a mapping company in Bergen, Norway. The company elected on Form 8832 to be disregarded, effective from its organization in 2021, so it is a foreign disregarded entity (FDE) and Asne is its direct tax owner: a category 1 filer of Form 8858. Its functional currency is the Norwegian krone. Its books are kept under U.S. GAAP, and Schedule C's dollar column uses the average exchange rate (the box is checked): the IRS 2025 average of 10.392 kroner per dollar (decision 8858-1).

The company's income is Asne's own income. Her Schedule C states the same business in dollars from the same books; Form 8858 adds nothing to the return. Her accountant figured a section 987 gain of $320 on the year's remittances: Schedule C-1 line 2 prints it, and she states it again as other income on Schedule 1 line 8z. The company's bank account is hers for Schedule B Part III and FinCEN Form 114; it stays under Form 8938's thresholds. The company dealt with no related company, and its dealings with Asne, its tax owner, are disregarded, so she files no Schedule M (Form 8858).

Asne claims no credit for the Norwegian and Brazilian taxes: they are foreign branch category taxes, and the engine's Form 1116 does not fill that category yet (QUESTIONS.md, "Proposals for a discussion"). The return is federal only: Texas has no income tax.

Forms that file: Form 1040, Schedules 1, 2, B, C and SE, Forms 8995 and 8858.

## Inputs

| Input | Amounts |
| --- | --- |
| Nordlys Kartverk AS, Schedule C in kroner | receipts 1,558,800; cost of sales 311,760; license fees 207,840; training 103,920; currency loss −10,392; other income 5,196; deductions 831,360; income tax 167,794 (Norway 160,000, and Brazil's 4,195 reais withheld on license fees, booked at 7,794); prior period adjustment 10,392 |
| Schedule C-1 | remittances 415,680 kroner = $40,594; section 987 gain $320; method unchanged |
| Schedule F (dollars) | beginning: current 30,000, other 12,000, liabilities 9,000; end: current 41,500, other 10,500, liabilities 11,200 |
| Schedule G | all No, except line 6 (a QBU) Yes; no Top-up Tax |
| Schedule H adjustments | add the income tax 167,794 (a foreign income tax is credited, not deducted; `line-13::b01`); subtract the 2024 invoice 10,392 |
| Schedule J | Norway 160,000 kroner; Brazil 4,195 reais (withheld on license fees); both foreign branch category |
| Schedule C (Form 1040), in dollars | receipts $180,000; other income $500; contract labor $30,000; wages $40,000; rent $20,000; advertising, supplies $5,000 each; legal $4,000; travel $3,000; insurance $2,000; utilities $1,000; currency loss $1,000 |
| Estimated tax payments | 4 × $3,500 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8858 header | the tax owner's year: calendar 2025 | 01/01, 25, 12/31, 25 |
| 8858 FDE of a U.S. person | category 1 | checked |
| 8858 line 1e | the Form 8832 date | 05/10/2021 |
| 8858 Sch. C box | average rate | checked |
| 8858 Sch. C line 1 | 1,558,800 / 10.392 | 1,558,800; 150,000 |
| 8858 Sch. C line 3 | line 1 − line 2 | 1,247,040; 120,000 |
| 8858 Sch. C line 8 | the currency loss | −10,392; −1,000 |
| 8858 Sch. C line 10 | lines 3 to 9 | 1,553,604; 149,500 |
| 8858 Sch. C line 12 | 167,794 / 10.392 = 16,146.46 | 167,794; 16,146 |
| 8858 Sch. C line 14 | 10 − 11 − 12 + 13 | 564,842; 54,354 |
| 8858 Sch. C-1 lines 1, 2 | stated | 415,680; 40,594; 320 |
| 8858 Sch. C-1 lines 4, 5 | stated | Yes; No |
| 8858 Sch. F line 3 = line 6 | 1 + 2 | 42,000; 52,000 |
| 8858 Sch. F line 5 | 3 − 4 | 33,000; 40,800 |
| 8858 Sch. G | lines 1, 2, 4, 5 No; 6 Yes; 3, 7 to 13 blank; 14a No | — |
| 8858 Sch. H line 1 | Sch. C line 14, kroner (books in U.S. GAAP) | 564,842 |
| 8858 Sch. H lines 2, 3 | the adjustments | 167,794; 10,392 |
| 8858 Sch. H line 4 = line 6 | 1 + 2 − 3 | 722,244 |
| 8858 Sch. H line 7 | 722,244 / 10.392 | 69,500 |
| 8858 Sch. H line 8 | divide-by, four places | 10.3920 |
| 8858 Sch. I | an individual completes none | blank |
| 8858 Sch. J row 1 | NO, 2025-12-31, 160,000 / 10.3920 | 15,396 in (e) and (f) |
| 8858 Sch. J row 2 | BR, 2025-12-31, 4,195 / 5.5930 = 750.04 | 750 in (e) and (f) |
| 8858 Sch. J totals | (e), (f) | 16,146; 16,146 |
| Schedule C line 31 | 180,500 − 111,000; equals Sch. H line 7 | 69,500 |
| Schedule SE line 12 | 64,183 × 15.3% (7,959 + 1,861) | 9,820 |
| Schedule 1 line 8z | the section 987 gain | 320 |
| Schedule 1 line 10 | 69,500 + 320 | 69,820 |
| 1040 line 11a | 69,820 − 4,910 | 64,910 |
| 1040 line 13a | Form 8995: 20% of 49,160, below 20% of 64,590 | 9,832 |
| 1040 line 15 | 64,910 − 15,750 − 9,832 | 39,328 |
| 1040 line 16 | tax table, single, 39,300–39,350 | 4,481 |
| 1040 line 24 | 4,481 + 9,820 | 14,301 |
| 1040 line 37 | 14,301 − 14,000 | 301 |
