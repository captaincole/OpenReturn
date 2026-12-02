# osan — Schedule C with cost of goods sold

A made-up taxpayer. Every name and amount is invented. Synthetic and
**unverified**: no answer key stands behind the expected values. They are the
engine's output, checked by hand line by line (below), then locked.

## Who

Osan Thornvale, single, a full-year Texas resident (no state return). Her
income is her pottery studio, Thornvale Pottery (Schedule C, material
participation). She makes stoneware and sells it at the studio, at craft
fairs and online. Two part-time throwers work only on the pots, so their
wages are Part III labor. She uses a hybrid method: the inventory on the
accrual method, the other expenses when paid. She paid amounts that need
Forms 1099 and filed them.

## What it covers

- Part III in full: line 33a (cost), line 34 "No", lines 35 to 42, and line 4.
- Line F (3) "Other", with the method's name "Hybrid".
- Line J "Yes", after line I "Yes".
- Line 1's statutory-employee box, unchecked.
- Part II, Part IV (one car at the standard mileage rate) and Part V (two
  rows) for a business that sells goods.
- The net profit on Schedule 1 line 3, Schedule SE line 2 and Form 8995.

A line 33c "Other" or a line 34 "Yes" needs an attached explanation, and a
statutory W-2 needs its own Schedule C: the engine makes each a gap.
`tests/unit/federal/schedule-c/headerAndPartIII.test.ts` checks those cases.

## Documents

None. The amounts are from the studio's books and its year-end inventory
count. No IRS form reports them.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| C 1 / 2 / 3 | 148,000 / 2,400 / 145,600 | receipts; returns; 148,000 − 2,400 |
| C 35 / 36 | 18,400 / 30,600 | opening inventory; purchases 31,250 − 650 withdrawn |
| C 37 / 38 / 39 | 22,000 / 6,800 / 3,150 | throwers' wages; clay and glaze; kiln fuel and freight-in |
| C 40 / 41 / 42 | 80,950 / 21,300 / 59,650 | 18,400 + 30,600 + 22,000 + 6,800 + 3,150; closing inventory; 80,950 − 21,300 |
| C 4 / 5 / 7 | 59,650 / 85,950 / 85,950 | line 42; 145,600 − 59,650; no line 6 |
| C 9 | 2,300 | 3,200 miles × $0.70 + 60 parking |
| C 27b / 48 | 2,160 | 1,800 + 360 |
| C 28 | 29,830 | 2,100 + 2,300 + 1,850 + 1,200 + 640 + 14,400 + 900 + 1,100 + 480 + 2,700 + 2,160 |
| C 29 / 31 | 56,120 / 56,120 | 85,950 − 29,830; no home office |
| SE 2 / 4a | 56,120 / 51,827 | line 31; × 92.35% |
| SE 10 / 11 / 12 / 13 | 6,427 / 1,503 / 7,930 / 3,965 | × 12.4%; × 2.9%; add; half |
| Sch 1 3 / 15 | 56,120 / 3,965 | line 31; SE line 13 |
| 8995 1i(c) / 5 | 52,155 / 10,431 | 56,120 − 3,965; × 20% |
| 8995 11 / 14 / 15 | 36,405 / 7,281 / 7,281 | 52,155 − 15,750; × 20%; smaller |
| 1040 11a / 15 / 16 | 52,155 / 29,124 / 3,257 | 56,120 − 3,965; 52,155 − 15,750 − 7,281; tax table |
| 1040 23 / 24 / 37 | 7,930 / 11,187 / 11,187 | Schedule 2 line 21; 3,257 + 7,930; no payments |
