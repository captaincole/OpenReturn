# chesa — a made-up mother whose preparer files her Trump account election (synthetic)

Chesa Varrow is unmarried and files as head of household. She lives in Tallahassee, Florida. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Chesa has one W-2. Her son Tobin was born on June 3, 2025, and is her dependent. She takes the standard deduction. The return is federal only: Florida has no income tax.

A paid preparer, Odessa Marlow, prepares the return and Form 4547. Chesa opens a Trump account for Tobin and elects the $1,000 pilot program contribution. The preparer fills the paid preparer section of Form 4547 ("If Form 4547 is filed by a paid preparer, the paid preparer may complete this section", `irs-4547-inst-2025::sec::paid-preparer-section::b01`). Her answers are a stated fact, `trump_account.paid_preparer`. Form 1040's own preparer block stays unsupported: no fact fills it yet (`engine/src/federal/4547/QUESTIONS.md`). The form has no amounts and changes no line of Form 1040. The rules' tests are in `tests/unit/federal/4547/`.

Forms that file: Form 1040, Schedule 8812, Form 4547.

## Inputs

| Input | Values |
| --- | --- |
| W-2, Apalachee Dental Group | box 1 $54,000, box 2 $3,200 |
| Dependent: Tobin | son, born 06/03/2025, SSN, U.S. citizen |
| Election: Tobin | open the account; pilot contribution; U.S. citizen; Chesa expects him to be her qualifying child in 2026; no earlier pilot election; lives with Chesa |
| Paid preparer | Odessa Marlow, PTIN P01234560, self-employed; Marlow Tax Service, EIN 00-0004562, 210 West Gaines Street, Tallahassee, FL 32301, 850-555-0142 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 4547 Part I | Chesa, the elector: name (the full middle name, as on her social security card), SSN, home address, date of birth, phone, email | Chesa Lenore Varrow, 400-00-4560 |
| 4547 lines 1a to 4, column (i) | the dependent fact; middle name from the election | Tobin Rhys Varrow, 400-00-4561, 06/03/2025, Son |
| 4547 line 5 (i) | lives at the Part I address | checked; 5a to 5i blank |
| 4547 line 6 (i) | opens the account; line 7 checked authorizes it | checked |
| 4547 line 7 (i) | born 2025, SSN, citizen, anticipated qualifying child, no earlier election | checked |
| 4547 column (ii) | no second child | blank |
| 4547 preparer name, PTIN | the stated preparer | Odessa Marlow, P01234560 |
| 4547 self-employed box | stated self-employed | checked |
| 4547 firm's name, EIN | as stated; the EIN prints with its dash | Marlow Tax Service, 00-0004562 |
| 4547 firm's address, phone | as stated | 210 West Gaines Street, Tallahassee, FL 32301; 850-555-0142 |
| 1040 line 1a, 1z, 9, 11a | W-2 box 1 | 54,000 |
| 1040 line 12e | head of household standard deduction | 23,625 |
| 1040 line 15 | 54,000 − 23,625 | 30,375 |
| 1040 line 16 | tax table, 30,350–30,400, head of household: 1,700 + 12% × (30,375 − 17,000) | 3,305 |
| Schedule 8812 line 4, 5 | Tobin, under 17 with an SSN; 1 × 2,200 | 1; 2,200 |
| Schedule 8812 line 9 | threshold, head of household | 200,000 |
| Schedule 8812 line 14, 1040 line 19 | smaller of 2,200 and 3,305 | 2,200 |
| 1040 line 22, 24 | 3,305 − 2,200 | 1,105 |
| 1040 line 25a | W-2 box 2 | 3,200 |
| 1040 line 34, 35a | 3,200 − 1,105 | 2,095 |

The preparer fact adds nothing to Form 1040: the same return without it has the same Form 1040 and Schedule 8812 (`tests/unit/federal/4547/preparer.test.ts`).
