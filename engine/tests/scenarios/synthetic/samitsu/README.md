# samitsu — a made-up couple who ask for IRS letters in their own languages (synthetic)

Samitsu and Benedita Okadera are married and file jointly. They live in Henderson, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`).

Each spouse has one W-2. They take the standard deduction. The return is federal only: Nevada has no income tax.

Each spouse asks the IRS to send written communications in another language: Samitsu in Japanese, Benedita in Portuguese. The instructions say to file one Schedule LEP "for each spouse who prefers an alternative language", so the return carries two copies. Each copy has the name and SSN of the spouse who asks. The schedule has no tax effect, so no line of Form 1040 changes. The unit tests in `tests/unit/federal/schedule-lep/` check the other branches (the same language for both, a cancelled election, a separate return).

The golden PDF holds copy 1 (Samitsu's); the golden runner fills the first copy only. The rendered return appends copy 2 (Benedita's).

Forms that file: Form 1040, Schedule LEP (two copies).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Silver Mesa Hospitality (Samitsu) | box 1 $41,200, box 2 $2,300 |
| W-2, Sunridge Garden Center (Benedita) | box 1 $28,600, box 2 $1,150 |
| Language request, Samitsu | Japanese |
| Language request, Benedita | Portuguese |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| LEP copy 1, name | "Name of person making request (as shown on tax return)" | Samitsu Okadera |
| LEP copy 1, SSN | the SSN of the spouse making the request | 400-00-6101 |
| LEP copy 1, line 1 | "Check only one": 012 Japanese | checked; the other 20 blank |
| LEP copy 2, name | Benedita's own request | Benedita Okadera |
| LEP copy 2, SSN | "enter the SSN only of the spouse making the request" | 400-00-6102 |
| LEP copy 2, line 1 | 008 Portuguese | checked; the other 20 blank |
| 1040 line 1a, 1z, 9, 11a, 11b | 41,200 + 28,600 | 69,800 |
| 1040 line 12e, 14 | joint standard deduction | 31,500 |
| 1040 line 15 | 69,800 − 31,500 | 38,300 |
| 1040 line 16 | tax table, 38,300–38,350, MFJ: 2,385 + 12% × (38,325 − 23,850) | 4,122 |
| 1040 line 18, 22, 24 | no credits, no other taxes | 4,122 |
| 1040 line 25a, 25d, 33 | 2,300 + 1,150 withheld | 3,450 |
| 1040 line 37 | 4,122 − 3,450 | 672 |
