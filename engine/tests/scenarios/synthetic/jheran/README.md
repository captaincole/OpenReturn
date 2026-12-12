# jheran — section 721(c) property on Schedule G (Form 8865) (synthetic)

Jheran Balisande is single and lives in Austin, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`).

His own return has one W-2, his Schedule K-1 from the partnership, and the standard deduction. It is federal only: Texas has no income tax.

**The partnership.** Jheran owns 70% of Tamarind Optics Partners LP, a made-up Singapore partnership that keeps its books in U.S. dollars. His mother, a nonresident alien, owns 25%. His brother, a U.S. citizen, owns 5%. Jheran contributed four properties with built-in gain and applies the gain deferral method of section 721(c), so he files Form 8865 as a Category 1 filer and Schedule G.

| Property                                                | Contributed | Value      | Basis    | Event in 2025                                                     |
| ------------------------------------------------------- | ----------- | ---------- | -------- | ----------------------------------------------------------------- |
| Customer relationships and goodwill (section 197(f)(9)) | 2023        | $2,400,000 | $0       | sale of part of the interest                                      |
| Trademarks                                              | 2025        | $1,500,000 | $300,000 | partial acceleration, $150,000 gain; sale of part of the interest |
| Warehouse (effectively connected income property)       | 2024        | $900,000   | $450,000 | sale of part of the interest                                      |
| Land                                                    | 2025        | $600,000   | $250,000 | section 367 transfer, $87,500 gain                                |

On December 31, 2025 Jheran sold 10% of his interest (7 of his 70 percentage points) to an unrelated buyer for cash, a fully taxable sale. The partnership still held three of the properties under the method, so each of them has column 7(d) checked and keeps 90% of its remaining built-in gain (Regulations section 1.721(c)-5(f)). Every percentage of the year stays 70%: the sale is on the last day.

The facts list the properties out of order; the form lists them by value. Schedule G sends nothing to his own forms. The gains he recognized (the sale, the acceleration event, the section 367 transfer) would reach Form 1040 through a sale fact, which this scenario does not state, so it is not a complete return. **His Form 1040 waits on purpose**: the gain is reported where a sale of the property is reported (Form 4797 or Form 8949), and each event names that fact (`reportedOnSaleKey`, 8865-schedule-h-F1). His events name none, so Schedule H lists `foreign_partnership.tamarind.schedule_h` as a missing input, line 9 waits for the $237,500 of gain, and every line after it is blank. Stating the sales would not make the return right yet. He works in the partnership's business, so the gain is not net investment income, and Form 8960 line 5b takes a Form 4797 gain out only for a Schedule C business: with the sale stated, the engine would charge about $9,025 of net investment income tax that he does not owe (checked 2026-12-09). It also has no Form 8838-P fact, so that form does not file here (see nesune).

**His Schedule M-2 waits on purpose.** As a Category 1 filer whose partnership is not small (item H11 is No) he completes Schedule M-2 (`irs-8865-inst-2025::sec::schedule-m-2-analysis-of-partners::b01`). The statements state no capital accounts, and no small set of them agrees with both his $2.1 million contribution and the $420,000 of partners' capital on Schedule L, so Schedule M-2 is blank and Form 8865 asks for the statements fact again.

**His Schedule K-1.** As a Category 1 filer with a direct interest he completes his own Schedule K-1 (Form 8865) (`irs-8865-inst-2025::sec::schedule-k-1::b01`), and Form 8865 waits until the partnership fact names it (`k1Key`). Tamarind files no Form 1065, so it is a Schedule K-1 (Form 8865) fact; its boxes are the Form 1065 K-1's (`item-a2::b02`), so the pass-through layers read it as they read a Form 1065 K-1. Item E shows his shares, 60% at the start and 70% at the end. As the U.S. transferor under the gain deferral method he must also obtain a Schedule K-1 (Form 8865) for Ilsabet, a related foreign partner, and attach it (`schedule-k-1::b03`). Her K-1 has no amounts, on purpose: her box 1 holds the remedial deductions that match his remedial income, and Schedule G gives only the U.S. transferor's remedial items. The engine prints both K-1s, his first. Box 1 is his share of Schedule B line 22, prorated by day (60% for the 5 days before his January 6 contribution, 70% after), plus the remedial income allocated to him on Schedule G, Part II, column (c), which "Part III, line 1, would include" (`item-a2::b01`). The partnership has no other Schedule K item. He is a limited partner who works more than 500 hours a year in the business, so the income is nonpassive (Schedule E column (k)) and box 14 is blank. The K-1 has no section 199A statement, so no Form 8995 files. Form 2210 does not file, and line 38 is blank.

**Schedule H.** The three events of column 7 file his Schedule H (`events.ts`): Part I, the partial acceleration of June 30 (a cash distribution to his mother with a section 754 election, so a section 734 basis increase of $150,000 and no section 731(a) gain); Part IV, the sale of December 31 (7% sold, 63% kept); Part V, the land to Kestrel Holdings Pte. Ltd. on November 3. Each event names its property by its id on Schedule G, and column (a) prints its Schedule G line. Every amount matches Schedule G Part II.

**Schedule O.** The trademarks and the land were contributed on January 6, 2025, $2,100,000, the contribution of his Form 8865; his capital went from 60% to 70%. Section 721(c) property under the gain deferral method: column (g) is 0.

Forms checked: Schedule G (Form 8865), Schedule H (Form 8865), Schedule O (Form 8865), Form 8865, Schedule K-1 (Form 8865) (his own copy), Schedule E, Schedule 1, Form 1040.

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
| K-1 box 1                 | 328,769 × (5 × 60% + 360 × 70%) / 365 = 229,687.93; + 85,462    | 229,688 + 85,462 = 315,150                          |
| Schedule E 28(k), 32, 41  | box 1, nonpassive                                               | 315,150                                             |
| Form 1040 line 8          | Schedule 1 lines 5 and 10                                       | 315,150                                             |
| Form 1040 line 9, 11a     | 192,000 + 315,150                                               | 507,150                                             |
| Form 1040 line 15         | 507,150 − 15,750                                                | 491,400                                             |
| Form 1040 line 16         | 2025 rates, single: 57,231 + (491,400 − 250,525) × 35%          | 57,231 + 84,306.25 = 141,537                        |
| Form 1040 line 37         | 141,537 − 36,000                                                | 105,537                                             |
