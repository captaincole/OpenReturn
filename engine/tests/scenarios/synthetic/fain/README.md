# fain — a made-up taxpayer with income from the U.S. Virgin Islands (synthetic)

Fain Kessaly is single and lives in Tampa, Florida. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Fain is not a bona fide resident of the U.S. Virgin Islands (USVI), but part of the income comes from there. A St. Thomas employer pays wages on a Form W-2VI. A USVI bank pays interest and charges an early withdrawal penalty. A USVI corporation pays dividends. Fain's surveying business earns $15,000 of its $24,000 net profit in the USVI. Fain puts $5,000 in a traditional IRA and has no plan at work. Fain paid USVI tax three ways: W-2VI withholding, one estimated payment and a payment with the USVI extension. The standard deduction applies. The return is federal only: Florida has no income tax.

Form 8689 allocates part of the U.S. tax to the USVI. Lines 21 and 25 share the self-employment tax deduction and the IRA deduction by the USVI part. Lines 41 and 46 together go on Schedule 3 line 13z as "Form 8689", then to Form 1040 line 31.

The W-2VI has no PDF. Its fact holds box 1 and the social security boxes, and box 2 at 0: the USVI tax withheld is on the Form 8689 fact (line 37), never a federal payment (`federal/8689/QUESTIONS.md`, "Pattern change").

Forms that file: Form 1040, Schedules 1, 2, 3, C and SE, Form 8995, Form 8689.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Gulfport Vessel Design | box 1 $52,000; box 2 $10,000 |
| W-2VI, Crown Bay Marine Services | box 1 $18,000; USVI tax withheld $1,900 (on the Form 8689 fact) |
| 1099-INT, Charlotte Amalie Savings Bank | box 1 $1,200; box 2 $150 |
| 1099-DIV, Caribbean Ferry Holdings | box 1a $800 |
| Kessaly Marine Surveys | receipts $30,000; expenses $6,000 |
| Traditional IRA | $5,000; no plan at work |
| Form 8689 answers | USVI wages $18,000, interest $1,200, dividends $800, business $15,000; penalty $150; self-employment $15,000; compensation $30,793; payments $1,900, $1,000, $400; pays the balance with the return |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8689 lines 1, 2, 3, 6 | the stated USVI parts | 18,000; 1,200; 800; 15,000 |
| 8689 line 16 | lines 1 to 15 | 35,000 |
| 8689 line 21 | Schedule 1 line 15 × 15,000 / 24,000 (Schedule SE line 3) | 1,696 × 0.625 = 1,060 |
| 8689 line 24 | the USVI bank's penalty | 150 |
| 8689 line 25 | Schedule 1 line 20 × 30,793 / 90,468 (70,000 wages + 22,164 − 1,696) | 1,702 |
| 8689 line 29 | 1,060 + 150 + 1,702 | 2,912 |
| 8689 line 30 | 35,000 − 2,912 | 32,088 |
| 8689 line 31 | Form 1040 line 24 | 13,469 |
| 8689 line 32 | Schedule 2 line 4, self-employment tax | 3,391 |
| 8689 line 33 | 13,469 − 3,391 | 10,078 |
| 8689 line 34 | Form 1040 line 11a | 89,154 |
| 8689 line 35 | 32,088 / 89,154 = .35992 | .360 |
| 8689 line 36 | 10,078 × .360 = 3,628.08 | 3,628 |
| 8689 lines 37 to 40 | 1,900 + 1,000 + 400 | 3,300 |
| 8689 line 41 | smaller of 3,628 and 3,300 | 3,300 |
| 8689 lines 45, 46 | 3,628 − 3,300, all paid with the return | 328 |
| Schedule 3 line 13z, 14, 15 | "Form 8689", 3,300 + 328 | 3,628 |
| 1040 line 1a, 1z | 52,000 + 18,000 | 70,000 |
| 1040 line 9 | 70,000 + 1,200 + 800 + 24,000 | 96,000 |
| 1040 line 10 | 1,696 + 150 + 5,000 | 6,846 |
| 1040 line 11a | 96,000 − 6,846 | 89,154 |
| 1040 line 13a | 20% × (24,000 − 1,696) | 4,461 |
| 1040 line 15 | 89,154 − 15,750 − 4,461 | 68,943 |
| 1040 line 16 | tax table, 68,900–68,950, single | 10,078 |
| 1040 line 23 | 22,164 × 15.3% | 3,391 |
| 1040 line 24 | 10,078 + 3,391 | 13,469 |
| 1040 line 25a | federal withholding only | 10,000 |
| 1040 lines 31, 32 | Schedule 3 line 15 | 3,628 |
| 1040 line 33 | 10,000 + 3,628 | 13,628 |
| 1040 lines 34, 35a | 13,628 − 13,469 | 159 |
