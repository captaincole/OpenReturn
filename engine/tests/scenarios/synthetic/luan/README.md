# luan — tips, overtime, car loans and a senior on Schedule 1-A (synthetic)

Luan and Mireille Halvorsen are married and file jointly. They live in Reno, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Luan is a hotel bartender. He reports most of his tips to his employer and keeps a tip record of the rest (Form 4137). He also runs an event photography business (Schedule C), whose customers tip him through a booking platform's Form 1099-K. Mireille is a staff nurse paid by the hour, so her overtime is FLSA overtime. She was born in 1959. In 2025 they bought two new cars on loans; Luan uses the SUV 25% for the business, and Schedule C deducts that share of its interest. They take the standard deduction. The return is federal only: Nevada has no income tax.

The scenario fills Schedule 1-A Parts II to V. Their MAGI is over every threshold, so each phase-out line has an amount. The car loan deduction is phased out in full (line 30 is 0), and so is the senior deduction (line 35 is 0). The unit tests (`tests/unit/federal/schedule-1-a/`) cover the cases one return cannot show: a car loan deduction that is not phased out, several tipped employers, line 14b, line 2a and a third loan.

Forms that file: Form 1040, Schedules 1, 1-A, 2, C and SE, Forms 4137, 8959 and 8995.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Truckee Lantern Hotel (Luan) | box 1 $64,800, box 2 $6,900, box 3 $43,450, box 7 $21,350 |
| Tip record, Truckee Lantern | received $23,980.50, reported $21,350 |
| Qualified tips, Truckee Lantern (stated) | column (b) $21,350, column (c) $23,980.50 (bartender, TTOC 101) |
| W-2, Sierra Basin Medical Center (Mireille) | box 1 $212,400, box 2 $39,800 |
| Qualified overtime (stated) | $38,250 for the overtime hours at time-and-a-half |
| Schedule C, Halvorsen Frames | receipts $41,600; expenses $5,257.69, with $612.69 of SUV loan interest |
| Qualified tips, Halvorsen Frames (stated) | $2,640 on the Form 1099-K (TTOC 503); other deductions $2,568 (Schedule 1 line 15) |
| Car loan, pickup | VIN 7ZZLH25T8SR000417, interest $3,120.40 |
| Car loan, SUV | VIN 7ZZSN31K2SR000928, interest $2,450.76, $612.69 on Schedule C |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1040 line 11b | 277,200 + 2,631 + 36,342 − 2,568 | 313,605 |
| 1-A line 1, 3 | line 11b; no exclusions | 313,605 |
| 1-A line 4a | column (b), one employer | 21,350 |
| 1-A line 4b | column (c): 23,980.50 rounded | 23,981 |
| 1-A line 4c | the larger of 4a and 4b | 23,981 |
| 1-A line 5 | lesser of 2,640 and 36,342 − 2,568 | 2,640 |
| 1-A line 6, 7 | 23,981 + 2,640; at most 25,000 | 26,621; 25,000 |
| 1-A line 8–10 | 313,605 − 300,000 (joint) | 13,605 |
| 1-A line 11, 12 | 13.605 down to 13; × $100 | 13; 1,300 |
| 1-A line 13 | 25,000 − 1,300 | 23,700 |
| 1-A line 14a, 14c | 38,250 ÷ 1.5 × 0.5 = 38,250 ÷ 3 | 12,750 |
| 1-A line 15 | at most 25,000 (joint) | 12,750 |
| 1-A line 16–20 | as lines 8 to 12 | 313,605; 300,000; 13,605; 13; 1,300 |
| 1-A line 21 | 12,750 − 1,300 | 11,450 |
| 1-A line 22a | pickup: (iii) 3,120.40 rounded | 3,120 |
| 1-A line 22b | SUV: (ii) 612.69 → 613; (iii) 2,451 − 613 | 613; 1,838 |
| 1-A line 23, 24 | 3,120 + 1,838; at most 10,000 | 4,958 |
| 1-A line 25–27 | 313,605 − 200,000 (joint) | 113,605 |
| 1-A line 28, 29 | 113.605 up to 114; × $200 | 114; 22,800 |
| 1-A line 30 | 4,958 − 22,800, not below 0 | 0 |
| 1-A line 31–34 | 313,605 − 150,000 = 163,605; × 6% = 9,816.30 | 9,816 |
| 1-A line 35, 36b, 37 | 6,000 − 9,816, not below 0; Mireille only | 0 |
| 1-A line 38 | 23,700 + 11,450 + 0 + 0 | 35,150 |
| 1040 line 12e | 31,500 + 1,600 (Mireille 65 or older) | 33,100 |
| 8995 line 1(c) | 36,342 − 2,568 − the deducted tips: 23,700 × 2,640 ÷ 26,621 = 2,350.32 | 31,424 |
| 1040 line 13a | Form 8995: 20% of 31,423.68 | 6,285 |
| 1040 line 13b | Schedule 1-A line 38 | 35,150 |
| 1040 line 14, 15 | 33,100 + 6,285 + 35,150; 313,605 − 74,535 | 74,535; 239,070 |
| 1040 line 16 | 35,302 at $206,700 + 24% of 32,370 | 43,071 |
| 1040 line 24, 37 | 43,071 + 5,906; less 46,700 withheld | 48,977; 2,277 |

Form 8995 line 11 is taxable income before the QBI deduction: 313,605 − 33,100 − 35,150 = 245,355. Schedule 1-A lowers it. The business's QBI leaves out the share of its tips that line 13 deducts (decision schedule-1-a-3).
