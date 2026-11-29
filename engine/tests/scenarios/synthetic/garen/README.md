# garen — a made-up citizen who renounced in 2025 (synthetic)

Garen Vasquelle was born in New Zealand. He became a U.S. citizen by naturalization in 2011. He lived in Austin, Texas, and renounced his U.S. citizenship on October 15, 2025. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

He files his initial Form 8854 (Parts I and II). His average tax for the 5 years before is exactly $206,000, so the tax test is not met ("more than"). His net worth is $4,179,000, so he is a covered expatriate. Seven properties are deemed sold on October 14. Their gains total $1,790,000, and the $890,000 exclusion is shared among the six gain properties. One property gets the basis of the day he first became a resident; one has the section 877A(h)(2) election. His balance sheet also lists property that is not in the seven rows (cash, loans, business property); a real filer lists it on an attached statement (`engine/src/federal/8854/QUESTIONS.md`, item 19). He does not defer the tax. The return is federal only: Texas has no income tax.

Form 1040 line 9 is unsupported on purpose. The deemed sales and the specified tax deferred account (a Roth IRA) are income of 2025, and the engine does not carry them to Form 8949, Form 4797 or Form 1040 yet (`engine/src/federal/8854/QUESTIONS.md`, proposal 1). The lines after line 9 that need it are blank. The engine also prepares a resident Form 1040 only, not the dual-status return of the year of expatriation.

Forms that file: Form 1040, Schedule 2, Form 8959, Form 8854.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Lakeway Systems Inc | box 1 $410,000, box 2 $98,000, box 5 $410,000, box 6 $5,945 |
| Form 8854 Part I | citizen by naturalization, expatriated 10/15/2025; mailing address in Singapore; residence in New Zealand; tax resident of Singapore |
| Section A | liabilities $214,300, $198,750, $221,400, $205,900, $189,650; No on lines 3, 4, 6; Yes on line 7 |
| Section B | the 19 asset lines, line 5a, and liabilities $25,000, $410,000, $18,000 |
| Section C line 1 | Yes on 1a, 1c, 1d with the 877A(f)(4)(B) election; No on 1b |
| Section C line 2 | the seven properties below |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8854 Section B line 20 (a) | lines 1–19, without 5a | 4,632,000 |
| 8854 Section B line 20 (b) | the same, line 10 has no column (b) | 2,103,000 |
| 8854 Section B line 24 | 25,000 + 410,000 + 18,000 | 453,000 |
| 8854 Section B line 25, Section A line 2 | 4,632,000 − 453,000 | 4,179,000 |
| Covered expatriate | average 1,030,000 ÷ 5 = 206,000, not more; net worth over $2 million | covered |
| Row 1 Lakeway shares (d), (e) | 1,450,000 − 310,000; less 890,000 × 1,140,000 ÷ 1,790,000 | 1,140,000; 573,184 |
| Row 2 Kauri shares (d), (e) | 380,000 − 455,000; a loss has no (e) | −75,000; blank |
| Row 3 Rainey condo (d), (e), (f) | 720,000 − 402,000; less its share; depreciated rental | 318,000; 159,889; Form 4797 |
| Row 4 Rata apartment (c), (d), (e) | basis 260,000 raised to the 300,000 FMV when he became a resident | 300,000; 215,000; 108,100 |
| Row 5 copyright (c), (d), (e) | (h)(2): the basis 8,000, not the 20,000 FMV | 8,000; 32,000; 16,090 |
| Row 6 painting (d), (e) | 85,000 − 40,000; less its share | 45,000; 22,625 |
| Row 7 partnership (d), (e) | 130,000 − 90,000; less its share | 40,000; 20,112 |
| 8854 Section C line 3 (d) | 1,790,000 − 75,000 | 1,715,000 |
| 8854 Section C line 3 (e) | 1,790,000 − 890,000 | 900,000 |
| 8854 Section D line 1 | no property deferred | No |
| 8959 line 6, 7 | 410,000 − 200,000; × 0.9% | 210,000; 1,890 |
| Schedule 2 line 11, 21; 1040 line 23 | Form 8959 line 18 | 1,890 |
| 1040 line 1a, 1z | W-2 box 1 | 410,000 |
| 1040 line 9 | Section C income not carried | unsupported |
| 1040 line 12e, 14 | single standard deduction | 15,750 |
| 1040 line 25a, 25d | W-2 box 2 | 98,000 |
