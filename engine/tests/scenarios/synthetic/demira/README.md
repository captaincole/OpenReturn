# demira — a made-up couple who both died in 2025 (synthetic)

Demira and Oren Talvane were married and lived in Spokane, Washington. Demira died on June 14, 2025. Oren died on October 3, 2025. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Their daughter, Saria J Pike, files their final joint return. No court appointed a personal representative, and none will be. Each parent left a will. Saria will pay out the refund under Washington law. She is not a surviving spouse and not a representative, so she claims each refund on Form 1310 line C and answers Part II (`irs-1310-form-2025::sec::line-c::b01`). Both spouses died, so the return has one Form 1310 for each (`specific-instructions::b01`). The golden PDF holds the first copy (Demira's); a unit test checks Oren's.

Each spouse has one W-2 with wages up to the date of death. They take the standard deduction. The return is federal only: Washington has no income tax.

Forms that file: Form 1040, Form 1310 (two copies).

## Inputs

| Input | Values |
| --- | --- |
| W-2, Riverpoint Library District (Demira) | box 1 $31,000, box 2 $3,400 |
| W-2, Latah Creek Hardware (Oren) | box 1 $14,500, box 2 $1,250 |
| Dates of death | Demira 06/14/2025; Oren 10/03/2025 |
| Refund claim, each spouse (Saria) | other person; will Yes; court representative No; one to be appointed No; pay out under state law Yes |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1310 calendar year | the return's year | 2025 |
| 1310 decedent, date, SSN | from the return and the date fact | Demira Talvane; 06/14/2025; 400-00-1310 |
| 1310 claimant | stated | Saria J Pike, 400-00-1312, 715 Northeast Brandon Lane, apt. 3C, Pullman, WA 99163 |
| 1310 Part I | not a surviving spouse, no representative | line C |
| 1310 Part II lines 1, 2a, 2b, 3 | stated | Yes, No, No, Yes |
| 1310 phone | stated | 509-555-0131 |
| 1310 second copy | Oren | Oren Talvane; 10/03/2025; 400-00-1311; line C |
| 1040 Deceased box and dates | both died in 2025 | checked; 06/14/2025; spouse 10/03/2025 |
| 1040 line 1a, 1z, 9, 11a | 31,000 + 14,500 | 45,500 |
| 1040 line 12e | joint standard deduction | 31,500 |
| 1040 line 15 | 45,500 − 31,500 | 14,000 |
| 1040 line 16 | tax table, 14,000–14,050, MFJ | 1,403 |
| 1040 line 24 | line 16 | 1,403 |
| 1040 line 25a | 3,400 + 1,250 | 4,650 |
| 1040 line 34, 35a | 4,650 − 1,403: the refund Form 1310 claims | 3,247 |
