# maighdin — a made-up partner with a long schedule of audit changes (synthetic)

Maighdin Torvale is single and lives in Reno, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She has one W-2 for 2025. In 2025 three partnerships sent her a Form 8986 after an audit under the centralized partnership audit regime (BBA). Ridgecrest Mining Partners LP was audited for 2021. Tamarack Holdings LP passed on the audit of Highmesa Royalty Partners LP; its adjustments relate to Tamarack's year ended December 31, 2022. Silverpine Lodging Fund LLC was audited for 2023. The changes also move her capital loss, qualified business income deduction, investment interest, passive loss and credit carryovers, so 2022 and 2024 change too. She takes the standard deduction. The return is federal only: Nevada has no income tax.

The scenario renders Schedule A (Form 8978) with every part full: seven income lines, seven deduction lines and seven credit lines in four columns. Line 1 has twelve lines, so a second Schedule A holds the last five (the golden PDF shows the first; `tests/unit/federal/8978-schedule-a/form.test.ts` checks the second). The tracking numbers show each fallback: Ridgecrest's tracking number, Silverpine's audit control number, and Tamarack's TIN when the form prints neither. A capital loss carryover and three carryforwards share one line across the years. Line 6b of the Ridgecrest K-1 is part of line 6a, so it prints with 0. Form 8978 reads the schedules' totals on lines 1b, 3b and 9b, and line 14 goes on Form 1040 line 16 with box 3.

Forms that file: Form 1040, Form 8978, Schedule A (Form 8978) (two copies).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Truckee Basin Water Authority | box 1 $195,000, box 2 $47,000 |
| Form 8986, Ridgecrest Mining Partners LP (audit, review year 2021, tracking RM-2021-00311) | line 1 +22,000; 5 +1,200; 6a +900; 6b +700; 9a −8,000; 12 −2,000; 13 W −1,500; 15 M −900; 15 P −200 |
| Form 8986, Tamarack Holdings LP for Highmesa Royalty Partners LP (audit, Part III year end 12/31/2022, no tracking or control number, Tamarack TIN 00-0008992) | line 7 +2,400; 11 +600; 12 −1,000; 15 −300 |
| Form 8986, Silverpine Lodging Fund LLC (audit, review year 2023, control number ACN-77-40125) | line 2 +5,500; 3 −1,000; 12 −500; 13 W −800; 15 M −400; 15 P −150 |
| 2021 return and statement | income 205,000; deductions 20,000; credits 1,200; tax 38,827; capital loss limit +5,000; foreign tax credit +150; corrected tax 47,904 |
| 2022 | income 198,000; deductions 22,000; tax 36,552; carryover −3,000; QBI deduction +600; credit carryforward +300; corrected tax 36,680 |
| 2023 | income 215,000; deductions 21,000; credits 800; tax 40,112; carryover −2,000; QBI deduction +1,100; credit carryforward +200; corrected tax 41,776 |
| 2024 | income 225,000; deductions 22,000; credits 600; tax 42,047; passive carryover +1,500; QBI deduction +300; investment interest +200; credit carryforward −250; corrected tax 42,967 |

The corrected tax of each year is the earlier year's single rate schedule on line 5, as her preparer's statement would show it (the engine has no tax tables for earlier years).

## Input documents

The three Forms 8986 are made documents in `docs/` (`01-form-8986-ridgecrest-mining.pdf`, `02-form-8986-highmesa-royalty.pdf`, `03-form-8986-silverpine-lodging.pdf`). `generate-docs.ts` renders them with `documents/form8986.ts`, the generator that `vandene` compared with the official form. The W-2 has no PDF.

## Hand check: Schedule A (first copy)

