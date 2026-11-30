# jheran — section 721(c) property on Schedule G (Form 8865) (synthetic)

Jheran Balisande is single and lives in Austin, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`).

His own return is simple: one W-2 and the standard deduction. It is federal only: Texas has no income tax.

**The partnership.** Jheran owns 70% of Tamarind Optics Partners LP, a made-up Singapore partnership that keeps its books in U.S. dollars. His mother, a nonresident alien, owns 25%. His brother, a U.S. citizen, owns 5%. Jheran contributed four properties with built-in gain and applies the gain deferral method of section 721(c), so he files Form 8865 as a Category 1 filer and Schedule G.

| Property                                                | Contributed | Value      | Basis    | Event in 2025                                                     |
| ------------------------------------------------------- | ----------- | ---------- | -------- | ----------------------------------------------------------------- |
| Customer relationships and goodwill (section 197(f)(9)) | 2023        | $2,400,000 | $0       | sale of part of the interest                                      |
| Trademarks                                              | 2025        | $1,500,000 | $300,000 | partial acceleration, $150,000 gain; sale of part of the interest |
| Warehouse (effectively connected income property)       | 2024        | $900,000   | $450,000 | sale of part of the interest                                      |
| Land                                                    | 2025        | $600,000   | $250,000 | section 367 transfer, $87,500 gain                                |

On December 31, 2025 Jheran sold 10% of his interest (7 of his 70 percentage points) to an unrelated buyer for cash, a fully taxable sale. The partnership still held three of the properties under the method, so each of them has column 7(d) checked and keeps 90% of its remaining built-in gain (Regulations section 1.721(c)-5(f)). Every percentage of the year stays 70%: the sale is on the last day.

The facts list the properties out of order; the form lists them by value. Schedule G sends nothing to his own forms. The gains he recognized (the sale, the acceleration event, the section 367 transfer) and his remedial income would reach Form 1040 through a sale fact and his Schedule K-1 fact. This scenario has neither: it tests Schedule G alone and is not a complete return. It also has no Form 8838-P fact, so that form does not file here (see nesune).

**Schedule H.** The three events of column 7 file his Schedule H (`events.ts`): Part I, the partial acceleration of June 30 (a cash distribution to his mother with a section 754 election, so a section 734 basis increase of $150,000 and no section 731(a) gain); Part IV, the sale of December 31 (7% sold, 63% kept); Part V, the land to Kestrel Holdings Pte. Ltd. on November 3. Each event names its property by its id on Schedule G, and column (a) prints its Schedule G line. Every amount matches Schedule G Part II.

**Schedule O.** The trademarks and the land were contributed on January 6, 2025, $2,100,000, the contribution of his Form 8865; his capital went from 60% to 70%. Section 721(c) property under the gain deferral method: column (g) is 0.

Forms checked: Schedule G (Form 8865), Schedule H (Form 8865), Schedule O (Form 8865), Form 8865, Form 1040.

## Hand check

Column (b) is (a) less book over tax cost recovery, less (d) and (e) (decision 8865-schedule-g-1), times the 90% of the interest kept on the lines with 7(d). The section 367 transfer ends the method, so line 4 keeps nothing.

| Line                      | Rule                                                            | Value                                               |
| ------------------------- | --------------------------------------------------------------- | --------------------------------------------------- |
| Filing year               | contributions in 2025 and earlier                               | both boxes                                          |
| Part I 6(c), lines 1 to 4 | 6(a) − 6(b)                                                     | 2,400,000; 1,200,000; 450,000; 350,000              |
| Part II line 1            | (2,080,000 − (160,000 − 0)) × 90%                               | (a) 2,080,000; (b) 1,728,000; (c) 64,000            |
| Part II line 2            | (1,200,000 − (80,000 − 20,000) − 150,000) × 90%                 | (a) 1,200,000; (b) 891,000; (c) 18,000; (d) 150,000 |
| Part II line 3            | (440,385 − (23,077 − 11,538)) × 90% = 385,961.40                | (a) 440,385; (b) 385,961; (c) 3,462                 |
| Part II line 4            | the method ends                                                 | (a) 350,000; (b) 0; (c) 0; (e) 87,500               |
| Part II total             | sum of lines 1 to 4                                             | 4,070,385; 3,004,961; 85,462; 150,000; 87,500       |
| Form 8865 Schedule B      | 1,850,000 − 940,000 − (310,000 + 271,231)                       | line 22: 328,769                                    |
| Part III                  | stated, every line                                              | 70%, 5%, 25%                                        |
| Part V                    | column 7 boxes; stated 6a to 7b                                 | 1 Yes, 2 No, 3 No, 4 Yes, 5 Yes, 6a to 7b Yes       |
| Schedule H Part I row 1   | 150,000 − 0, not more than 1,170,000 (1.721(c)-5(d)(3))         | (a) 2; (d) 150,000; (e) 150,000                     |
| Schedule H Part IV row 1  | (1,920,000 + 990,000 + 428,846) × 63 / 70                       | (e) 3,004,961                                       |
| Schedule H Part V row 1   | 350,000 × 25%                                                   | (a) 4; (d) 87,500                                   |
| Form 1040 line 15         | 192,000 − 15,750                                                | 176,250                                             |
| Form 1040 line 16         | 2025 rates, single: 1,192.50 + 4,386 + 12,072.50 + 72,900 × 24% | 35,147                                              |
| Form 1040 line 34         | 36,000 − 35,147                                                 | 853                                                 |
