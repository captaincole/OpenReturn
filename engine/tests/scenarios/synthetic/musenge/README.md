# musenge — a made-up couple who fill the Form 1040 answer boxes (synthetic)

Musenge and Chanda Kalaba are married and file jointly. They live in Henderson, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Musenge is an Army staff sergeant who served in Kuwait. His W-2 shows $9,000 of nontaxable combat pay (code Q), and he elects to put it on line 1i. Chanda is a retired firefighter. Her city pension paid $30,000; she excludes $3,000 of health premiums paid from it (PSO). Her IRA paid $12,000, of which $5,000 went straight to a charity (QCD). She also earned $2,400 as a household employee and $3,100 of taxable Medicaid waiver pay, with no W-2. She made a $1,500 estimated payment with her former spouse. They apply $1,000 of the overpayment to 2026 and deposit the rest to one checking account. They state every header box, a designee, both IP PINs and a paid preparer.

The return is federal only: Nevada has no income tax. Forms that file: Form 1040, Schedule 1-A (Chanda's senior deduction).

Cases one return cannot show (a foreign address, line 12a, line 12c, line 6c, an HFD, line 28's box, Form 8888, an education credit recapture) are unit tests (`tests/unit/federal/1040/answers.test.ts`).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, DFAS (Musenge) | box 1 $52,000, box 2 $4,100, box 12 Q $9,000 |
| 1099-R, Silver State Firefighters Pension Trust (Chanda) | box 1 and 2a $30,000, box 4 $3,000, code 7 |
| 1099-R, Red Rock Savings Bank, IRA (Chanda) | box 1 and 2a $12,000, box 4 $1,200, code 7 |
| Stated | household wages $2,400; Medicaid waiver $3,100; QCD $5,000; PSO premiums $3,600; estimated payment $1,500; $1,000 to 2026 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1a, 1b, 1d | W-2 box 1; stated; stated | 52,000; 2,400; 3,100 |
| 1i | code Q, elected (not in 1z) | 9,000 |
| 1z | 52,000 + 2,400 + 3,100 | 57,500 |
| 4a, 4b | 12,000; 12,000 − QCD 5,000 | 12,000; 7,000 |
| 5a, 5b | 30,000; 30,000 − smaller of 3,600 and 3,000 | 30,000; 27,000 |
| 9, 11a, 11b | 57,500 + 7,000 + 27,000 | 91,500 |
| 12e | 31,500 + one box (Chanda, 65+) × 1,600 | 33,100 |
| 13b | Schedule 1-A line 38, senior deduction | 6,000 |
| 14, 15 | 33,100 + 6,000; 91,500 − 39,100 | 39,100; 52,400 |
| 16 | tax table, MFJ, 52,400–52,450 | 5,814 |
| 24 | no other taxes or credits | 5,814 |
| 25a, 25b, 25d | 4,100; 3,000 + 1,200; total | 4,100; 4,200; 8,300 |
| 26 | estimated payment | 1,500 |
| 33, 34 | 8,300 + 1,500; 9,800 − 5,814 | 9,800; 3,986 |
| 36, 35a | stated 1,000; 3,986 − 1,000 | 1,000; 2,986 |
| 35b–35d | the one stated account | 321270742, checking, 8810-44721 |
| Header | 9100-2, combat zone "Kuwait", Other, $3 fund for both | checked |
| Line 26 | former spouse's SSN | 400-00-1042 |
| Designee, IP PINs, preparer | stated | as stated; preparer is self-employed, so the firm is her name |
