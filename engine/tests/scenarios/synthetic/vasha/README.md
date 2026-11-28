# vasha — two reportable transactions disclosed on Form 8886 (synthetic)

Vasha Merrowind is single and lives in Reno, Nevada. Every name, number and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She is a software architect with one W-2. She takes the standard deduction. The return is federal only: Nevada has no income tax.

She states two reportable transactions. The engine does not judge whether a transaction is reportable; each is her answer.

- **Harrowgate (statement 1 of 2).** In 2025 she joined a partnership that bought a private placement annuity held by a Bermuda trust. Her advisor limits what she may share, and she paid more than $50,000 of fees: a confidential transaction. She also states it is a transaction of interest. Its benefits are an exclusion and a deferral, so nothing from it is on the 2025 return; the partnership's K-1 reports no income or deduction for 2025.
- **Cindervale (statement 2 of 2).** Two equipment leasing programs from 2023 with a fee refund if the deferral fails: contractual protection. She files this year's form as a protective disclosure.

Forms that file: Form 1040, Form 8886 (two copies).

## What the scenario covers

- Two Forms 8886, numbered in item A. The scenario checks the first copy; the unit tests check the second.
- Copy 1: item C initial year; lines 1a to 4; both entity columns of line 5 (a domestic partnership with a K-1 date, a foreign trust with "none"); both fee rows of line 6; three line 7a boxes with "Other"; all seven rows of line 7e; both parties of line 8 (a foreign trust, a related individual).
- Blank by rule: item A on a single form, the amended "Yes", line 3 without box 2a or 2e.
- Unit tests in `tests/unit/federal/8886/` cover the other branches: a third entry on lines 5, 6 or 8, a description longer than its rows, a joint return, the decision with no fact, missing answers.

## Inputs

| Input | Values |
| --- | --- |
| W-2, Glasswing Systems Inc | box 1 $185,000, box 2 $33,500, box 3 $176,100, box 4 $10,918.20, box 5 $185,000, box 6 $2,682.50 |
| Reportable transaction 1 | `transactions.ts`, `ANNUITY_WRAPPER` |
| Reportable transaction 2 | `transactions.ts`, `FEE_REFUND_PROGRAM` |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8886 name | last name, first name, middle initial | Merrowind, Vasha K |
| 8886 number, address | the return's header | 400-00-8886; 6120 Talus Ridge Ct Unit 3, Reno, NV 89511 |
| 8886 item A | two forms, this one first | 1 of 2 |
| 8886 item B | the return | Form 1040; 2025; amended No |
| 8886 item C | stated | Initial year filer checked; protective blank |
| 8886 lines 1a to 1c | stated | the name; 2025; MA250012345 |
| 8886 line 2 | stated | 2b Confidential, 2e Transaction of interest |
| 8886 line 3 | box 2e is checked | Notice 2009-55 |
| 8886 line 4 | stated | 1 |
| 8886 line 5 | two entities | col. a partnership, 880001234, 03/14/2026; col. b trust, foreign, 980004321, none |
| 8886 line 6 | fees to whole dollars | $62,500.40 → 62,500; $18,749.60 → 18,750 |
| 8886 line 7a | stated | exclusions, deferral, Other: Character of later distributions |
| 8886 lines 7b to 7d | stated | 412,300; 12; 1,250,000 |
| 8886 line 7e | 115 characters a row | rows 1 to 7 |
| 8886 line 8a | stated, foreign | Harrowgate Policy Trust, 98-0004321, Bermuda; two description rows |
| 8886 line 8b | stated, related | Ilan Merrowind, 400-00-8887; two description rows |
| 1040 lines 1a, 1z, 9, 11a, 11b | W-2 box 1 | 185,000 |
| 1040 lines 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 185,000 − 15,750 | 169,250 |
| 1040 line 16 | Tax Computation Worksheet, single: 169,250 × 24% − 7,153.00 = 33,467 | 33,467 |
| 1040 lines 18, 22, 24 | line 16 | 33,467 |
| 1040 lines 25a, 25d, 33 | W-2 box 2 | 33,500 |
| 1040 lines 34, 35a | 33,500 − 33,467 | 33 |

Form 8886 sends no amount to another form, so no other line changes.

The rendered Form 8886 was opened and each value sits in its box.
