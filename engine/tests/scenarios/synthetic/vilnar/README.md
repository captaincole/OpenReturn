# vilnar — a made-up couple who ask for accessible IRS letters (synthetic)

Vilnar and Maelis Thornquist are married and file jointly. They live in Reno, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Each spouse has one W-2. Vilnar is totally blind and asks for IRS letters in braille. Maelis has low vision (20/80 with glasses, so not blind for Form 1040 line 12d) and asks for an audio (MP3) file. A joint return files "a separate form for each spouse making an election", so the return attaches two Forms 9000. They take the standard deduction, with Vilnar's blind box checked on line 12d. The return is federal only: Nevada has no income tax.

Form 9000 has no tax effect. The golden PDF holds the first copy (Vilnar's). The rendered return adds Maelis's copy as a second page 1. The unit tests (`tests/unit/federal/9000/`) check the spouse's copy and the other branches.

Forms that file: Form 1040, Form 9000 (two copies).

## Inputs

| Input | Amounts or answer |
| --- | --- |
| W-2, Truckee Meadows Library District (Vilnar) | box 1 $52,000, box 2 $3,900 |
| W-2, High Desert Piano Works (Maelis) | box 1 $31,000, box 2 $1,700 |
| Vilnar is blind | yes (Maelis: no) |
| Alternative media format, Vilnar | braille |
| Alternative media format, Maelis | audio (MP3) |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 9000 copy 1, name | the electing person's name as on the return | Vilnar Thornquist |
| 9000 copy 1, SSN | the SSN on the return | 400-00-9000 |
| 9000 copy 1, line 1 | only box 02 Braille | checked |
| 9000 copy 2, name, SSN | Maelis's own | Maelis Thornquist, 400-00-9001 |
| 9000 copy 2, line 1 | only box 03 Audio (MP3) | checked |
| 9000 address (both copies) | only when filed by itself | blank |
| 1040 line 1a, 1z, 9, 11a, 11b | 52,000 + 31,000 | 83,000 |
| 1040 line 12d | "You: Are blind" only | checked |
| 1040 line 12e, 14 | chart, MFJ, one box: 31,500 + 1,600 | 33,100 |
| 1040 line 15 | 83,000 − 33,100 | 49,900 |
| 1040 line 16 | tax table, 49,900–49,950, MFJ | 5,514 |
| 1040 line 18, 22, 24 | no other tax or credit | 5,514 |
| 1040 line 25a, 25d, 33 | 3,900 + 1,700 withheld | 5,600 |
| 1040 line 34, 35a | 5,600 − 5,514, refunded | 86 |
