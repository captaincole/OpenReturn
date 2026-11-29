# ishara — a made-up former resident who files the annual Form 8854 (synthetic)

Ishara Corvane is a citizen of Sri Lanka. She was a U.S. lawful permanent resident from 2008. On July 1, 2021 she began to be treated as a resident of the United Kingdom under the tax treaty, which ended her long-term residency. She deferred the tax on two properties on her 2021 Form 8854, and she has a U.S. 401(k) and an interest in a family trust. In 2025 she works in Houston, Texas, and files a resident Form 1040. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand, then locked (`verification: "unverified"`).

She files the annual Form 8854 (Parts I and III). Line 1 lists the two properties from 2021; she sold neither in 2025. Line 2 reports the one 401(k) distribution and its withholding. Line 3 is No: the trust paid her nothing in 2025. The 401(k) distribution is on her return from its 1099-R, so Form 8854 adds no income: Form 1040 line 9 has no gap. The return is federal only: Texas has no income tax.

The scenario is a statement check. The engine does not test whether a former resident who lives in the United States again is still a covered expatriate for these items.

Forms that file: Form 1040, Form 8854.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Bayou Grid Engineering LLC | box 1 $145,000, box 2 $26,000 |
| 1099-R, Lone Star Retirement Trust | box 1 $36,000, box 2a $36,000, box 4 $7,200, code 7 |
| Form 8854 Part I | long-term resident with treaty residence from 07/01/2021; permanent resident from 02/14/2008; card given up 01/10/2023 |
| Part III | two deferred properties; one 401(k) distribution; no trust distribution |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8854 line 4 | expatriated before 2025 | annual statement |
| 8854 line 5 | the treaty box and its date | 07/01/2021 |
| 8854 Part III line 1, row 1 (b), (c) | the 2021 Form 8854 | 420,000; 84,300 |
| 8854 Part III line 1, row 2 (b), (c) | the 2021 Form 8854 | 260,000; 52,180 |
| 8854 Part III line 2 | one distribution | Yes; 36,000; 7,200 |
| 8854 Part III line 3 | a beneficiary, no distribution | No |
| 1040 line 1a, 1z | W-2 box 1 | 145,000 |
| 1040 line 5a, 5b | 1099-R boxes 1 and 2a | 36,000 |
| 1040 line 9, 11a, 11b | 145,000 + 36,000 | 181,000 |
| 1040 line 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 181,000 − 15,750 | 165,250 |
| 1040 line 16, 18, 22, 24 | 2025 single rates on 165,250 | 32,507 |
| 1040 line 25a, 25b, 25d, 33 | 26,000 + 7,200 | 33,200 |
| 1040 line 34, 35a | 33,200 − 32,507 | 693 |
