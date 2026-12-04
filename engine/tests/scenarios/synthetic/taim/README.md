# taim — a made-up father who opens two Trump accounts (synthetic)

Taim and Ilse Brenwick are married and file jointly. They live in Waco, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Each spouse has one W-2. Their daughter Nell was born on April 17, 2025, and is their dependent. Taim's son Corin, 12, lives with his mother in Temple and is not their dependent. They take the standard deduction. The return is federal only: Texas has no income tax.

Taim files Form 4547 with the return. He opens a Trump account for both children and elects the $1,000 pilot program contribution for Nell. Corin was born in 2013, so he gets no contribution. Nell lives with Taim, so her line 5 box is checked. Corin's address fills lines 5a to 5f. The form has no amounts and changes no line of Form 1040. The rules' tests are in `tests/unit/federal/4547/`.

Forms that file: Form 1040, Schedule 8812, Form 4547.

## Inputs

| Input | Values |
| --- | --- |
| W-2, Brazos Valley Surveying (Taim) | box 1 $72,000, box 2 $5,100 |
| W-2, Lake Brazos Public Library (Ilse) | box 1 $38,000, box 2 $1,900 |
| Dependent: Nell | daughter, born 04/17/2025, SSN, U.S. citizen |
| Election: Nell | open the account; pilot contribution; U.S. citizen; Taim expects her to be his qualifying child in 2026; no earlier pilot election; lives with Taim |
| Election: Corin | open the account; Taim is his parent and authorized; no pilot contribution; lives at 88 Larkspur Court, Unit 3, Temple, Bell County, TX 76502 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 4547 Part I | Taim, the elector: name (the full middle name, as on his social security card), SSN, home address, date of birth, phone, email | Taim Rowan Brenwick, 400-00-4547 |
| 4547 Part I foreign boxes | a U.S. address | blank |
| 4547 lines 1a to 4, column (i) | the dependent fact; middle name from the election | Nell Avery Brenwick, 400-00-4548, 04/17/2025, Daughter |
| 4547 lines 1a to 4, column (ii) | the election fact's child details | Corin Ashford Brenwick, 400-00-4549, 08/09/2013, Son |
| 4547 line 5 (i) | lives at the Part I address | checked; 5a to 5i blank |
| 4547 line 5 (ii), 5a to 5f | his own U.S. address; 5g to 5i blank | 88 Larkspur Court, Unit 3, Temple, Bell, TX, 76502 |
| 4547 line 6 (i) | opens the account; line 7 checked authorizes it | checked |
| 4547 line 6 (ii) | opens the account; a parent, authorized; under 18 at the end of 2026 | checked |
| 4547 line 7 (i) | born 2025, SSN, citizen, anticipated qualifying child, no earlier election | checked |
| 4547 line 7 (ii) | no contribution elected (born 2013) | unchecked |
| 1040 line 1a, 1z, 9, 11a | 72,000 + 38,000 | 110,000 |
| 1040 line 12e | joint standard deduction | 31,500 |
| 1040 line 15 | 110,000 − 31,500 | 78,500 |
| 1040 line 16 | tax table, 78,500–78,550, MFJ | 8,946 |
| Schedule 8812 line 4, 5 | Nell, under 17 with an SSN; 1 × 2,200 | 1; 2,200 |
| Schedule 8812 line 14, 1040 line 19 | smaller of 2,200 and 8,946 | 2,200 |
| 1040 line 22, 24 | 8,946 − 2,200 | 6,746 |
| 1040 line 25a | 5,100 + 1,900 withheld | 7,000 |
| 1040 line 34, 35a | 7,000 − 6,746 | 254 |

Form 4547 adds nothing to Form 1040: the same return without the election facts has the same Form 1040 and Schedule 8812 (`tests/unit/federal/4547/form.test.ts`).
