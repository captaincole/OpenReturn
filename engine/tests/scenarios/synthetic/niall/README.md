# niall — a print shop owner claims the energy efficient commercial buildings deduction (synthetic)

Niall Corrigarde is single and lives in Reno, Nevada. Every name, address and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against Form 7205 and its instructions, then locked (`verification: "unverified"`). The return is federal only: Nevada has no income tax.

Niall owns a print shop (Schedule C) and its building. He also owns half of a leased warehouse (Schedule E, property A). He claims Form 7205 as the building owner for three rows:

- Row A: the print shop's new HVAC and interior lighting (EECBP), placed in service May 15, 2025. Energy savings 41.37%. The installers met the wage and apprenticeship rules, so column 1(d) is checked.
- Row B: the warehouse's new lighting (EECBP), placed in service August 1, 2025. Savings 30%. A former owner deducted $12,000 for the building in 2023, so column 2(b) is below column 1(f): columns 2(e) and 2(f). Niall owns 50% (column 2(h)).
- Row C: a retrofit of the shop's annex (EEBRP) under a qualified retrofit plan, placed in service March 11, 2024. The final certification of June 20, 2025 shows a 33.10% reduction. Its $2,500 basis limits the deduction (column 2(i)).

Line 3 goes on Schedule C line 27a (rows A and C) and Schedule E line 19 (row B). Each EECBP cost goes down by its deduction on Form 4562. The annex retrofit was placed in service in 2024: its 2025 depreciation is in the stated prior-year amount, and its basis goes down after this year.

Row A's installation began February 3, 2025, after January 28, 2023, so its increased amount needs Form 7220 (`pwa.facility.sierra-press-works`: one wage row, one apprentice row, no corrections, no penalties), and the return files it.

Forms that file: Form 1040, Schedules 1, 2, C, E and SE, Forms 4562 (one for each activity; the golden and `expected.ts` hold the shop's), 7205, 7220, 8582 and 8995.

Simplifications: the building facts are stated answers from the certifications, the energy models, the cost records and the ownership agreement. No official form holds them. Part IV and column 2(j) stay blank: Niall is not a designer.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 7205 row A 1(f) | 0.41 − 0.25 = 0.16; 2.90 + 12 × 0.16 = 4.82 (under 5.81) | 4.82 |
| 7205 row A 1(h), 2(d), 2(h), 2(i), 2(k) | 4.82 × 12,000; 2(b) 5.81 ≥ 4.82; cost 180,000 | 57,840 |
| 7205 row B 1(f), 1(h) | 0.58 + 2 × 0.05 = 0.68; × 20,000 | 0.68; 13,600 |
| 7205 row B 2(a), 2(b) | 12,000 ÷ 20,000; 1.16 − 0.60 | 0.60; 0.56 |
| 7205 row B 2(d), 2(f) | 2(e) checked: 0; 0.56 × 20,000 | 0; 11,200 |
| 7205 row B 2(h), 2(i), 2(k) | 50% × 11,200; lesser of 9,000 | 5,600 |
| 7205 row C 1(f), 1(h) | 0.58 + 2 × 0.08 = 0.74; × 5,000 | 0.74; 3,700 |
| 7205 row C 2(b), 2(d), 2(h) | 1.16 ≥ 0.74 | 1.16; 3,700; 3,700 |
| 7205 row C 2(i), 2(k) | lesser of cost 2,500 | 2,500 |
| 7205 line 3 | 57,840 + 5,600 + 2,500 | 65,940 |
| Schedule C line 27a | rows A and C | 60,340 |
| 4562 line 19j basis | 180,000 − 57,840 | 122,160 |
| 4562 line 19j deduction | 122,160 ÷ 39 × 7.5 ÷ 12 (mid-month, May) | 1,958 |
| Schedule C line 13; 4562 line 22 | 1,958 + 14,500 | 16,458 |
| Schedule C lines 28, 31 | 317,000 + 16,458 + 60,340; 520,000 − 393,798 | 393,798; 126,202 |
| Schedule E line 18 A | 7,200 + (9,000 − 5,600) ÷ 39 × 4.5 ÷ 12 | 7,233 |
| Schedule E line 19 A | row B | 5,600 |
| Schedule E lines 20, 21 A | 2,400 + 6,000 + 7,233 + 5,600; 48,000 − 21,233 | 21,233; 26,767 |
| Schedule SE lines 4a, 12, 13 | 126,202 × 0.9235; 12.4% and 2.9%; half | 116,548; 17,832; 8,916 |
| Form 1040 lines 9, 11a | 126,202 + 26,767; less 8,916 | 152,969; 144,053 |
| Form 8995 line 15; Form 1040 line 13a | 20% × (126,202 − 8,916) | 23,457 |
| Form 1040 line 15 | 144,053 − 15,750 − 23,457 | 104,846 |
| Form 1040 line 16 | 2025 single rates on 104,846 | 18,010 |
| Form 1040 lines 24, 26, 37 | 18,010 + 17,832; 4 × 6,000; owed | 35,842; 24,000; 11,842 |

Depreciation is the straight-line formula the engine uses, not the IRS percentage table.
