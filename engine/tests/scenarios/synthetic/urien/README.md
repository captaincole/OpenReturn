# urien — two notices of inconsistent treatment (synthetic)

Urien Halvard is single and lives in Austin, Texas. Every name, number and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the forms and their instructions, then locked (`verification: "unverified"`).

Urien has a W-2. He owns 40% of an S corporation, Stedding Joinery, and runs its shop floor (material participation). The corporation extended its return, so it had filed no return and sent no 2025 K-1 by his due date. He reports estimated amounts from its books, and Form 8082 tells the IRS so. His estimates hold no section 199A statement (box 17 code V), so the return claims no qualified business income deduction: the engine reads that deduction only from the statement. He is also the beneficiary of his aunt's estate. Its K-1 shows only interest, and marks a final year although the estate stays open, so a second Form 8082 explains that in Part III. No dependents, standard deduction. The return is federal only: Texas has no income tax.

Forms that file: Form 1040, Schedules 1, B and E, and two copies of Form 8082.

No input document was made. The S corporation's K-1 never arrived: its fact holds Urien's estimates, as the Form 8082 instructions describe. The estate's K-1 and the W-2 have no PDF; their facts are the boxes as they would print them.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Balcony Hill Surveying LLC | box 1 $96,000; box 2 $18,000 |
| Stedding Joinery, Inc. (S corporation), estimates, return not filed | box 1 $18,400; box 4 $610; box 5a $1,240; box 5b $980 |
| Holding answers | his K-1; he materially participated |
| Estate of Marta Halvard, K-1 (Form 1041), year ending June 30, 2025 | box 1 $2,150; final year checked |
| Notice 1 | Stedding Joinery: return not filed; the four boxes, each described with where the return reports it |
| Notice 2 | the estate: K-1 received; Part III only (the final year box is wrong) |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8082 header | names on the return; his SSN | Urien Halvard; 400-00-8082 |
| 8082 line 1(a); 1(b), A to E | an individual's notice (`part-i-general-information::b01`); the AAR is the partnership's | checked; blank |
| 8082 line 2 | an 1120-S K-1 | (a) S Corporation |
| 8082 lines 3 to 6 | the K-1's EIN; stated address and tax year; line 5 blank, as no return was filed | 00-0008082; Stedding Joinery, Inc., Austin; blank; 01/01/2025 to 12/31/2025 |
| 8082 line 7 | a calendar-year return | 01/01/2025 to 12/31/2025 |
| 8082 lines 8 to 11 (b) | no return filed: both boxes (`lines-8-through-11-inconsistent-treatment::b02`) | both checked on each line |
| 8082 lines 8 to 11 (c) | no return filed: 0 (`::b03`) | 0 each |
| 8082 lines 8 to 11 (d), (e) | the estimate the return reports; (d) less (c) (`::b05`) | 18,400; 610; 1,240; 980, each in (d) and (e) |
| 8082 Part III | the fixed text for the four lines, then line 8's own (`part-iii-explanations::b01`) | "Lines 8 through 11: S corporation return not filed." and "Line 8: Estimated from ..." |
| 8082 second copy | the estate: line 2(b); EIN 00-0018082; Kansas City, MO 64999; 07/01/2024 to 06/30/2025; no Part II line; Part III the item E note | (unit test) |
| Sch E line 28 A (k), lines 29a, 30, 32, 41 | box 1 nonpassive | 18,400 each |
| Sch 1 lines 5, 10 | Schedule E line 41 | 18,400 |
| Sch B lines 1, 2, 4 | box 4 $610 and the estate's box 1 $2,150 | 610; 2,150; 2,760; 2,760 |
| Sch B lines 5, 6 | box 5a | 1,240 |
| 1040 lines 1a, 2b, 3a, 3b, 8, 9 | 96,000 + 2,760 + 1,240 + 18,400 | 96,000; 2,760; 980; 1,240; 18,400; 118,400 |
| 1040 lines 11a, 12e, 15 | single standard deduction | 118,400; 15,750; 102,650 |
| 1040 line 16 | qualified dividends worksheet: tax on 101,670 (22% bracket: 101,670 × 22% − 5,086 = 17,281) + 15% of 980 (147) | 17,428 |
| 1040 lines 25a, 33, 34, 35a | W-2 box 2; 18,000 − 17,428 | 18,000; 18,000; 572; 572 |
