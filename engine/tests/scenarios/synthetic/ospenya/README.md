# ospenya — two disclosure statements on Form 8275 (synthetic)

Ospenya Brightwater is single and lives in Seattle, Washington. Every name, position and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She is a software engineer with W-2 wages, interest from a credit union, ordinary dividends from a bond fund and a settlement payment on Schedule 1 line 8z. She takes the standard deduction. She discloses eight items on two Forms 8275. The return is federal only: Washington has no income tax.

Forms that file: Form 1040, Schedule 1, Form 8275 (two copies).

## What the scenario covers

- Copy 1, her own seven items. Lines 1 to 6 of Part I and Part II; line 7 in Part IV ("Part I, line 7", "Part II, line 7").
- Column (f) of lines 1 and 2 reads the return: Schedule 1 line 8z and Form 1040 line 2b. Lines 3 to 7 state their amounts (each is part of line 1a).
- Overflow to Part IV: column (c) of line 1, column (b) of line 3 and column (a) of line 5 ("See Part IV"), and Part II line 2.
- Copy 2, the bond fund's dividends: a regulated investment company is a pass-through entity (`irs-8275-face-2025::sec::face-part-iii::b01`), so the item has its own form (`irs-8275-inst-2025::sec::how-to-file::b01`) with Part III. Column (f) reads Form 1040 line 3b. Line 4 is "e-file" (`line-4::b01`).
- The golden PDF holds copy 1 only. Copy 2 was rendered and checked by hand; `tests/unit/federal/8275/form.test.ts` checks its values.
- Not here: the foreign entity lines (no information return files on this return). The unit tests cover them, the gaps and the edges.

## Inputs

| Input | Values |
| --- | --- |
| W-2, Larkspur Data Systems Inc | box 1 $96,000, box 2 $14,900 |
| 1099-INT, Harbor Point Credit Union | box 1 $820 |
| 1099-DIV, Cascade Short-Term Bond Fund | box 1a $1,350 |
| Schedule 1 line 8z item | Settlement of an employment claim, $6,500 |
| Disclosure statement 1 | seven items (`items.ts`) |
| Disclosure statement 2 | the fund's dividends; Part III: the fund, EIN 00-0008275, tax year 11/01/2024 to 10/31/2025, e-filed |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8275 name, number | the return's header | Ospenya Brightwater, 400-00-8275 |
| 8275 line 1 (b) to (f) | stated; (f) reads Schedule 1 line 8z | Settlement; two rows of (c); Schedule 1; 8z; 6,500 |
| 8275 line 2 (a) to (f) | stated; (f) reads Form 1040 line 2b | Section 61(a)(4); Interest income; Form 1040; 2b; 820 |
| 8275 line 3 (b) | 33 characters, over 18 | See Part IV; (f) 4,800 |
| 8275 lines 4 and 6 | stated | Bonus timing 7,500; Gift cards 300 |
| 8275 line 5 (a) | 37 characters, over 29 | See Part IV; (f) 12,000 |
| 8275 Part II lines 1 to 6 | 115, 115 and 120 characters a row | line 2 fills three rows; the rest goes to Part IV |
| 8275 Part IV rows 1 to 8 | overflow, then line 7, Part I before Part II | rows 9 to 27 blank |
| 8275 copy 2 | the fund's item, Part III | RIC dividends, 3b, 1,350; 00-0008275; 11 01 2024 to 10 31 2025; e-file |
| Schedule 1 lines 8z, 9, 10 | the stated item | 6,500 |
| 1040 lines 1a, 1z | W-2 box 1 | 96,000 |
| 1040 lines 2b, 3b | 1099-INT box 1, 1099-DIV box 1a (each under $1,500: no Schedule B) | 820, 1,350 |
| 1040 line 8 | Schedule 1 line 10 | 6,500 |
| 1040 lines 9, 11a, 11b | 96,000 + 820 + 1,350 + 6,500 | 104,670 |
| 1040 lines 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 104,670 − 15,750 | 88,920 |
| 1040 line 16 | tax table 88,900–88,950, midpoint 88,925: 1,192.50 + 4,386 + 22% × 40,450 = 14,477.50 | 14,478 |
| 1040 lines 18, 22, 24 | line 16 | 14,478 |
| 1040 lines 25a, 25d, 33 | W-2 box 2 | 14,900 |
| 1040 lines 34, 35a | 14,900 − 14,478 | 422 |

The rendered Form 8275 (both copies) was opened and each value sits in its box.
