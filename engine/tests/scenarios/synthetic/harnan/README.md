# harnan — made-up residents of Puerto Rico (synthetic)

Harnan and Ysolde Quillmar are married and file jointly. They live in Caguas, Puerto Rico, and were bona fide residents of Puerto Rico all of 2025. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the forms and their instructions, then locked (`verification: "unverified"`).

Harnan works for a made-up U.S. government office in San Juan. Pay from the United States is not excluded, so his W-2 is on Form 1040. Ysolde works for a made-up clinic in Caguas, and they have interest from a Puerto Rico cooperative. That income comes from Puerto Rico sources, so they exclude it: it is not on Form 1040. They state it in the `puerto_rico.residence` fact, with the taxes on her Form 499R-2/W-2PR.

They have two children under 17 and a son of 17. The children lived with them in Puerto Rico, which is not the United States for the Dependents table and the EIC, so there is no EIC. They file Form 1040 to claim the additional child tax credit and get back Harnan's withholding.

The scenario shows:

- Schedule 8812 line 2a, the excluded Puerto Rico income, added to modified AGI on line 3.
- Part II-B through the Puerto Rico route: line 16b is under $5,100, and a bona fide resident goes to line 21.
- Line 21 with Form 499R-2/W-2PR boxes 21 and 23. Part II-B raises the credit from $2,325 to $3,213.
- Form 1040 line 12e: the standard deduction shared by gross income (Pub. 501, Pub. 570), and the main-home box left blank.

The unit tests (`tests/unit/federal/schedule-8812/puertoRico.test.ts`) cover the other routes, the line 10 rounding examples and Credit Limit Worksheet B. Forms that file: Form 1040 and Schedule 8812. The return is federal only.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Caribbean Reef Survey Office (Harnan) | box 1 $18,000, box 2 $500, box 4 $1,116, box 6 $261 |
| Puerto Rico residence (both) | excluded income $24,600 (gross the same), Form 499R-2/W-2PR box 21 $1,488, box 23 $348 |
| Children | Mirela (2015), Tobin (2019), Arlen (2008) |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1040 line 11a | W-2 box 1 | 18,000 |
| 1040 line 12e | 31,500 × 18,000 / (18,000 + 24,600) = 13,309.86 | 13,310 |
| 1040 line 15, 16 | 18,000 − 13,310; tax table 4,650–4,700 MFJ | 4,690; 468 |
| 8812 lines 1, 2a, 2d, 3 | 18,000; 24,600; 24,600; 42,600 | |
| 8812 lines 4–8 | 2 × 2,200; 1 × 500 | 4,400; 500; 4,900 |
| 8812 lines 9–12 | 400,000; 42,600 is under it | 0; 0; 4,900 |
| 8812 lines 13, 14 | Worksheet A: 1040 line 18 with no Schedule 3 credits | 468; 468 |
| 8812 lines 16a, 16b, 17 | 4,900 − 468; 2 × 1,700; smaller | 4,432; 3,400; 3,400 |
| 8812 lines 18a, 19, 20 | 18,000; − 2,500; × 15% | 18,000; 15,500; 2,325 |
| 8812 line 20 Next | 3,400 < 5,100: "No", a resident goes to line 21 | No |
| 8812 line 21 | 1,116 + 261 + 1,488 + 348 | 3,213 |
| 8812 lines 22–26 | 0; 3,213; no EIC 0; 3,213; larger of 2,325 and 3,213 | 3,213 |
| 8812 line 27, 1040 line 28 | smaller of 3,400 and 3,213 | 3,213 |
| 1040 lines 19, 33, 34 | 468; 500 + 3,213 | 468; 3,713; 3,713 |