| Line | Adjustment | Tracking | (a) 2021 | (b) 2022 | (c) 2023 | (d) 2024 |
| --- | --- | --- | --- | --- | --- | --- |
| 1a | Schedule K-1, line 1 | RM-2021-00311 | 22,000 | | | |
| 1b | Schedule K-1, line 5 | RM-2021-00311 | 1,200 | | | |
| 1c | Schedule K-1, line 6a | RM-2021-00311 | 900 | | | |
| 1d | Schedule K-1, line 6b (part of 6a) | RM-2021-00311 | 0 | | | |
| 1e | Schedule K-1, line 9a | RM-2021-00311 | −8,000 | | | |
| 1f | Capital loss limit | | 5,000 | | | |
| 1g | Schedule K-1, line 7 | 00-0008992 | | 2,400 | | |
| 2 | 1a–1g (this schedule) | | 21,100 | 2,400 | 0 | 0 |
| 3a | Schedule K-1, line 12 | RM-2021-00311 | −2,000 | | | |
| 3b | Schedule K-1, line 13 | RM-2021-00311 | −1,500 | | | |
| 3c | Schedule K-1, line 12 | 00-0008992 | | −1,000 | | |
| 3d | QBI deduction (Form 8995) | | | 600 | 1,100 | 300 |
| 3e | Schedule K-1, line 12 | ACN-77-40125 | | | −500 | |
| 3f | Schedule K-1, line 13 | ACN-77-40125 | | | −800 | |
| 3g | Investment interest (Form 4952) | | | | | 200 |
| 4 | 3a–3g | | −3,500 | −400 | −200 | 500 |
| 5a, 5b | Schedule K-1, line 15 (two codes) | RM-2021-00311 | −900; −200 | | | |
| 5c | Foreign tax credit (Form 1116) | | 150 | | | |
| 5d | Schedule K-1, line 15 | 00-0008992 | | −300 | | |
| 5e | General business credit carryforward | | | 300 | 200 | −250 |
| 5f, 5g | Schedule K-1, line 15 (two codes) | ACN-77-40125 | | | −400; −150 | |
| 6 | 5a–5g | | −950 | 0 | −350 | −250 |

The second copy holds K-1 line 11 (+600 in (b)), the capital loss carryover (−3,000 in (b), −2,000 in (c)), K-1 lines 2 and 3 (+5,500 and −1,000 in (c)) and the passive carryover (+1,500 in (d)). Its line 2 is 0, −2,400, 2,500 and 1,500; its lines 4 and 6 are 0.

## Hand check: Form 8978 and Form 1040

| Line | Rule | (a) 2021 | (b) 2022 | (c) 2023 | (d) 2024 |
| --- | --- | --- | --- | --- | --- |
| 1a | as filed | 205,000 | 198,000 | 215,000 | 225,000 |
| 1b | Schedule A line 2, both copies | 21,100 | 2,400 − 2,400 = 0 | 0 + 2,500 = 2,500 | 1,500 |
| 2 | 1a + 1b | 226,100 | 198,000 | 217,500 | 226,500 |
| 3a, 3b | as filed; Schedule A line 4 | 20,000; −3,500 | 22,000; −400 | 21,000; −200 | 22,000; 500 |
| 4 | 3a + 3b | 16,500 | 21,600 | 20,800 | 22,500 |
| 5 | 2 − 4 | 209,600 | 176,400 | 196,700 | 204,000 |
| 6, 8 | the statement | 47,904 | 36,680 | 41,776 | 42,967 |
| 9a, 9b | as filed; Schedule A line 6 | 1,200; −950 | 0; 0 | 800; −350 | 600; −250 |
| 10 | 9a + 9b | 250 | 0 | 450 | 350 |
| 11 | 8 − 10 | 47,654 | 36,680 | 41,326 | 42,617 |
| 12 | as filed | 38,827 | 36,552 | 40,112 | 42,047 |
| 13 | 11 − 12 | 8,827 | 128 | 1,214 | 570 |
| 17 | interest at the rate plus 5 points to April 15, 2026 | 3,803 | 42 | 249 | 53 |

Line 14 is 8,827 + 128 + 1,214 + 570 = 10,739, and line 18 is 4,147. Column (a): 8,827 from April 15, 2022, about 43% over four years, is about 3,800. Column (d): 570 from April 15, 2025, about 9.4%, is 53.

| Line | Rule | Value |
| --- | --- | --- |
| 1040 line 1a, 9, 11a | W-2 box 1 | 195,000 |
| 1040 line 12e | single standard deduction | 15,750 |
| 1040 line 15 | 195,000 − 15,750 | 179,250 |
| 1040 line 16 | tax on 179,250 (35,867) + Form 8978 line 14 | 46,606 |
| 1040 line 16 box 3 | "Form 8978" and the amount | Form 8978 10,739 |
| 1040 line 33 | W-2 box 2 | 47,000 |
| 1040 line 34, 35a | 47,000 − 46,606 | 394 |

The tax on 179,250: 17,651 through $103,350, plus 24% of 75,900 (18,216), is 35,867.
