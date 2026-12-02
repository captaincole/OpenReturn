# arinvar — a made-up investor with collectibles (synthetic)

Arinvar Coldmere is single and lives in Spokane, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She has one W-2. Her broker's 1099-B reports five sales, and she sold two things privately. Each of the six Form 8949 boxes holds a sale with a column (g) adjustment: wash sales (code W), selling expenses (code E) and collectibles (code C). A gold trust and a painting are collectibles held more than a year. Her REIT fund's 1099-DIV has capital gain distributions with unrecaptured section 1250 gain (box 2b) and a collectibles gain (box 2d). She carries a capital loss over from last year. She held no qualified opportunity fund investment. She takes the standard deduction. The return is federal only: Washington has no income tax.

The scenario fills Schedule D lines 1b through 3 and 8b through 10 with all four columns, both carryover lines, line 18 (the 28% Rate Gain Worksheet) and line 19 (the Unrecaptured Section 1250 Gain Worksheet, without Form 4797). Line 20 is No, so Form 1040 line 16 comes from the Schedule D Tax Worksheet. Form 8949 locks the first copy of Parts I and II (boxes A and D), with its column (g) totals; Schedule D's column (g) of each line is Form 8949's total. The examples of the instructions are unit tests (`tests/unit/federal/schedule-d/`).

Forms that file: Form 1040, Schedule B, Schedule D and Form 8949.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Palouse Grain Logistics | box 1 $140,000, box 2 $22,000 |
| 1099-DIV, Inland Empire Brokerage | 1a $6,000, 1b $4,000, 2a $3,000, 2b $1,200, 2d $400 |
| Box A, Cascade Robotics | $8,000, basis $10,000, W +$1,200 |
| Box B, Spokane Biotech | $3,000, basis $4,000, W +$500 |
| Box C, gold bars (private, short term) | $9,000, basis $8,600, E −$150 |
| Box D, Columbia Gold Trust | $30,000, basis $18,000, C $0 |
| Box D, Northwest Utilities | $7,000, basis $9,000, W +$600 |
| Box E, Palouse Milling | $12,000, basis $3,000, E −$250 |
| Box F, a painting (private) | $25,000, basis $15,000, CE −$2,000 |
| Carryovers from 2024 | short term $1,000, long term $500 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| D 1b (d), (e), (g), (h) | box A | 8,000; 10,000; 1,200; (800) |
| D 2 | box B | 3,000; 4,000; 500; (500) |
| D 3 | box C | 9,000; 8,600; (150); 250 |
| D 6, 7 | carryover; −800 − 500 + 250 − 1,000 | 1,000; (2,050) |
| D 8b | box D: two sales | 37,000; 27,000; 600; 10,600 |
| D 9 | box E | 12,000; 3,000; (250); 8,750 |
| D 10 | box F | 25,000; 15,000; (2,000); 8,000 |
| D 13, 14 | 1099-DIV box 2a; carryover | 3,000; 500 |
| D 15 | 10,600 + 8,750 + 8,000 + 3,000 − 500 | 29,850 |
| D 16, 17 | −2,050 + 29,850; both gains | 27,800; Yes |
| 28% worksheet 1–7 | 12,000 + 8,000; 0; 0; 400; (500); (2,050) | 17,850 |
| D 18 | worksheet line 7 | 17,850 |
| 1250 worksheet 11, 13 | 1099-DIV box 2b (lines 1–9 skipped: no Form 4797) | 1,200 |
| 1250 worksheet 14–17 | 20,400 − 2,050 − 500 is a gain | 0 |
| D 19 | worksheet line 18 | 1,200 |
| D 20 | lines 18 and 19 are not zero | No |
| 1040 7a, 9, 11 | 140,000 + 6,000 + 27,800 | 27,800; 173,800 |
| 1040 15 | 173,800 − 15,750 | 158,050 |
| Tax worksheet 10, 12, 13 | 4,000 + 27,800; smaller of 27,800 and 19,050; 31,800 − 19,050 | 31,800; 19,050; 12,750 |
| Tax worksheet 21, 30, 31 | larger of 126,250 and 145,300; 12,750 at 15% | 145,300; 12,750; 1,913 |
| Tax worksheet 39, 42 | the 25% and 28% parts are 0: the 24% bracket is lower | 0; 0 |
| Tax worksheet 44, 47 | tax on 145,300 = 27,719; 27,719 + 1,913, smaller than 30,779 | 29,632 |
| 1040 16, 24 | worksheet line 47 | 29,632 |
| 1040 25a, 37 | withholding; 29,632 − 22,000 | 22,000; 7,632 |

On the QDCG worksheet the tax would be $27,917. Lines 18 and 19 move $19,050 of the gain from 15% to her 24% bracket: $1,715 more tax.
